"""Cantiere AI — server web (FastAPI)."""

import hashlib
import hmac
import logging
import time
from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import quote

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from itsdangerous import BadSignature, SignatureExpired, TimestampSigner
from pydantic import BaseModel, Field

from . import ai, config, db, docs, embeddings, exporters, jobs, railway_spesa, scheduler, spesa
from .db import Jsonb

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app")

STATIC = Path(__file__).resolve().parent.parent / "static"
COOKIE = "cantiere_sessione"
SESSIONE_SECONDI = 60 * 60 * 24 * 14
TIPI = ("contratto", "cme", "capitolato", "tavola", "rese", "altro")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.init_pool()
    yield
    db.close_pool()


app = FastAPI(title="Cantiere AI", lifespan=lifespan, docs_url=None, redoc_url=None)


# ---------------------------------------------------------------------------
# Accesso con password


def _signer() -> TimestampSigner:
    key = config.SECRET_KEY or hashlib.sha256(("cantiere-ai:" + config.APP_PASSWORD).encode()).hexdigest()
    return TimestampSigner(key)


def _autenticato(request: Request) -> bool:
    token = request.cookies.get(COOKIE)
    if not token:
        return False
    try:
        _signer().unsign(token, max_age=SESSIONE_SECONDI)
        return True
    except (BadSignature, SignatureExpired):
        return False


PUBBLICHE = {"/api/health", "/api/login", "/api/me", "/api/logout"}


@app.middleware("http")
async def protezione(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/") and path not in PUBBLICHE:
        if not config.APP_PASSWORD:
            return JSONResponse({"detail": "Accesso non configurato: imposta APP_PASSWORD su Railway."}, status_code=503)
        if not _autenticato(request):
            return JSONResponse({"detail": "Accesso richiesto."}, status_code=401)
    response = await call_next(request)
    if path.startswith("/static/"):
        # Il browser ricontrolla sempre i file dell'interfaccia: dopo un aggiornamento usa subito quelli nuovi.
        response.headers["Cache-Control"] = "no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    return response


class Login(BaseModel):
    password: str


@app.post("/api/login")
def login(body: Login, request: Request):
    if not config.APP_PASSWORD:
        raise HTTPException(503, "Accesso non configurato: imposta APP_PASSWORD su Railway.")
    if not hmac.compare_digest(body.password.encode(), config.APP_PASSWORD.encode()):
        time.sleep(1.0)
        raise HTTPException(401, "Password errata.")
    resp = JSONResponse({"ok": True})
    resp.set_cookie(
        COOKIE,
        _signer().sign("utente").decode(),
        max_age=SESSIONE_SECONDI,
        httponly=True,
        samesite="lax",
        secure=request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https",
    )
    return resp


@app.post("/api/logout")
def logout():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE)
    return resp


@app.get("/api/me")
def me(request: Request):
    return {
        "configurato": bool(config.APP_PASSWORD),
        "autenticato": bool(config.APP_PASSWORD) and _autenticato(request),
        "ai": config.ai_configured(),
        "embeddings": embeddings.enabled(),
        "modello": config.ai_model(),
        "chiave_ai": config.ai_key_name(),
    }


@app.get("/api/spesa")
def stato_spesa():
    return {
        **spesa.stato(),
        "fornitore": config.AI_PROVIDER,
        "modello": config.ai_model(),
        "cambio_usd_eur": spesa.CAMBIO_USD_EUR,
        "railway": railway_spesa.stato(),
    }


@app.get("/api/health")
def health():
    db.one("SELECT 1 AS ok")
    return {"ok": True}


# ---------------------------------------------------------------------------
# Commesse


class CommessaIn(BaseModel):
    nome: str = Field(min_length=1, max_length=200)
    numero: str = Field(default="", max_length=40)
    committente: str = ""
    luogo: str = ""
    note: str = ""


def _commessa(cid: int) -> dict:
    c = db.one("SELECT * FROM commesse WHERE id=%s", (cid,))
    if not c:
        raise HTTPException(404, "Commessa non trovata.")
    return c


