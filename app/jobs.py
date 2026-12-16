"""Lavori in background: analisi dei documenti e generazione del programma lavori."""

import json
import logging
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

from . import ai, db, docs, embeddings, scheduler
from .db import Jsonb

log = logging.getLogger("jobs")
_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="job")


def submit(fn, *args) -> None:
    def wrapped():
        try:
            fn(*args)
        except Exception:  # già registrato nello stato; qui solo log
            log.exception("Lavoro %s fallito", fn.__name__)

    _executor.submit(wrapped)


# ---------------------------------------------------------------------------
# Indice di ricerca


def _salva_chunks(doc: dict, frammenti: list[tuple[int, str]]) -> None:
    if not frammenti:
        return
    vettori = embeddings.embed([t for _, t in frammenti], "document")
    with db.conn() as c:
        with c.cursor() as cur:
            for k, (pagina, testo) in enumerate(frammenti):
                emb = vettori[k] if vettori else None
                cur.execute(
                    "INSERT INTO chunks (documento_id, commessa_id, pagina, testo, embedding) VALUES (%s, %s, %s, %s, %s)",
                    (doc["id"], doc["commessa_id"], pagina, testo, str(emb) if emb else None),
                )


def _frammenti_da_estratto(estratto: dict, tipo: str) -> list[tuple[int, str]]:
    """Rende ricercabili anche i dati letti da Claude (utile per scansioni e disegni senza testo)."""
    per_pagina: dict[int, list[str]] = {}

    def visita(nome: str, valore):
        if isinstance(valore, list):
            for item in valore:
                if isinstance(item, dict):
                    pagina = int(item.get("pagina") or 0)
                    testo = "; ".join(
                        f"{k}: {v if not isinstance(v, list) else ', '.join(map(str, v))}"
                        for k, v in item.items()
                        if k != "pagina" and v not in ("", 0, None, [])
                    )
                    if testo:
                        per_pagina.setdefault(pagina, []).append(f"[{tipo} · {nome}] {testo}")
        elif isinstance(valore, str) and len(valore) > 40:
            per_pagina.setdefault(0, []).append(f"[{tipo} · {nome}] {valore}")

    for k, v in (estratto or {}).items():
        visita(k, v)
    out: list[tuple[int, str]] = []
    for pagina, righe in per_pagina.items():
        blocco: list[str] = []
        for r in righe:
            blocco.append(r)
            if sum(len(x) for x in blocco) > 1500:
                out.append((max(pagina, 1), "\n".join(blocco)))
                blocco = []
        if blocco:
            out.append((max(pagina, 1), "\n".join(blocco)))
    return out


# ---------------------------------------------------------------------------
# Analisi documento


def analizza_documento(doc_id: int) -> None:
    doc = db.one("SELECT * FROM documenti WHERE id=%s", (doc_id,))
    if not doc:
        return
    try:
        db.run("DELETE FROM chunks WHERE documento_id=%s", (doc_id,))
        data = bytes(doc["contenuto"])
        _salva_chunks(doc, docs.chunk_pages(docs.page_texts(data, doc["mime"])))

        parts = docs.content_parts(data, doc["mime"], doc["filename"], doc["tipo"])
        with ThreadPoolExecutor(max_workers=3) as pool:
            risultati = list(
                pool.map(lambda ip: ai.leggi_parte(doc["tipo"], doc["filename"], ip[1], len(parts), ip[0]), enumerate(parts))
            )
        estratto = ai.unisci(doc["tipo"], risultati)
        prima = doc.get("estratto") or {}
        if doc["tipo"] == "contratto" and prima.get("consegna_modificata") and _data(prima.get("data_consegna_lavori")):
            # la consegna cambiata a mano resta valida anche quando il contratto viene riletto
            cal = scheduler.Calendario.da_parametri({}, range(date.today().year - 2, date.today().year + 15))
            estratto, _ = sposta_consegna(estratto, _data(prima["data_consegna_lavori"]), cal)
        if doc["tipo"] == "contratto" and prima.get("ultimazione_modificata") and _data(prima.get("data_ultimazione")):
            estratto, _ = sposta_ultimazione(estratto, _data(prima["data_ultimazione"]))
        _salva_chunks(doc, _frammenti_da_estratto(estratto, doc["tipo"]))
        db.run(
            "UPDATE documenti SET stato='analizzato', errore='', estratto=%s, updated_at=now() WHERE id=%s",
            (Jsonb(estratto), doc_id),
        )
    except ai.AIError as e:
        db.run("UPDATE documenti SET stato='errore', errore=%s, updated_at=now() WHERE id=%s", (str(e), doc_id))
    except Exception as e:
        log.exception("Analisi documento %s", doc_id)
        db.run(
            "UPDATE documenti SET stato='errore', errore=%s, updated_at=now() WHERE id=%s",
            (f"Errore imprevisto durante l'analisi ({type(e).__name__}). Riprova; se si ripete, controlla il file.", doc_id),
        )
        raise


