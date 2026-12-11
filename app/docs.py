"""Lettura dei file caricati: PDF, fogli Excel, immagini.

Prepara i blocchi da inviare a Claude e i frammenti di testo per la ricerca.
"""

import base64
import io

import pymupdf as fitz
from openpyxl import load_workbook

PDF = "application/pdf"
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}

# Margine sotto il limite di 32 MB per richiesta (il base64 pesa +33%).
MAX_PART_BYTES = 18 * 1024 * 1024
# Lato lungo delle pagine rasterizzate quando una singola pagina è troppo pesante.
RASTER_LONG_SIDE = 2400

# Pagine per richiesta, per tipo: più pagine per i testi, meno per CME e tavole
# (più dati da estrarre per pagina).
PAGES_PER_PART = {"contratto": 120, "capitolato": 120, "cme": 40, "tavola": 8, "rese": 60, "altro": 80}


def guess_mime(filename: str, declared: str | None) -> str:
    name = filename.lower()
    if name.endswith(".pdf"):
        return PDF
    if name.endswith(".xlsx") or name.endswith(".xlsm"):
        return XLSX
    if name.endswith(".png"):
        return "image/png"
    if name.endswith(".jpg") or name.endswith(".jpeg"):
        return "image/jpeg"
    if name.endswith(".webp"):
        return "image/webp"
    return declared or "application/octet-stream"


def is_supported(mime: str) -> bool:
    return mime in (PDF, XLSX) or mime in IMAGE_TYPES


def count_pages(data: bytes, mime: str) -> int:
    if mime == PDF:
        with fitz.open(stream=data, filetype="pdf") as doc:
            return doc.page_count
    if mime == XLSX:
        return len(load_workbook(io.BytesIO(data), read_only=True).sheetnames)
    return 1


def _b64(data: bytes) -> str:
    return base64.standard_b64encode(data).decode("ascii")


def _pdf_block(data: bytes, title: str) -> dict:
    return {
        "type": "document",
        "source": {"type": "base64", "media_type": PDF, "data": _b64(data)},
        "title": title,
    }


def _image_block(data: bytes, media_type: str) -> dict:
    return {"type": "image", "source": {"type": "base64", "media_type": media_type, "data": _b64(data)}}


def _raster_page(doc: "fitz.Document", index: int) -> bytes:
    page = doc[index]
    long_side = max(page.rect.width, page.rect.height) or 1
    zoom = RASTER_LONG_SIDE / long_side
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    return pix.tobytes("jpeg", jpg_quality=85)


def _subset(doc: "fitz.Document", start: int, end: int) -> bytes:
    out = fitz.open()
    out.insert_pdf(doc, from_page=start, to_page=end)
    data = out.tobytes(garbage=3, deflate=True)
    out.close()
    return data


def content_parts(data: bytes, mime: str, filename: str, tipo: str) -> list[dict]:
    """Divide un file in parti che stanno in una richiesta a Claude.

    Ogni parte: {"pagine": (prima, ultima), "blocks": [blocchi di contenuto]}.
    Le pagine sono numerate da 1.
    """
    if mime in IMAGE_TYPES:
        return [{"pagine": (1, 1), "blocks": [_image_block(data, mime)]}]

    if mime == XLSX:
        text = xlsx_to_text(data)
        return [{"pagine": (1, 1), "blocks": [{"type": "text", "text": f"Contenuto del file Excel «{filename}»:\n\n{text}"}]}]

    if mime != PDF:
        raise ValueError(f"Formato non supportato: {mime}")

    per_part = PAGES_PER_PART.get(tipo, 80)
    parts: list[dict] = []
    with fitz.open(stream=data, filetype="pdf") as doc:
        n = doc.page_count
        start = 0
        while start < n:
            end = min(start + per_part, n) - 1
            chunk = _subset(doc, start, end)
            # Se la parte è troppo pesante, la dimezziamo finché ci sta.
            while len(chunk) > MAX_PART_BYTES and end > start:
                end = start + (end - start) // 2
                chunk = _subset(doc, start, end)
            if len(chunk) > MAX_PART_BYTES:
                # Una sola pagina troppo pesante (tipicamente una tavola scansionata): la rasterizziamo.
                blocks = [
                    {"type": "text", "text": f"Pagina {start + 1} di «{filename}» (convertita in immagine):"},
                    _image_block(_raster_page(doc, start), "image/jpeg"),
                ]
            else:
                title = f"{filename} — pagine {start + 1}-{end + 1}" if n > 1 else filename
                blocks = [_pdf_block(chunk, title)]
            parts.append({"pagine": (start + 1, end + 1), "blocks": blocks})
            start = end + 1
    return parts


def xlsx_to_text(data: bytes, max_rows: int = 20000) -> str:
    """Converte un foglio Excel in testo tabellare (separatore |), foglio per foglio."""
    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    out: list[str] = []
    rows_left = max_rows
    for ws in wb.worksheets:
        out.append(f"### Foglio: {ws.title}")
        for row in ws.iter_rows(values_only=True):
            if rows_left <= 0:
                out.append("[… righe successive omesse: il file supera il limite di righe]")
                break
            cells = ["" if v is None else str(v).strip() for v in row]
            if not any(cells):
                continue
            while cells and not cells[-1]:
                cells.pop()
            out.append(" | ".join(cells))
            rows_left -= 1
    return "\n".join(out)


def page_texts(data: bytes, mime: str) -> list[tuple[int, str]]:
    """Testo per pagina, per l'indice di ricerca. Le pagine senza testo (scansioni) restano vuote."""
    if mime == PDF:
        with fitz.open(stream=data, filetype="pdf") as doc:
            return [(i + 1, doc[i].get_text("text")) for i in range(doc.page_count)]
    if mime == XLSX:
        return [(1, xlsx_to_text(data))]
    return []


def chunk_pages(pages: list[tuple[int, str]], size: int = 1500, overlap: int = 200) -> list[tuple[int, str]]:
    """Divide il testo di ogni pagina in frammenti sovrapposti."""
    chunks: list[tuple[int, str]] = []
    for page, text in pages:
        text = " ".join(text.split())
        if len(text) < 40:
            continue
        pos = 0
        while pos < len(text):
            piece = text[pos : pos + size]
            chunks.append((page, piece))
            if pos + size >= len(text):
                break
            pos += size - overlap
    return chunks