@app.get("/api/commesse")
def lista_commesse():
    return db.all_(
        """
        SELECT c.*,
          (SELECT count(*) FROM documenti d WHERE d.commessa_id=c.id) AS n_documenti,
          (SELECT count(*) FROM documenti d WHERE d.commessa_id=c.id AND d.stato='analizzato') AS n_analizzati,
          EXISTS (SELECT 1 FROM documenti d WHERE d.commessa_id=c.id AND d.tipo='contratto') AS ha_contratto,
          (SELECT p.piano->'calcolo'->>'fine' FROM programmi p WHERE p.commessa_id=c.id AND p.stato='pronto'
             ORDER BY p.id DESC LIMIT 1) AS fine_prevista,
          (SELECT p.piano->'calcolo'->'scadenza_finale'->>'stato' FROM programmi p WHERE p.commessa_id=c.id AND p.stato='pronto'
             ORDER BY p.id DESC LIMIT 1) AS esito_scadenza
        FROM commesse c ORDER BY c.created_at DESC
        """
    )


@app.post("/api/commesse")
def crea_commessa(body: CommessaIn):
    return db.one(
        "INSERT INTO commesse (nome, numero, committente, luogo, note) VALUES (%s, %s, %s, %s, %s) RETURNING *",
        (body.nome.strip(), body.numero.strip(), body.committente.strip(), body.luogo.strip(), body.note.strip()),
    )


@app.get("/api/commesse/{cid}")
def leggi_commessa(cid: int):
    return _commessa(cid)


@app.patch("/api/commesse/{cid}")
def modifica_commessa(cid: int, body: CommessaIn):
    _commessa(cid)
    return db.one(
        "UPDATE commesse SET nome=%s, numero=%s, committente=%s, luogo=%s, note=%s WHERE id=%s RETURNING *",
        (body.nome.strip(), body.numero.strip(), body.committente.strip(), body.luogo.strip(), body.note.strip(), cid),
    )


@app.delete("/api/commesse/{cid}")
def elimina_commessa(cid: int):
    _commessa(cid)
    db.run("DELETE FROM commesse WHERE id=%s", (cid,))
    return {"ok": True}


# ---------------------------------------------------------------------------
# Documenti

CAMPI_DOC = "id, commessa_id, tipo, filename, mime, size, pagine, stato, errore, created_at, updated_at"


@app.get("/api/commesse/{cid}/documenti")
def lista_documenti(cid: int):
    _commessa(cid)
    return db.all_(f"SELECT {CAMPI_DOC} FROM documenti WHERE commessa_id=%s ORDER BY id", (cid,))


@app.post("/api/commesse/{cid}/documenti")
async def carica_documento(cid: int, tipo: str = Form(...), file: UploadFile = File(...)):
    _commessa(cid)
    if tipo not in TIPI:
        raise HTTPException(400, "Tipo di documento non valido.")
    filename = Path(file.filename or "documento").name
    mime = docs.guess_mime(filename, file.content_type)
    if not docs.is_supported(mime):
        raise HTTPException(400, "Formato non supportato: carica PDF, Excel (.xlsx) o immagini (PNG, JPG). I DWG vanno esportati in PDF.")
    data = await file.read()
    if len(data) > config.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(413, f"File troppo grande (limite {config.MAX_UPLOAD_MB} MB).")
    if not data:
        raise HTTPException(400, "Il file è vuoto.")
    try:
        pagine = docs.count_pages(data, mime)
    except Exception:
        raise HTTPException(400, "Il file sembra danneggiato o protetto da password.")
    stato = "in_analisi" if config.ai_configured() else "caricato"
    doc = db.one(
        f"INSERT INTO documenti (commessa_id, tipo, filename, mime, size, pagine, contenuto, stato) "
        f"VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING {CAMPI_DOC}",
        (cid, tipo, filename, mime, len(data), pagine, data, stato),
    )
    if stato == "in_analisi":
        jobs.submit(jobs.analizza_documento, doc["id"])
    return doc


def _documento(did: int, campi: str = CAMPI_DOC) -> dict:
    d = db.one(f"SELECT {campi} FROM documenti WHERE id=%s", (did,))
    if not d:
        raise HTTPException(404, "Documento non trovato.")
    return d


@app.get("/api/documenti/{did}")
def leggi_documento(did: int):
    return _documento(did, CAMPI_DOC + ", estratto")


