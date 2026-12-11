import io
from datetime import date

import pymupdf as fitz
from openpyxl import Workbook, load_workbook

from app import docs, exporters
from app.scheduler import calcola


def make_pdf(pages: int, text: str = "Articolo {n}: scavo di sbancamento") -> bytes:
    doc = fitz.open()
    for n in range(pages):
        page = doc.new_page()
        page.insert_text((72, 72), text.format(n=n + 1))
    data = doc.tobytes()
    doc.close()
    return data


def test_content_parts_divide_per_tipo():
    pdf = make_pdf(90)
    parts = docs.content_parts(pdf, docs.PDF, "cme.pdf", "cme")
    assert [p["pagine"] for p in parts] == [(1, 40), (41, 80), (81, 90)]
    assert parts[0]["blocks"][0]["type"] == "document"
    assert len(docs.content_parts(pdf, docs.PDF, "contratto.pdf", "contratto")) == 1


def test_testo_e_frammenti():
    pdf = make_pdf(2, "Penale per ritardo pari all'uno per mille per ogni giorno. Pagina {n}")
    pages = docs.page_texts(pdf, docs.PDF)
    assert pages[1][0] == 2 and "Penale" in pages[1][1]
    chunks = docs.chunk_pages([(1, "parola " * 600)], size=1500, overlap=200)
    assert len(chunks) == 4 and all(p == 1 for p, _ in chunks)


def test_xlsx_to_text():
    wb = Workbook()
    ws = wb.active
    ws.append(["Codice", "Descrizione", "UM", "Quantità"])
    ws.append(["E.01", "Scavo", "m³", 120.5])
    buf = io.BytesIO()
    wb.save(buf)
    text = docs.xlsx_to_text(buf.getvalue())
    assert "E.01 | Scavo | m³ | 120.5" in text
    assert docs.guess_mime("CME.XLSX", None) == docs.XLSX


def piano_calcolato():
    p = {
        "fasi": [{"codice": "F01", "nome": "Scavi"}, {"codice": "F02", "nome": "Strutture"}],
        "attivita": [
            {"id": "A010", "fase": "F01", "nome": "Scavo", "descrizione": "Scavo di sbancamento", "voci_cme": ["E.01"],
             "quantita": 120, "um": "m³", "resa_giornaliera": 60, "durata_giorni": 2, "persone": 3,
             "composizione_squadra": "1 escavatorista, 2 operai", "mezzi": [{"nome": "Escavatore", "quantita": 1}],
             "materiali": [], "predecessori": [], "note": ""},
            {"id": "A020", "fase": "F02", "nome": "Fondazioni & plinti <c>", "descrizione": "", "voci_cme": [],
             "quantita": 0, "um": "", "resa_giornaliera": 0, "durata_giorni": 8, "persone": 5, "composizione_squadra": "",
             "mezzi": [], "materiali": [{"nome": "Calcestruzzo", "quantita": 40, "um": "m³", "specifica": "C25/30"}],
             "predecessori": [{"id": "A010", "tipo": "FS", "ritardo_giorni": 1}], "note": ""},
        ],
        "milestones": [{"nome": "Fine fondazioni", "data": "2026-03-31", "attivita": ["A020"], "descrizione": ""}],
        "ipotesi": ["Resa scavo 60 m³/g"],
        "avvisi": [],
    }
    return calcola(p, {}, date(2026, 3, 2), date(2026, 6, 30))


def test_export_excel():
    data = exporters.excel({"nome": "Scuola"}, piano_calcolato())
    wb = load_workbook(io.BytesIO(data))
    assert wb.sheetnames == ["Cronoprogramma", "Risorse", "Materiali e mezzi", "Scadenze e note"]
    ws = wb["Cronoprogramma"]
    assert ws["A5"].value == "A010" and ws["C6"].value == "Fondazioni & plinti <c>"
    assert ws["O6"].value == "A010 FS+1"


def test_export_ms_project_xml_valido():
    import xml.etree.ElementTree as ET

    data = exporters.ms_project_xml({"nome": "Scuola & palestra"}, piano_calcolato())
    root = ET.fromstring(data)
    ns = {"p": "http://schemas.microsoft.com/project"}
    tasks = root.findall("p:Tasks/p:Task", ns)
    assert len(tasks) == 1 + 2 + 2  # progetto + 2 fasi + 2 attività
    link = root.find(".//p:PredecessorLink/p:PredecessorUID", ns)
    assert link is not None and link.text == "2"
