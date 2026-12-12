"""Giro completo delle API con Claude simulato e Postgres reale."""

import io

import pytest
from fastapi.testclient import TestClient
from openpyxl import Workbook

from app import ai, db, jobs, main
from tests.test_docs_exporters import make_pdf

CONTRATTO = {
    "oggetto": "Nuova scuola", "committente": "Comune", "appaltatore": "Impresa", "importo_contrattuale": 1000000,
    "data_stipula": "", "data_consegna_lavori": "2026-03-02", "durata_giorni": 120, "tipo_giorni": "naturali_consecutivi",
    "data_ultimazione": "", "scadenze": [{"descrizione": "Fine strutture", "data": "2026-04-30", "giorni_dalla_consegna": 0, "penale": "", "pagina": 3}],
    "penali": [{"descrizione": "1‰ al giorno", "importo": "", "pagina": 4}], "vincoli_esecutivi": [], "orario_lavoro": "8-17",
    "sintesi": "Contratto per la nuova scuola. Penale per ritardo dell'uno per mille.", "dati_mancanti": [],
}
CME = {"voci": [{"codice": "E.01", "descrizione": "Scavo", "categoria": "Scavi", "um": "m³", "quantita": 300, "prezzo_unitario": 10, "importo": 3000, "pagina": 1}],
       "totale_lavori": 3000, "oneri_sicurezza": 0}
PIANO = {
    "ipotesi": ["Resa scavo 100 m³/g"], "avvisi": [],
    "fasi": [{"codice": "F01", "nome": "Scavi"}, {"codice": "F02", "nome": "Strutture"}],
    "attivita": [
        {"id": "A010", "fase": "F01", "nome": "Scavo", "descrizione": "", "voci_cme": ["E.01"], "quantita": 300, "um": "m³",
         "resa_giornaliera": 100, "durata_giorni": 3, "persone": 3, "composizione_squadra": "", "mezzi": [{"nome": "Escavatore", "quantita": 1}],
         "materiali": [], "predecessori": [], "note": ""},
        {"id": "A020", "fase": "F02", "nome": "Fondazioni", "descrizione": "", "voci_cme": [], "quantita": 0, "um": "",
         "resa_giornaliera": 0, "durata_giorni": 10, "persone": 5, "composizione_squadra": "", "mezzi": [], "materiali": [],
         "predecessori": [{"id": "A010", "tipo": "FS", "ritardo_giorni": 0}], "note": ""},
    ],
    "milestones": [{"nome": "Fine strutture", "data": "2026-04-30", "attivita": ["A020"], "descrizione": ""}],
}


@pytest.fixture(scope="module")
def client():
    db.init_pool()
    db.run("TRUNCATE commesse RESTART IDENTITY CASCADE")
    db.close_pool()
    calls = []

    def finto_structured(system, content, schema, effort="high", max_tokens=64000, operazione=""):
        calls.append(schema)
        testo = " ".join(b.get("text", "") for b in content if b["type"] == "text")
        if schema is ai.schemas.PIANO:
            return PIANO
        if "CONTRATTO" in testo:
            return CONTRATTO
        if "COMPUTO" in testo:
            return CME
        raise ai.AIError("Documento illeggibile (simulato).")

    mp = pytest.MonkeyPatch()
    mp.setattr(ai, "structured", finto_structured)
    mp.setattr(ai, "rispondi", lambda domanda, estratti: f"Risposta simulata [{estratti[0]['filename']}, p. {estratti[0]['pagina']}]")
    mp.setattr(jobs, "submit", lambda fn, *args: fn(*args))  # sincrono nei test
    with TestClient(main.app) as c:
        c.calls = calls
        yield c
    mp.undo()


def test_accesso_richiesto(client):
    assert client.get("/api/commesse").status_code == 401
    assert client.post("/api/login", json={"password": "sbagliata"}).status_code == 401
    assert client.get("/api/me").json()["autenticato"] is False
    r = client.post("/api/login", json={"password": "prova-test"})
    assert r.status_code == 200
    assert client.get("/api/me").json()["autenticato"] is True