# ---------------------------------------------------------------------------
# Programma lavori


def _riassumi_cme(estratto: dict) -> dict:
    """Le voci di CME in forma compatta: meno token, stessi dati."""
    voci = [
        f"{v['codice']} | {v['categoria']} | {v['descrizione']} | {v['quantita']} {v['um']} | € {v['importo']}"
        for v in estratto.get("voci", [])
    ]
    return {
        "voci (codice | categoria | descrizione | quantità UM | importo)": voci,
        "totale_lavori": estratto.get("totale_lavori", 0),
        "oneri_sicurezza": estratto.get("oneri_sicurezza", 0),
    }


def contesto_commessa(commessa_id: int, senza: tuple[str, ...] = ()) -> tuple[str, dict | None]:
    righe = db.all_(
        "SELECT tipo, filename, estratto FROM documenti WHERE commessa_id=%s AND stato='analizzato' ORDER BY tipo, id",
        (commessa_id,),
    )
    commessa = db.one("SELECT nome, committente, luogo, note FROM commesse WHERE id=%s", (commessa_id,))
    out = {"commessa": commessa, "documenti": []}
    contratto = None
    for r in righe:
        estratto = r["estratto"] or {}
        if r["tipo"] == "contratto" and contratto is None:
            contratto = estratto
        if r["tipo"] in senza:
            continue
        dati = _riassumi_cme(estratto) if r["tipo"] == "cme" else estratto
        out["documenti"].append({"tipo": r["tipo"], "file": r["filename"], "dati": dati})
    return json.dumps(out, ensure_ascii=False), contratto


def date_da_contratto(contratto: dict | None, parametri: dict, cal: scheduler.Calendario) -> tuple[date, date | None]:
    inizio = None
    if parametri.get("data_inizio"):
        inizio = date.fromisoformat(parametri["data_inizio"])
    elif contratto and contratto.get("data_consegna_lavori"):
        try:
            inizio = date.fromisoformat(contratto["data_consegna_lavori"])
        except ValueError:
            pass
    if inizio is None:
        inizio = date.today() + timedelta(days=7)

    scadenza = None
    if contratto:
        if contratto.get("data_ultimazione"):
            try:
                scadenza = date.fromisoformat(contratto["data_ultimazione"])
            except ValueError:
                pass
        if scadenza is None and contratto.get("durata_giorni"):
            g = int(contratto["durata_giorni"])
            if contratto.get("tipo_giorni") == "lavorativi":
                scadenza = cal.aggiungi_lavorativi(inizio, g)
            else:
                scadenza = inizio + timedelta(days=g - 1)
    return inizio, scadenza


def _data(s) -> date | None:
    try:
        return date.fromisoformat(s) if s else None
    except (TypeError, ValueError):
        return None