@app.post("/api/documenti/{did}/analizza")
def analizza(did: int):
    d = _documento(did)
    if not config.ai_configured():
        raise HTTPException(503, f"Chiave {config.ai_key_name()} non impostata su Railway.")
    if d["stato"] == "in_analisi":
        raise HTTPException(409, "Analisi già in corso.")
    db.run("UPDATE documenti SET stato='in_analisi', errore='', updated_at=now() WHERE id=%s", (did,))
    jobs.submit(jobs.analizza_documento, did)
    return {"ok": True}


@app.get("/api/documenti/{did}/file")
def scarica_documento(did: int):
    d = _documento(did, "filename, mime, contenuto")
    return Response(
        bytes(d["contenuto"]),
        media_type=d["mime"],
        headers={"Content-Disposition": f"inline; filename*=UTF-8''{quote(d['filename'])}"},
    )


@app.patch("/api/documenti/{did}/estratto")
def modifica_estratto(did: int, body: dict):
    """Corregge o completa a mano i dati estratti (es. una scadenza aggiunta)."""
    d = _documento(did, "id, estratto")
    if d["estratto"] is None:
        raise HTTPException(409, "Il documento non è ancora stato analizzato.")
    estratto = {**d["estratto"], **body}
    db.run("UPDATE documenti SET estratto=%s, updated_at=now() WHERE id=%s", (Jsonb(estratto), did))
    return _documento(did, CAMPI_DOC + ", estratto")


class ConsegnaIn(BaseModel):
    data: date


def _cambia_date_contratto(cid: int, cambia, data_inizio: date | None = None) -> dict:
    """Applica una modifica alle date del contratto della commessa e ricalcola i suoi programmi
    con le milestone spostate. cambia(estratto, calendario) -> (estratto, mappa vecchia → nuova data)."""
    _commessa(cid)
    doc = db.one(
        "SELECT id, estratto FROM documenti WHERE commessa_id=%s AND tipo='contratto' AND stato='analizzato' ORDER BY id LIMIT 1",
        (cid,),
    )
    if not doc or not doc["estratto"]:
        raise HTTPException(400, "Carica e analizza prima il contratto.")
    oggi = date.today()
    programmi = db.all_("SELECT * FROM programmi WHERE commessa_id=%s AND stato='pronto' AND piano IS NOT NULL", (cid,))
    cal = scheduler.Calendario.da_parametri((programmi[0]["parametri"] if programmi else None) or {}, range(oggi.year - 3, oggi.year + 15))
    contratto, mappa = cambia(doc["estratto"], cal)
    nuovi = []
    for prog in programmi:
        parametri = {**(prog["parametri"] or {}), **({"data_inizio": data_inizio.isoformat()} if data_inizio else {})}
        try:
            nuovi.append((prog["id"], parametri, jobs.ricalcola(jobs.sposta_milestones(prog["piano"], mappa), parametri, contratto)))
        except scheduler.SchedulerError as e:
            raise HTTPException(400, str(e))
    db.run("UPDATE documenti SET estratto=%s, updated_at=now() WHERE id=%s", (Jsonb(contratto), doc["id"]))
    for pid, parametri, piano in nuovi:
        db.run("UPDATE programmi SET parametri=%s, piano=%s, updated_at=now() WHERE id=%s", (Jsonb(parametri), Jsonb(piano), pid))
    return {"estratto": contratto, "programmi": len(nuovi)}


@app.put("/api/commesse/{cid}/consegna")
def modifica_consegna(cid: int, body: ConsegnaIn):
    """Cambia la data di consegna lavori: sposta le scadenze del contratto che ne dipendono e
    ricalcola i programmi della commessa con le nuove milestone."""
    return _cambia_date_contratto(cid, lambda e, cal: jobs.sposta_consegna(e, body.data, cal), body.data)


@app.put("/api/commesse/{cid}/ultimazione")
def modifica_ultimazione(cid: int, body: ConsegnaIn):
    """Cambia la data di ultimazione lavori (scadenza finale) e ricalcola i programmi della commessa."""
    return _cambia_date_contratto(cid, lambda e, cal: jobs.sposta_ultimazione(e, body.data))


@app.delete("/api/documenti/{did}")
def elimina_documento(did: int):
    _documento(did)
    db.run("DELETE FROM documenti WHERE id=%s", (did,))
    return {"ok": True}