def test_flusso_completo(client):
    c = client.post("/api/commesse", json={"nome": "Scuola via Roma", "committente": "Comune"}).json()
    cid = c["id"]

    # Formato non supportato
    r = client.post(f"/api/commesse/{cid}/documenti", data={"tipo": "tavola"}, files={"file": ("pianta.dwg", b"xx", "application/octet-stream")})
    assert r.status_code == 400 and "DWG" in r.json()["detail"]

    pdf = make_pdf(3, "Penale per ritardo: uno per mille del contratto. Pagina {n}")
    r = client.post(f"/api/commesse/{cid}/documenti", data={"tipo": "contratto"}, files={"file": ("Contratto.pdf", pdf, "application/pdf")})
    assert r.status_code == 200, r.text
    doc = r.json()
    assert doc["pagine"] == 3

    wb = Workbook()
    wb.active.append(["E.01", "Scavo", "m³", 300])
    buf = io.BytesIO()
    wb.save(buf)
    r = client.post(f"/api/commesse/{cid}/documenti", data={"tipo": "cme"}, files={"file": ("CME.xlsx", buf.getvalue(), "application/octet-stream")})
    assert r.status_code == 200

    # Un documento che l'IA non riesce a leggere finisce in errore con il messaggio
    r = client.post(f"/api/commesse/{cid}/documenti", data={"tipo": "capitolato"}, files={"file": ("Cap.pdf", make_pdf(1), "application/pdf")})
    docs_ = {d["filename"]: d for d in client.get(f"/api/commesse/{cid}/documenti").json()}
    assert docs_["Contratto.pdf"]["stato"] == "analizzato"
    assert docs_["CME.xlsx"]["stato"] == "analizzato"
    assert docs_["Cap.pdf"]["stato"] == "errore" and "simulato" in docs_["Cap.pdf"]["errore"]

    estratto = client.get(f"/api/documenti/{doc['id']}").json()["estratto"]
    assert estratto["data_consegna_lavori"] == "2026-03-02"
    assert client.get(f"/api/documenti/{doc['id']}/file").content == pdf

    # Programma lavori
    r = client.post(f"/api/commesse/{cid}/programmi", json={"chiusura_agosto": True, "note": "due squadre"})
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    prog = client.get(f"/api/programmi/{pid}").json()
    assert prog["stato"] == "pronto", prog["errore"]
    calc = prog["piano"]["calcolo"]
    assert calc["inizio"] == "2026-03-02"
    assert calc["scadenza_finale"]["scadenza"] == "2026-06-29"  # 120 giorni naturali dalla consegna
    att = {a["id"]: a for a in prog["piano"]["attivita"]}
    assert att["A020"]["inizio"] == "2026-03-05"

    # Modifica: la durata dello scavo passa a 5 giorni → le fondazioni slittano
    body = {**PIANO["attivita"][0], "durata_giorni": 5}
    r = client.put(f"/api/programmi/{pid}/attivita/A010", json=body)
    assert r.status_code == 200, r.text
    att = {a["id"]: a for a in r.json()["piano"]["attivita"]}
    assert att["A020"]["inizio"] == "2026-03-09"

    # Legame circolare rifiutato
    bad = {**PIANO["attivita"][0], "predecessori": [{"id": "A020", "tipo": "FS", "ritardo_giorni": 0}]}
    r = client.put(f"/api/programmi/{pid}/attivita/A010", json=bad)
    assert r.status_code == 400 and "circolari" in r.json()["detail"]

    # Rinomina: legami e milestone seguono il nuovo codice
    r = client.put(f"/api/programmi/{pid}/attivita/A020", json={**PIANO["attivita"][1], "id": "A025"})
    piano = r.json()["piano"]
    assert piano["milestones"][0]["attivita"] == ["A025"]

    # Calendario: lavorando il sabato si finisce prima
    fine_prima = piano["calcolo"]["fine"]
    r = client.put(f"/api/programmi/{pid}/parametri", json={"lavora_sabato": True})
    assert r.json()["piano"]["calcolo"]["fine"] < fine_prima

    # Aggiunta ed eliminazione attività
    nuova = {**PIANO["attivita"][1], "id": "A030", "nome": "Getto", "predecessori": [{"id": "A025", "tipo": "FS", "ritardo_giorni": 2}]}
    assert client.post(f"/api/programmi/{pid}/attivita", json=nuova).status_code == 200
    r = client.delete(f"/api/programmi/{pid}/attivita/A025")
    piano = r.json()["piano"]
    assert {a["id"] for a in piano["attivita"]} == {"A010", "A030"}
    assert all(p["id"] != "A025" for a in piano["attivita"] for p in a["predecessori"])

    # Export
    r = client.get(f"/api/programmi/{pid}/export.xlsx")
    assert r.status_code == 200 and r.content[:2] == b"PK"
    r = client.get(f"/api/programmi/{pid}/export.xml")
    assert r.status_code == 200 and b"<Project" in r.content

    # Domande sui documenti (ricerca full-text, risposta simulata)
    r = client.post(f"/api/commesse/{cid}/domande", json={"domanda": "Qual è la penale per ritardo?"})
    assert r.status_code == 200, r.text
    assert r.json()["fonti"] and "Contratto.pdf" in r.json()["risposta"]

    # Elenco commesse con riepilogo
    lista = client.get("/api/commesse").json()
    assert lista[0]["n_documenti"] == 3 and lista[0]["fine_prevista"]

    assert client.delete(f"/api/commesse/{cid}").status_code == 200
    assert client.get(f"/api/commesse/{cid}").status_code == 404


