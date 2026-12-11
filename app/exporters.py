"""Export del programma lavori: Excel e XML di MS Project."""

import io
from datetime import date, timedelta
from xml.sax.saxutils import escape

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ARANCIO = "FF8A26"
GRAFITE = "2C2C2C"
INFO = "2F6FA3"
INTESTAZIONE = "FBFAF8"
LINEA = Side(style="thin", color="ECEAE6")


def _lunedi(d: date) -> date:
    return d - timedelta(days=d.weekday())


def _testo_lista(items: list[dict], chiavi: tuple[str, ...]) -> str:
    out = []
    for it in items or []:
        parti = [str(it.get(k)) for k in chiavi if it.get(k) not in (None, "", 0)]
        out.append(" ".join(parti))
    return "; ".join(out)


def excel(commessa: dict, piano: dict) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Cronoprogramma"
    att = piano["attivita"]
    fasi = {f["codice"]: f["nome"] for f in piano.get("fasi", [])}

    bold = Font(bold=True, color=GRAFITE)
    head_fill = PatternFill("solid", fgColor=INTESTAZIONE)

    ws["A1"] = f"Cronoprogramma — {commessa['nome']}"
    ws["A1"].font = Font(bold=True, size=14, color=GRAFITE)
    calc = piano.get("calcolo", {})
    ws["A2"] = f"Inizio {calc.get('inizio', '')} · Fine {calc.get('fine', '')} · {calc.get('giorni_lavorativi', '')} giorni lavorativi"

    colonne = ["ID", "Fase", "Attività", "Inizio", "Fine", "Giorni lav.", "Margine", "Critica", "Persone", "Squadra", "Quantità", "UM", "Mezzi", "Materiali", "Predecessori", "Voci CME"]
    riga0 = 4
    for c, nome in enumerate(colonne, 1):
        cell = ws.cell(riga0, c, nome)
        cell.font = bold
        cell.fill = head_fill

    inizio = date.fromisoformat(calc["inizio"])
    fine = date.fromisoformat(calc["fine"])
    settimane = []
    s = _lunedi(inizio)
    while s <= fine:
        settimane.append(s)
        s += timedelta(days=7)
    col0 = len(colonne) + 1
    for k, s in enumerate(settimane):
        cell = ws.cell(riga0, col0 + k, s.strftime("%d/%m/%y"))
        cell.font = Font(size=8, color="6B6B6B")
        cell.alignment = Alignment(text_rotation=90)
        ws.column_dimensions[get_column_letter(col0 + k)].width = 3.2

    for r, a in enumerate(att, riga0 + 1):
        valori = [
            a["id"],
            fasi.get(a.get("fase"), a.get("fase", "")),
            a["nome"],
            date.fromisoformat(a["inizio"]),
            date.fromisoformat(a["fine"]),
            a["durata_giorni"],
            a.get("margine_giorni", 0),
            "sì" if a.get("critica") else "",
            a.get("persone", 0),
            a.get("composizione_squadra", ""),
            a.get("quantita") or None,
            a.get("um", ""),
            _testo_lista(a.get("mezzi"), ("quantita", "nome")),
            _testo_lista(a.get("materiali"), ("nome", "quantita", "um")),
            ", ".join(f"{p['id']} {p['tipo']}{'+' if p['ritardo_giorni'] >= 0 else ''}{p['ritardo_giorni']}" if p["ritardo_giorni"] else f"{p['id']} {p['tipo']}" for p in a.get("predecessori", [])),
            ", ".join(a.get("voci_cme", [])),
        ]
        for c, v in enumerate(valori, 1):
            cell = ws.cell(r, c, v)
            cell.border = Border(bottom=LINEA)
            if isinstance(v, date):
                cell.number_format = "DD/MM/YYYY"
        a_i, a_f = date.fromisoformat(a["inizio"]), date.fromisoformat(a["fine"])
        fill = PatternFill("solid", fgColor=ARANCIO if a.get("critica") else INFO)
        for k, s in enumerate(settimane):
            if s <= a_f and s + timedelta(days=6) >= a_i:
                ws.cell(r, col0 + k).fill = fill

    larghezze = [8, 18, 42, 11, 11, 8, 8, 7, 8, 30, 10, 6, 28, 36, 20, 20]
    for c, w in enumerate(larghezze, 1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = ws.cell(riga0 + 1, 4)

    # Foglio risorse
    wr = wb.create_sheet("Risorse")
    wr.append(["Settimana dal", "Persone (picco)", "Persone (media)"])
    for c in wr[1]:
        c.font = bold
        c.fill = head_fill
    for x in calc.get("risorse", []):
        wr.append([date.fromisoformat(x["settimana"]), x["picco"], x["media"]])
        wr.cell(wr.max_row, 1).number_format = "DD/MM/YYYY"
    wr.column_dimensions["A"].width = 14
    wr.column_dimensions["B"].width = 16
    wr.column_dimensions["C"].width = 16

    # Foglio materiali e mezzi
    wm = wb.create_sheet("Materiali e mezzi")
    wm.append(["Attività", "Tipo", "Descrizione", "Quantità", "UM", "Specifica", "Dal", "Al"])
    for c in wm[1]:
        c.font = bold
        c.fill = head_fill
    for a in att:
        for m in a.get("materiali", []):
            wm.append([a["id"], "Materiale", m.get("nome"), m.get("quantita"), m.get("um"), m.get("specifica"), a["inizio"], a["fine"]])
        for m in a.get("mezzi", []):
            wm.append([a["id"], "Mezzo", m.get("nome"), m.get("quantita"), "n.", "", a["inizio"], a["fine"]])
    for col, w in zip("ABCDEFGH", (9, 11, 40, 10, 6, 40, 11, 11)):
        wm.column_dimensions[col].width = w

    # Foglio milestone e note
    wn = wb.create_sheet("Scadenze e note")
    wn.append(["Milestone", "Scadenza", "Fine prevista", "Esito", "Margine (giorni)"])
    for c in wn[1]:
        c.font = bold
        c.fill = head_fill
    for m in piano.get("milestones", []):
        esito = {"ok": "Rispettata", "in_ritardo": "In ritardo"}.get(m.get("stato"), "Senza data")
        wn.append([m["nome"], m.get("data", ""), m.get("fine_prevista", ""), esito, m.get("margine_giorni")])
    wn.append([])
    wn.append(["Ipotesi"])
    wn.cell(wn.max_row, 1).font = bold
    for x in piano.get("ipotesi", []):
        wn.append([x])
    wn.append([])
    wn.append(["Avvisi"])
    wn.cell(wn.max_row, 1).font = bold
    for x in piano.get("avvisi", []) + calc.get("avvisi", []):
        wn.append([x])
    wn.column_dimensions["A"].width = 60
    for col in "BCDE":
        wn.column_dimensions[col].width = 16

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def ms_project_xml(commessa: dict, piano: dict) -> bytes:
    """XML importabile in Microsoft Project (File → Apri → XML)."""
    calc = piano["calcolo"]
    tipo_link = {"FF": 0, "FS": 1, "SF": 2, "SS": 3}
    uid = {a["id"]: n for n, a in enumerate(piano["attivita"], 2)}
    righe = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Project xmlns="http://schemas.microsoft.com/project">',
        f"<Name>{escape(commessa['nome'])}</Name>",
        f"<Title>{escape(commessa['nome'])}</Title>",
        f"<StartDate>{calc['inizio']}T08:00:00</StartDate>",
        f"<FinishDate>{calc['fine']}T17:00:00</FinishDate>",
        "<ScheduleFromStart>1</ScheduleFromStart>",
        "<MinutesPerDay>480</MinutesPerDay>",
        "<MinutesPerWeek>2400</MinutesPerWeek>",
        "<DaysPerMonth>20</DaysPerMonth>",
        "<Tasks>",
        "<Task><UID>0</UID><ID>0</ID>"
        f"<Name>{escape(commessa['nome'])}</Name><OutlineLevel>0</OutlineLevel><Summary>1</Summary></Task>",
    ]
    task_id = 1
    fasi = piano.get("fasi", [])
    per_fase: dict[str, list[dict]] = {}
    for a in piano["attivita"]:
        per_fase.setdefault(a.get("fase", ""), []).append(a)
    uid_fase = len(piano["attivita"]) + 2

    def task(a: dict, livello: int) -> str:
        nonlocal task_id
        links = "".join(
            f"<PredecessorLink><PredecessorUID>{uid[p['id']]}</PredecessorUID><Type>{tipo_link.get(p['tipo'], 1)}</Type>"
            f"<LinkLag>{int(p['ritardo_giorni']) * 4800}</LinkLag><LagFormat>7</LagFormat></PredecessorLink>"
            for p in a.get("predecessori", [])
            if p["id"] in uid
        )
        note = escape(a.get("descrizione", ""))
        x = (
            f"<Task><UID>{uid[a['id']]}</UID><ID>{task_id}</ID><Name>{escape(a['id'] + ' ' + a['nome'])}</Name>"
            f"<OutlineLevel>{livello}</OutlineLevel><Start>{a['inizio']}T08:00:00</Start><Finish>{a['fine']}T17:00:00</Finish>"
            f"<Duration>PT{a['durata_giorni'] * 8}H0M0S</Duration><DurationFormat>7</DurationFormat>"
            f"<Critical>{1 if a.get('critica') else 0}</Critical><Notes>{note}</Notes>{links}</Task>"
        )
        task_id += 1
        return x

    usate = set()
    for f in fasi:
        figlie = per_fase.get(f["codice"], [])
        if not figlie:
            continue
        righe.append(
            f"<Task><UID>{uid_fase}</UID><ID>{task_id}</ID><Name>{escape(f['nome'])}</Name>"
            f"<OutlineLevel>1</OutlineLevel><Summary>1</Summary></Task>"
        )
        uid_fase += 1
        task_id += 1
        for a in figlie:
            righe.append(task(a, 2))
            usate.add(a["id"])
    for a in piano["attivita"]:
        if a["id"] not in usate:
            righe.append(task(a, 1))
    righe += ["</Tasks>", "</Project>"]
    return "\n".join(righe).encode("utf-8")