# ---------------------------------------------------------------------------
# Programma lavori


class Chiusura(BaseModel):
    dal: date
    al: date


class Parametri(BaseModel):
    data_inizio: date | None = None
    lavora_sabato: bool = False
    chiusura_agosto: bool = True
    chiusura_natale: bool = True
    chiusure: list[Chiusura] = []
    note: str = Field("", max_length=4000)


def _parametri_json(p: Parametri) -> dict:
    d = p.model_dump(mode="json")
    if not d["data_inizio"]:
        d.pop("data_inizio")
    return d


@app.post("/api/commesse/{cid}/programmi")
def genera(cid: int, body: Parametri):
    _commessa(cid)
    if not config.ai_configured():
        raise HTTPException(503, f"Chiave {config.ai_key_name()} non impostata su Railway.")
    analizzati = db.one("SELECT count(*) AS n FROM documenti WHERE commessa_id=%s AND stato='analizzato'", (cid,))["n"]
    if not analizzati:
        raise HTTPException(400, "Prima carica e analizza almeno un documento (contratto e CME).")
    in_corso = db.one("SELECT id FROM programmi WHERE commessa_id=%s AND stato='in_generazione'", (cid,))
    if in_corso:
        raise HTTPException(409, "C'è già un programma in generazione per questa commessa.")
    prog = db.one(
        "INSERT INTO programmi (commessa_id, parametri) VALUES (%s, %s) RETURNING id, commessa_id, stato, created_at",
        (cid, Jsonb(_parametri_json(body))),
    )
    jobs.submit(jobs.genera_programma, prog["id"])
    return prog


@app.get("/api/commesse/{cid}/programmi")
def lista_programmi(cid: int):
    _commessa(cid)
    return db.all_(
        """SELECT id, stato, errore, parametri, created_at, updated_at,
                  piano->'calcolo'->>'inizio' AS inizio, piano->'calcolo'->>'fine' AS fine,
                  jsonb_array_length(COALESCE(piano->'attivita', '[]'::jsonb)) AS n_attivita
           FROM programmi WHERE commessa_id=%s ORDER BY id DESC""",
        (cid,),
    )


def _programma(pid: int) -> dict:
    p = db.one("SELECT * FROM programmi WHERE id=%s", (pid,))
    if not p:
        raise HTTPException(404, "Programma non trovato.")
    return p


@app.get("/api/programmi/{pid}")
def leggi_programma(pid: int):
    return _programma(pid)


@app.delete("/api/programmi/{pid}")
def elimina_programma(pid: int):
    _programma(pid)
    db.run("DELETE FROM programmi WHERE id=%s", (pid,))
    return {"ok": True}


class Mezzo(BaseModel):
    nome: str
    quantita: int = 1


class Materiale(BaseModel):
    nome: str
    quantita: float = 0
    um: str = ""
    specifica: str = ""


class Legame(BaseModel):
    id: str
    tipo: str = Field("FS", pattern="^(FS|SS|FF)$")
    ritardo_giorni: int = 0


class AttivitaIn(BaseModel):
    id: str = Field(min_length=1, max_length=20)
    fase: str = ""
    nome: str = Field(min_length=1)
    descrizione: str = ""
    voci_cme: list[str] = []
    quantita: float = 0
    um: str = ""
    resa_giornaliera: float = 0
    durata_giorni: int = Field(1, ge=1, le=2000)
    persone: int = Field(0, ge=0, le=500)
    composizione_squadra: str = ""
    mezzi: list[Mezzo] = []
    materiali: list[Materiale] = []
    predecessori: list[Legame] = []
    note: str = ""
    inizio_minimo: str = ""   # AAAA-MM-GG: la lavorazione non parte prima di questa data


def _salva_ricalcolato(prog: dict, piano: dict) -> dict:
    _, contratto = jobs.contesto_commessa(prog["commessa_id"])
    try:
        nuovo = jobs.ricalcola(piano, prog["parametri"] or {}, contratto)
    except scheduler.SchedulerError as e:
        raise HTTPException(400, str(e))
    return db.one("UPDATE programmi SET piano=%s, updated_at=now() WHERE id=%s RETURNING *", (Jsonb(nuovo), prog["id"]))