def test_spesa_e_limite(client):
    from app import spesa

    db.run("DELETE FROM spesa_ai")
    s = client.get("/api/spesa").json()
    assert s["speso_eur"] == 0 and s["limite_eur"] == spesa.LIMITE_EUR and s["superato"] is False

    # 1 milione di token in input e 100 mila in output ai prezzi stimati
    spesa.registra("openai", "gpt-5.5", "prova", input_tok=1_000_000, output_tok=100_000)
    atteso = (spesa.PREZZI_USD["openai"]["input"] + 0.1 * spesa.PREZZI_USD["openai"]["output"]) * spesa.CAMBIO_USD_EUR
    assert abs(client.get("/api/spesa").json()["speso_eur"] - round(atteso, 2)) < 0.01

    # Oltre il limite le chiamate all'AI si fermano con un messaggio chiaro
    db.run("INSERT INTO spesa_ai (fornitore, operazione, costo_eur) VALUES ('openai', 'prova', %s)", (spesa.LIMITE_EUR,))
    assert client.get("/api/spesa").json()["superato"] is True
    with pytest.raises(ai.AIError, match="Limite di spesa"):
        ai._call("sistema", [{"type": "text", "text": "ciao"}], "low", 100)
    db.run("DELETE FROM spesa_ai")


def test_spesa_railway(client, monkeypatch):
    from app import railway_spesa

    railway_spesa._cache["dati"] = None
    monkeypatch.delenv("RAILWAY_API_TOKEN", raising=False)
    assert client.get("/api/spesa").json()["railway"]["disponibile"] is False

    railway_spesa._cache["dati"] = None
    monkeypatch.setenv("RAILWAY_API_TOKEN", "token-finto")
    monkeypatch.setenv("RAILWAY_PROJECT_ID", "progetto-finto")
    risposta = {"data": {"project": {"workspace": {"plan": "TRIAL", "customer": {
        "currentUsage": 0.1, "creditBalance": 5, "isTrialing": True, "trialDaysRemaining": 28,
        "billingPeriod": {"start": "2026-12-10T10:28:31Z", "end": "2026-12-31T23:59:59Z"},
        "usageLimit": None}}}}}
    monkeypatch.setattr(railway_spesa, "_chiedi", lambda token, pid: risposta)
    r = client.get("/api/spesa").json()["railway"]
    assert r == {"disponibile": True, "piano": "trial", "in_prova": True, "giorni_prova": 28, "usato_usd": 0.1,
                 "credito_residuo_usd": 4.9, "fine_periodo": "2026-12-31", "limite_usd": None}
    railway_spesa._cache["dati"] = None
