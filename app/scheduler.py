"""Calcolo delle date del programma lavori (metodo del percorso critico, CPM).

Le durate e i ritardi sono in giorni lavorativi. Il calendario esclude domeniche, festività
nazionali italiane, facoltativamente i sabati e le chiusure (ferie).
"""

from bisect import bisect_left, bisect_right
from dataclasses import dataclass, field
from datetime import date, timedelta
from math import ceil


class SchedulerError(Exception):
    pass


def pasqua(anno: int) -> date:
    """Domenica di Pasqua (algoritmo di Gauss/Meeus, calendario gregoriano)."""
    a = anno % 19
    b, c = divmod(anno, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7  # noqa: E741
    m = (a + 11 * h + 22 * l) // 451
    mese, giorno = divmod(h + l - 7 * m + 114, 31)
    return date(anno, mese, giorno + 1)


def festivita(anno: int) -> set[date]:
    fisse = [(1, 1), (1, 6), (4, 25), (5, 1), (6, 2), (8, 15), (11, 1), (12, 8), (12, 25), (12, 26)]
    giorni = {date(anno, m, g) for m, g in fisse}
    giorni.add(pasqua(anno) + timedelta(days=1))  # Lunedì dell'Angelo
    return giorni


@dataclass
class Calendario:
    lavora_sabato: bool = False
    chiusure: list[tuple[date, date]] = field(default_factory=list)
    _fest: dict[int, set[date]] = field(default_factory=dict, repr=False)

    @classmethod
    def da_parametri(cls, p: dict, anni: range) -> "Calendario":
        chiusure: list[tuple[date, date]] = []
        for anno in anni:
            if p.get("chiusura_agosto"):
                chiusure.append((date(anno, 8, 8), date(anno, 8, 21)))
            if p.get("chiusura_natale"):
                chiusure.append((date(anno, 12, 24), date(anno + 1, 1, 6)))
        for c in p.get("chiusure", []) or []:
            try:
                chiusure.append((date.fromisoformat(c["dal"]), date.fromisoformat(c["al"])))
            except (KeyError, ValueError, TypeError):
                continue
        return cls(lavora_sabato=bool(p.get("lavora_sabato")), chiusure=chiusure)

    def lavorativo(self, d: date) -> bool:
        if d.weekday() == 6 or (d.weekday() == 5 and not self.lavora_sabato):
            return False
        if d.year not in self._fest:
            self._fest[d.year] = festivita(d.year)
        if d in self._fest[d.year]:
            return False
        return not any(a <= d <= b for a, b in self.chiusure)

    def giorni_lavorativi(self, inizio: date, quanti: int) -> list[date]:
        """I primi `quanti` giorni lavorativi a partire da `inizio` (compreso)."""
        out: list[date] = []
        d = inizio
        limite = inizio + timedelta(days=quanti * 3 + 400)
        while len(out) < quanti:
            if d > limite:
                raise SchedulerError("Calendario senza giorni lavorativi sufficienti: controlla le chiusure.")
            if self.lavorativo(d):
                out.append(d)
            d += timedelta(days=1)
        return out

    def aggiungi_lavorativi(self, inizio: date, n: int) -> date:
        """Data del giorno lavorativo n-esimo a partire da inizio (n=1 → primo giorno lavorativo)."""
        return self.giorni_lavorativi(inizio, max(n, 1))[-1]


def durata(att: dict) -> int:
    d = att.get("durata_giorni") or 0
    if not d and att.get("quantita") and att.get("resa_giornaliera"):
        d = ceil(att["quantita"] / att["resa_giornaliera"])
    return max(int(d), 1)


def _a_cadenza(a: dict, b: dict) -> bool:
    """Due lavorazioni sugli stessi elementi, una dietro l'altra (es. magrone e armatura dei plinti):
    stessa unità di misura e quantità quasi uguali. Chi segue non può finire prima di chi la precede."""
    qa, qb = a.get("quantita") or 0, b.get("quantita") or 0
    ua, ub = (a.get("um") or "").strip().lower(), (b.get("um") or "").strip().lower()
    return qa > 0 and qb > 0 and ua == ub and 0.8 <= qa / qb <= 1.25


def _ordine_topologico(ids: list[str], preds: dict[str, list[dict]]) -> list[str]:
    succ: dict[str, list[str]] = {i: [] for i in ids}
    grado = {i: 0 for i in ids}
    for i in ids:
        for p in preds[i]:
            succ[p["id"]].append(i)
            grado[i] += 1
    coda = [i for i in ids if grado[i] == 0]
    ordine: list[str] = []
    while coda:
        n = coda.pop(0)
        ordine.append(n)
        for s in succ[n]:
            grado[s] -= 1
            if grado[s] == 0:
                coda.append(s)
    if len(ordine) != len(ids):
        bloccate = sorted(set(ids) - set(ordine))
        raise SchedulerError("Legami circolari tra le attività: " + ", ".join(bloccate[:12]))
    return ordine


def calcola(piano: dict, parametri: dict, data_inizio: date, scadenza_finale: date | None = None) -> dict:
    """Calcola date, margini e percorso critico. Restituisce il piano arricchito (non modifica l'input)."""
    attivita = [dict(a) for a in piano.get("attivita", [])]
    if not attivita:
        raise SchedulerError("Il programma non contiene attività.")

    ids = [a["id"] for a in attivita]
    if len(set(ids)) != len(ids):
        doppi = sorted({i for i in ids if ids.count(i) > 1})
        raise SchedulerError("Codici attività duplicati: " + ", ".join(doppi))
    per_id = {a["id"]: a for a in attivita}
    avvisi: list[str] = []

    preds: dict[str, list[dict]] = {}
    cadenza: set[tuple[str, str]] = set()  # legami SS tra lavorazioni a cadenza sugli stessi elementi
    for a in attivita:
        validi = []
        for p in a.get("predecessori", []) or []:
            if p.get("id") in per_id and p["id"] != a["id"]:
                validi.append({"id": p["id"], "tipo": p.get("tipo") or "FS", "ritardo_giorni": int(p.get("ritardo_giorni") or 0)})
                if validi[-1]["tipo"] == "SS" and _a_cadenza(per_id[p["id"]], a):
                    cadenza.add((p["id"], a["id"]))
            else:
                avvisi.append(f"{a['id']}: predecessore «{p.get('id')}» inesistente, ignorato.")
        preds[a["id"]] = validi
        a["durata_giorni"] = durata(a)

    ordine = _ordine_topologico(ids, preds)

    # Calendario e vincoli "non prima del" (es. fondazioni che partono quando la zona è pronta).
    anni = range(data_inizio.year - 1, data_inizio.year + 15)
    cal = Calendario.da_parametri(parametri, anni)
    inizio_lav = cal.aggiungi_lavorativi(data_inizio, 1)
    minimi: dict[str, int] = {}
    if any(a.get("inizio_minimo") for a in attivita):
        calendario_lungo = cal.giorni_lavorativi(inizio_lav, 3000)
        for a in attivita:
            try:
                d = date.fromisoformat(a.get("inizio_minimo") or "")
            except ValueError:
                continue
            minimi[a["id"]] = bisect_left(calendario_lungo, d)

    # Passo in avanti (indici di giorno lavorativo, 0 = primo giorno del cantiere).
    es: dict[str, int] = {}
    ef: dict[str, int] = {}
    for i in ordine:
        d = per_id[i]["durata_giorni"]
        s = minimi.get(i, 0)
        for p in preds[i]:
            lag = p["ritardo_giorni"]
            if p["tipo"] == "SS":
                s = max(s, es[p["id"]] + lag)
                if (p["id"], i) in cadenza:  # e finisce dopo chi la precede, con lo stesso sfasamento
                    s = max(s, ef[p["id"]] + lag - d + 1)
            elif p["tipo"] == "FF":
                s = max(s, ef[p["id"]] + lag - d + 1)
            else:
                s = max(s, ef[p["id"]] + 1 + lag)
        es[i] = s
        ef[i] = s + d - 1

    fine_progetto = max(ef.values())

    # Passo all'indietro.
    succ: dict[str, list[tuple[str, dict]]] = {i: [] for i in ids}
    for i in ids:
        for p in preds[i]:
            succ[p["id"]].append((i, p))
    ls: dict[str, int] = {}
    lf: dict[str, int] = {}
    for i in reversed(ordine):
        d = per_id[i]["durata_giorni"]
        f = fine_progetto
        for s_id, p in succ[i]:
            lag = p["ritardo_giorni"]
            if p["tipo"] == "SS":
                f = min(f, ls[s_id] - lag + d - 1)
                if (i, s_id) in cadenza:
                    f = min(f, lf[s_id] - lag)
            elif p["tipo"] == "FF":
                f = min(f, lf[s_id] - lag)
            else:
                f = min(f, ls[s_id] - 1 - lag)
        lf[i] = f
        ls[i] = f - d + 1

    # Conversione in date.
    giorni = cal.giorni_lavorativi(inizio_lav, max(fine_progetto, max(lf.values())) + 1)

    # Passo all'indietro con le scadenze contrattuali: per ogni attività la fine più tarda che
    # rispetta ancora tutte le milestone e l'ultimazione, e quale scadenza la vincola.
    lunghi = cal.giorni_lavorativi(inizio_lav, len(giorni) + 800)
    def indice(d: date) -> int:
        return bisect_right(lunghi, d) - 1
    scad_own: dict[str, tuple[int, str]] = {}
    def vincola(i: str, n: int, nome: str) -> None:
        if i not in scad_own or n < scad_own[i][0]:
            scad_own[i] = (n, nome)
    for m in piano.get("milestones", []) or []:
        try:
            dm = date.fromisoformat(m.get("data") or "")
        except ValueError:
            continue
        for x in m.get("attivita", []) or []:
            if x in per_id:
                vincola(x, indice(dm), m.get("nome") or "Milestone")
    if scadenza_finale:
        for i in ids:
            vincola(i, indice(scadenza_finale), "Ultimazione lavori")
    lf2: dict[str, tuple[int, str] | None] = {}
    for i in reversed(ordine):
        d = per_id[i]["durata_giorni"]
        best = scad_own.get(i)
        for s_id, p in succ[i]:
            if lf2[s_id] is None:
                continue
            n, nome = lf2[s_id]
            ls_s = n - per_id[s_id]["durata_giorni"] + 1
            lag = p["ritardo_giorni"]
            f = ls_s - lag + d - 1 if p["tipo"] == "SS" else n - lag if p["tipo"] == "FF" else ls_s - 1 - lag
            if (i, s_id) in cadenza:
                f = min(f, n - lag)
            if best is None or f < best[0]:
                best = (f, nome)
        lf2[i] = best

    for a in attivita:
        i = a["id"]
        a["predecessori"] = preds[i]
        if lf2[i] is not None:
            n, nome = lf2[i]
            a["fine_entro"] = lunghi[n].isoformat() if 0 <= n < len(lunghi) else (inizio_lav - timedelta(days=1)).isoformat()
            a["fine_entro_per"] = nome
            a["margine_scadenze"] = n - ef[i]
        a["inizio"] = giorni[max(es[i], 0)].isoformat()
        a["fine"] = giorni[max(ef[i], 0)].isoformat()
        a["margine_giorni"] = lf[i] - ef[i]
        a["critica"] = lf[i] - ef[i] <= 0

    fine = giorni[fine_progetto]

    # Fasi: inizio e fine come inviluppo delle attività.
    fasi = []
    for f in piano.get("fasi", []) or []:
        figlie = [a for a in attivita if a.get("fase") == f["codice"]]
        if figlie:
            fasi.append({**f, "inizio": min(a["inizio"] for a in figlie), "fine": max(a["fine"] for a in figlie)})
        else:
            fasi.append({**f, "inizio": "", "fine": ""})

    # Milestone contrattuali: confronto tra scadenza e fine delle attività collegate.
    milestones = []
    for m in piano.get("milestones", []) or []:
        collegate = [per_id[x] for x in m.get("attivita", []) if x in per_id]
        fine_m = max((a["fine"] for a in collegate), default="")
        stato, margine = "senza_data", None
        if m.get("data") and fine_m:
            try:
                scad = date.fromisoformat(m["data"])
                margine = (scad - date.fromisoformat(fine_m)).days
                stato = "ok" if margine >= 0 else "in_ritardo"
            except ValueError:
                pass
        milestones.append({**m, "fine_prevista": fine_m, "stato": stato, "margine_giorni": margine})

    esito_scadenza = None
    if scadenza_finale:
        margine = (scadenza_finale - fine).days
        esito_scadenza = {"scadenza": scadenza_finale.isoformat(), "margine_giorni": margine, "stato": "ok" if margine >= 0 else "in_ritardo"}

    return {
        **piano,
        "attivita": attivita,
        "fasi": fasi,
        "milestones": milestones,
        "calcolo": {
            "inizio": inizio_lav.isoformat(),
            "fine": fine.isoformat(),
            "giorni_lavorativi": fine_progetto + 1,
            "giorni_naturali": (fine - inizio_lav).days + 1,
            "scadenza_finale": esito_scadenza,
            "avvisi": avvisi,
            "risorse": risorse_settimanali(attivita, cal),
            "parametri": parametri,
        },
    }


def risorse_settimanali(attivita: list[dict], cal: Calendario) -> list[dict]:
    """Persone impegnate per settimana: picco giornaliero e media sui giorni lavorati."""
    per_giorno: dict[date, int] = {}
    for a in attivita:
        d = date.fromisoformat(a["inizio"])
        fine = date.fromisoformat(a["fine"])
        while d <= fine:
            if cal.lavorativo(d):
                per_giorno[d] = per_giorno.get(d, 0) + int(a.get("persone") or 0)
            d += timedelta(days=1)
    settimane: dict[date, list[int]] = {}
    for d, n in per_giorno.items():
        settimane.setdefault(d - timedelta(days=d.weekday()), []).append(n)
    return [
        {"settimana": s.isoformat(), "picco": max(v), "media": round(sum(v) / len(v), 1)}
        for s, v in sorted(settimane.items())
    ]