def _piano_pronto(pid: int) -> tuple[dict, dict]:
    prog = _programma(pid)
    if prog["stato"] != "pronto" or not prog["piano"]:
        raise HTTPException(409, "Il programma non è ancora pronto.")
    return prog, prog["piano"]


@app.put("/api/programmi/{pid}/attivita/{aid}")
def modifica_attivita(pid: int, aid: str, body: AttivitaIn):
    prog, piano = _piano_pronto(pid)
    attivita = piano["attivita"]
    idx = next((k for k, a in enumerate(attivita) if a["id"] == aid), None)
    if idx is None:
        raise HTTPException(404, "Attività non trovata.")
    nuovo = body.model_dump()
    if nuovo["id"] != aid and any(a["id"] == nuovo["id"] for a in attivita):
        raise HTTPException(400, f"Esiste già un'attività {nuovo['id']}.")
    attivita[idx] = nuovo
    if nuovo["id"] != aid:  # rinomina: aggiorna legami e milestone
        for a in attivita:
            for p in a.get("predecessori", []):
                if p["id"] == aid:
                    p["id"] = nuovo["id"]
        for m in piano.get("milestones", []):
            m["attivita"] = [nuovo["id"] if x == aid else x for x in m.get("attivita", [])]
    return _salva_ricalcolato(prog, piano)


@app.post("/api/programmi/{pid}/attivita")
def aggiungi_attivita(pid: int, body: AttivitaIn):
    prog, piano = _piano_pronto(pid)
    if any(a["id"] == body.id for a in piano["attivita"]):
        raise HTTPException(400, f"Esiste già un'attività {body.id}.")
    piano["attivita"].append(body.model_dump())
    return _salva_ricalcolato(prog, piano)


@app.delete("/api/programmi/{pid}/attivita/{aid}")
def elimina_attivita(pid: int, aid: str):
    prog, piano = _piano_pronto(pid)
    piano["attivita"] = [a for a in piano["attivita"] if a["id"] != aid]
    for a in piano["attivita"]:
        a["predecessori"] = [p for p in a.get("predecessori", []) if p["id"] != aid]
    for m in piano.get("milestones", []):
        m["attivita"] = [x for x in m.get("attivita", []) if x != aid]
    return _salva_ricalcolato(prog, piano)


@app.put("/api/programmi/{pid}/parametri")
def modifica_parametri(pid: int, body: Parametri):
    prog, piano = _piano_pronto(pid)
    prog["parametri"] = _parametri_json(body)
    db.run("UPDATE programmi SET parametri=%s WHERE id=%s", (Jsonb(prog["parametri"]), pid))
    return _salva_ricalcolato(prog, piano)


# Fondazioni a cadenza: le lavorazioni di plinti e travi stimate da Claude diventano le fasi
# simulate nel pannello con le rese e la squadra dell'impresa.

FASI_FONDAZIONI = [
    ("M", "Magrone plinti", "n"), ("A", "Armatura plinti e armatubi", "n"), ("G", "Casseratura e getto plinti", "n"),
    ("D", "Disarmo plinti", "n"), ("R", "Rottura attacchi plinto-trave e piegatura ferri", "attacchi"),
    ("TS", "Scavo travi di fondazione", "m"), ("TM", "Magrone travi di fondazione", "m"), ("TF", "Armatura travi di fondazione", "m"),
    ("TC", "Casseratura travi di fondazione", "m"), ("TG", "Getto travi di fondazione", "m"), ("TD", "Scasseratura travi di fondazione", "m"),
]


class RecuperoIn(BaseModel):
    id: str
    persone: int = Field(ge=0, le=500)
    durata_giorni: int = Field(ge=1, le=2000)


class FondazioniIn(BaseModel):
    parametri: dict
    sostituisce: list[str] = []
    giornaliero: list[dict] = Field(min_length=1)
    recupero: list[RecuperoIn] = []
    sposta_avanzamento: dict[str, str] = {}  # lavorazione sostituita → nuova fase a cadenza (FC-…)