def sposta_consegna(contratto: dict, nuova: date, cal: scheduler.Calendario) -> tuple[dict, dict[str, str]]:
    """Nuova data di consegna lavori: le scadenze espresse in giorni dalla consegna e l'ultimazione
    calcolata dalla durata si spostano con lei; le date fisse del contratto restano.
    Restituisce il contratto aggiornato e la mappa vecchia data → nuova data per le milestone."""
    lavorativi = contratto.get("tipo_giorni") == "lavorativi"

    def dopo(g: int) -> date:
        return cal.aggiungi_lavorativi(nuova, g) if lavorativi else nuova + timedelta(days=g)

    mappa: dict[str, str] = {}
    vecchia = contratto.get("data_consegna_lavori") or ""
    if vecchia:
        mappa[vecchia] = nuova.isoformat()
    def sposta(voci: list[dict]) -> list[dict]:
        out = []
        for s in voci or []:
            g = int(s.get("giorni_dalla_consegna") or 0)
            if g > 0:
                d = dopo(g).isoformat()
                if s.get("data"):
                    mappa[s["data"]] = d
                s = {**s, "data": d}
            out.append(s)
        return out

    nuovo = {**contratto, "data_consegna_lavori": nuova.isoformat(), "consegna_modificata": True,
             "scadenze": sposta(contratto.get("scadenze")), "aree_fondazioni": sposta(contratto.get("aree_fondazioni"))}
    g = int(contratto.get("durata_giorni") or 0)
    if g > 0 and not contratto.get("ultimazione_modificata"):
        fine = (cal.aggiungi_lavorativi(nuova, g) if lavorativi else nuova + timedelta(days=g - 1)).isoformat()
        if contratto.get("data_ultimazione"):
            mappa[contratto["data_ultimazione"]] = fine
        nuovo["data_ultimazione"] = fine
    return nuovo, mappa


def sposta_ultimazione(contratto: dict, nuova: date) -> tuple[dict, dict[str, str]]:
    """Nuova data di ultimazione lavori: cambiano l'ultimazione e le scadenze che coincidevano con
    lei (es. «Termine finale»); le altre scadenze restano. Vale finché non la si cambia di nuovo,
    anche se si sposta la consegna o si rilegge il contratto."""
    vecchia = contratto.get("data_ultimazione") or ""
    n = nuova.isoformat()
    mappa = {vecchia: n} if vecchia else {}
    scadenze = [{**s, "data": n} if vecchia and s.get("data") == vecchia else s for s in contratto.get("scadenze") or []]
    return {**contratto, "data_ultimazione": n, "ultimazione_modificata": True, "scadenze": scadenze}, mappa


def sposta_milestones(piano: dict, mappa: dict[str, str]) -> dict:
    ms = [{**m, "data": mappa.get(m.get("data") or "", m.get("data"))} for m in piano.get("milestones") or []]
    return {**piano, "milestones": ms}


def ricalcola(piano: dict, parametri: dict, contratto: dict | None) -> dict:
    anni = range(date.today().year - 2, date.today().year + 15)
    cal = scheduler.Calendario.da_parametri(parametri, anni)
    inizio, scadenza = date_da_contratto(contratto, parametri, cal)
    return scheduler.calcola(piano, parametri, inizio, scadenza)


def genera_programma(prog_id: int) -> None:
    prog = db.one("SELECT * FROM programmi WHERE id=%s", (prog_id,))
    if not prog:
        return
    try:
        contesto, contratto = contesto_commessa(prog["commessa_id"])
        parametri = prog["parametri"] or {}
        bozza = ai.genera_piano(contesto, parametri)
        piano = ricalcola(bozza, parametri, contratto)
        db.run(
            "UPDATE programmi SET stato='pronto', errore='', piano=%s, updated_at=now() WHERE id=%s",
            (Jsonb(piano), prog_id),
        )
    except (ai.AIError, scheduler.SchedulerError) as e:
        db.run("UPDATE programmi SET stato='errore', errore=%s, updated_at=now() WHERE id=%s", (str(e), prog_id))
    except Exception as e:
        log.exception("Generazione programma %s", prog_id)
        db.run(
            "UPDATE programmi SET stato='errore', errore=%s, updated_at=now() WHERE id=%s",
            (f"Errore imprevisto durante la generazione ({type(e).__name__}). Riprova.", prog_id),
        )
        raise