@app.put("/api/programmi/{pid}/plinti")
def applica_fondazioni(pid: int, body: FondazioniIn):
    prog, piano = _piano_pronto(pid)
    attivita = piano["attivita"]
    ids = {a["id"] for a in attivita}
    nuovi_ids = [f"FC-{k}" for k, _, _ in FASI_FONDAZIONI]
    via = (set(body.sostituisce) & ids) | (set(nuovi_ids) & ids)
    vecchie = [a for a in attivita if a["id"] in via]
    fase = next((a.get("fase", "") for a in vecchie if a.get("fase")), "")
    p = body.parametri
    giorni = [g.get("giorno") for g in body.giornaliero]
    operai, ferraioli = int(p.get("squadra_operai") or 0), int(p.get("squadra_ferraioli") or 0)
    persone = {"G": operai + 1, "A": ferraioli, "R": int(p.get("operai_motopicca") or 0), "TS": 1}
    squadra = {
        "G": f"1 capo squadra, {operai} operai: magrone, casseratura, getto e disarmo di plinti e travi",
        "A": f"{ferraioli} ferraioli: armature di plinti e travi", "R": "operaio con motopicca", "TS": "1 escavatorista",
    }
    nuove = []
    for k, nome, um in FASI_FONDAZIONI:
        lavorati = [i for i, g in enumerate(body.giornaliero) if float(g.get(k) or 0) > 0.01]
        if not lavorati:
            continue
        da, a = lavorati[0], lavorati[-1]
        quantita = round(sum(float(g.get(k) or 0) for g in body.giornaliero), 1)
        durata = a - da + 1
        nuove.append({
            "id": f"FC-{k}", "fase": fase, "nome": nome,
            "descrizione": "Fase a cadenza calcolata con le rese e la squadra dell'impresa (pannello Fondazioni a cadenza).",
            "voci_cme": [], "quantita": quantita, "um": um, "resa_giornaliera": round(quantita / durata, 2), "durata_giorni": durata,
            "persone": persone.get(k, 0), "composizione_squadra": squadra.get(k, "stessa squadra delle fondazioni"),
            "mezzi": [], "materiali": [], "note": "", "inizio_minimo": giorni[da],
            "predecessori": [] if k == "M" else [{"id": "FC-M", "tipo": "SS", "ritardo_giorni": 0}],
        })
    if not nuove:
        raise HTTPException(400, "La simulazione non contiene lavorazioni.")
    ultime = [x["id"] for x in nuove if x["id"] in ("FC-R", "FC-TD")] or [nuove[-1]["id"]]
    resto = [a for a in attivita if a["id"] not in via]
    for a in resto:  # chi veniva dopo plinti e travi parte a fondazioni finite
        prima = a.get("predecessori", []) or []
        if any(x["id"] in via for x in prima):
            tenuti = [x for x in prima if x["id"] not in via]
            a["predecessori"] = tenuti + [{"id": u, "tipo": "FS", "ritardo_giorni": 0} for u in ultime if u not in {x["id"] for x in tenuti}]
    for m in piano.get("milestones", []) or []:
        lista = m.get("attivita", []) or []
        if any(x in via for x in lista):
            m["attivita"] = [x for x in lista if x not in via] + ultime
    per_id = {a["id"]: a for a in resto}
    for r in body.recupero:  # persone in più sulle lavorazioni successive per recuperare i giorni
        a = per_id.get(r.id)
        if a:
            a["persone"], a["durata_giorni"] = r.persone, r.durata_giorni
            if a.get("quantita"):
                a["resa_giornaliera"] = round(a["quantita"] / r.durata_giorni, 3)
    piano["attivita"] = resto + nuove
    piano["plinti"] = {"parametri": p, "giornaliero": body.giornaliero, "sostituite": sorted(via - set(nuovi_ids)) or (piano.get("plinti") or {}).get("sostituite", [])}
    ris = _salva_ricalcolato(prog, piano)
    # dopo il salvataggio, le quantità registrate in Avanzamento sulle lavorazioni sostituite passano alle nuove fasi
    nuove_ids = {x["id"] for x in nuove}
    sposta: dict[str, list[str]] = {}
    for vecchia, nuova in body.sposta_avanzamento.items():
        if vecchia in via and vecchia != nuova and nuova in nuove_ids:
            sposta.setdefault(nuova, []).append(vecchia)
    for nuova, vecchie in sposta.items():
        db.run(
            "INSERT INTO avanzamento (programma_id, attivita_id, giorno, quantita) "
            "SELECT programma_id, %s, giorno, SUM(quantita) FROM avanzamento WHERE programma_id=%s AND attivita_id = ANY(%s) GROUP BY programma_id, giorno "
            "ON CONFLICT (programma_id, attivita_id, giorno) DO UPDATE SET quantita=avanzamento.quantita + EXCLUDED.quantita, updated_at=now()",
            (nuova, pid, vecchie),
        )
        db.run("DELETE FROM avanzamento WHERE programma_id=%s AND attivita_id = ANY(%s)", (pid, vecchie))
    return ris


# Scheda operativa di una lavorazione (generata da Claude e salvata)


def _attivita(piano: dict, aid: str) -> dict:
    a = next((x for x in piano.get("attivita", []) if x["id"] == aid), None)
    if not a:
        raise HTTPException(404, "Lavorazione non trovata.")
    return a


@app.get("/api/programmi/{pid}/schede/{aid}")
def leggi_scheda(pid: int, aid: str):
    _programma(pid)
    r = db.one("SELECT scheda, updated_at FROM schede WHERE programma_id=%s AND attivita_id=%s", (pid, aid))
    return r or {"scheda": None}


@app.post("/api/programmi/{pid}/schede/{aid}")
def genera_scheda(pid: int, aid: str):
    prog, piano = _piano_pronto(pid)
    a = _attivita(piano, aid)
    if not config.ai_configured():
        raise HTTPException(503, f"Chiave {config.ai_key_name()} non impostata su Railway.")
    contesto, _ = jobs.contesto_commessa(prog["commessa_id"], senza=("cme",))
    dati = {k: a.get(k) for k in ("id", "fase", "nome", "descrizione", "voci_cme", "quantita", "um", "resa_giornaliera",
                                    "durata_giorni", "persone", "composizione_squadra", "mezzi", "materiali", "note")}
    fase = next((f for f in piano.get("fasi", []) if f["codice"] == a.get("fase")), None)
    dati["nome_fase"] = fase["nome"] if fase else ""
    try:
        scheda = ai.scheda_lavorazione(dati, contesto)
    except ai.AIError as e:
        raise HTTPException(502, str(e))
    db.run(
        "INSERT INTO schede (programma_id, attivita_id, scheda) VALUES (%s, %s, %s) "
        "ON CONFLICT (programma_id, attivita_id) DO UPDATE SET scheda=EXCLUDED.scheda, updated_at=now()",
        (pid, aid, Jsonb(scheda)),
    )
    return {"scheda": scheda}


# Avanzamento: quantità eseguite giorno per giorno


class AvanzamentoIn(BaseModel):
    attivita_id: str = Field(min_length=1, max_length=40)
    giorno: date
    quantita: float | None = Field(default=None, ge=0)


@app.get("/api/programmi/{pid}/avanzamento")
def leggi_avanzamento(pid: int):
    prog, piano = _piano_pronto(pid)
    calc = piano.get("calcolo") or {}
    inizio, fine = date.fromisoformat(calc["inizio"]), date.fromisoformat(calc["fine"])
    oggi = date.today()
    cal = scheduler.Calendario.da_parametri(prog["parametri"] or {}, range(inizio.year - 1, max(fine.year, oggi.year) + 2))
    giorni, d = [], inizio
    ultimo = max(fine, oggi) + timedelta(days=60)
    while d <= ultimo:
        if cal.lavorativo(d):
            giorni.append(d.isoformat())
        d += timedelta(days=1)
    righe = db.all_(
        "SELECT attivita_id, giorno, quantita FROM avanzamento WHERE programma_id=%s ORDER BY giorno", (pid,)
    )
    return {"giorni_lavorativi": giorni, "registrazioni": [{**r, "giorno": r["giorno"].isoformat()} for r in righe]}


@app.put("/api/programmi/{pid}/avanzamento")
def registra_avanzamento(pid: int, body: AvanzamentoIn):
    _, piano = _piano_pronto(pid)
    _attivita(piano, body.attivita_id)
    if body.quantita is None:
        db.run("DELETE FROM avanzamento WHERE programma_id=%s AND attivita_id=%s AND giorno=%s", (pid, body.attivita_id, body.giorno))
    else:
        db.run(
            "INSERT INTO avanzamento (programma_id, attivita_id, giorno, quantita) VALUES (%s, %s, %s, %s) "
            "ON CONFLICT (programma_id, attivita_id, giorno) DO UPDATE SET quantita=EXCLUDED.quantita, updated_at=now()",
            (pid, body.attivita_id, body.giorno, body.quantita),
        )
    return {"ok": True}


def _nome_file(commessa: dict, ext: str) -> str:
    base = "".join(ch if ch.isalnum() or ch in "-_ " else "_" for ch in commessa["nome"]).strip().replace(" ", "_")
    return f"Cronoprogramma_{base or 'commessa'}.{ext}"


@app.get("/api/programmi/{pid}/export.xlsx")
def export_excel(pid: int):
    prog, piano = _piano_pronto(pid)
    commessa = _commessa(prog["commessa_id"])
    return Response(
        exporters.excel(commessa, piano),
        media_type=docs.XLSX,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(_nome_file(commessa, 'xlsx'))}"},
    )


@app.get("/api/programmi/{pid}/export.xml")
def export_project(pid: int):
    prog, piano = _piano_pronto(pid)
    commessa = _commessa(prog["commessa_id"])
    return Response(
        exporters.ms_project_xml(commessa, piano),
        media_type="application/xml",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(_nome_file(commessa, 'xml'))}"},
    )


# ---------------------------------------------------------------------------
# Domande sui documenti


class Domanda(BaseModel):
    domanda: str = Field(min_length=3, max_length=2000)


def cerca(cid: int, testo: str, limite: int = 12) -> list[dict]:
    risultati: dict[int, dict] = {}
    vett = embeddings.embed([testo], "query")
    if vett:
        for r in db.all_(
            """SELECT c.id, c.pagina, c.testo, d.filename FROM chunks c JOIN documenti d ON d.id=c.documento_id
               WHERE c.commessa_id=%s AND c.embedding IS NOT NULL ORDER BY c.embedding <=> %s::vector LIMIT %s""",
            (cid, str(vett[0]), limite),
        ):
            risultati[r["id"]] = r
    for r in db.all_(
        """SELECT c.id, c.pagina, c.testo, d.filename FROM chunks c JOIN documenti d ON d.id=c.documento_id
           WHERE c.commessa_id=%s AND c.tsv @@ websearch_to_tsquery('italian', %s)
           ORDER BY ts_rank(c.tsv, websearch_to_tsquery('italian', %s)) DESC LIMIT %s""",
        (cid, testo, testo, limite),
    ):
        risultati.setdefault(r["id"], r)
    if not risultati:
        # Nessuna corrispondenza esatta: proviamo con le singole parole (OR).
        parole = " OR ".join(w for w in testo.split() if len(w) > 3)
        if parole:
            for r in db.all_(
                """SELECT c.id, c.pagina, c.testo, d.filename FROM chunks c JOIN documenti d ON d.id=c.documento_id
                   WHERE c.commessa_id=%s AND c.tsv @@ websearch_to_tsquery('italian', %s)
                   ORDER BY ts_rank(c.tsv, websearch_to_tsquery('italian', %s)) DESC LIMIT %s""",
                (cid, parole, parole, limite),
            ):
                risultati.setdefault(r["id"], r)
    return list(risultati.values())[: limite + 6]


@app.post("/api/commesse/{cid}/domande")
def domanda(cid: int, body: Domanda):
    _commessa(cid)
    if not config.ai_configured():
        raise HTTPException(503, f"Chiave {config.ai_key_name()} non impostata su Railway.")
    estratti = cerca(cid, body.domanda)
    if not estratti:
        return {"risposta": "Non ho trovato nei documenti caricati nulla di collegato a questa domanda. Prova con altre parole.", "fonti": []}
    try:
        risposta = ai.rispondi(body.domanda, estratti)
    except ai.AIError as e:
        raise HTTPException(502, str(e))
    fonti = sorted({(e["filename"], e["pagina"]) for e in estratti})
    return {"risposta": risposta, "fonti": [{"filename": f, "pagina": p} for f, p in fonti]}


# ---------------------------------------------------------------------------
# Interfaccia

app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/")
def index():
    return FileResponse(STATIC / "index.html", headers={"Cache-Control": "no-cache"})
