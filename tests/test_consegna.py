from datetime import date

from app import jobs
from app.scheduler import Calendario


def test_sposta_consegna_sposta_solo_le_scadenze_relative():
    cal = Calendario.da_parametri({}, range(2025, 2029))
    contratto = {
        "data_consegna_lavori": "2026-08-24", "durata_giorni": 0, "tipo_giorni": "naturali_consecutivi",
        "data_ultimazione": "2027-09-06",
        "scadenze": [
            {"descrizione": "Fondazioni", "data": "2026-11-22", "giorni_dalla_consegna": 90},
            {"descrizione": "TI1", "data": "", "giorni_dalla_consegna": 130},
            {"descrizione": "Termine finale", "data": "2027-09-06", "giorni_dalla_consegna": 0},
        ],
    }
    nuovo, mappa = jobs.sposta_consegna(contratto, date(2026, 9, 16), cal)
    assert nuovo["data_consegna_lavori"] == "2026-09-16"
    assert [s["data"] for s in nuovo["scadenze"]] == ["2026-12-15", "2027-01-24", "2027-09-06"]
    assert nuovo["data_ultimazione"] == "2027-09-06"
    assert mappa == {"2026-08-24": "2026-09-16", "2026-11-22": "2026-12-15"}
    piano = jobs.sposta_milestones({"milestones": [{"nome": "F", "data": "2026-11-22"}, {"nome": "U", "data": "2027-09-06"}]}, mappa)
    assert [m["data"] for m in piano["milestones"]] == ["2026-12-15", "2027-09-06"]


def test_sposta_consegna_con_durata():
    cal = Calendario.da_parametri({}, range(2025, 2029))
    contratto = {"data_consegna_lavori": "2026-08-24", "durata_giorni": 100, "tipo_giorni": "naturali_consecutivi",
                 "data_ultimazione": "2026-12-01", "scadenze": []}
    nuovo, mappa = jobs.sposta_consegna(contratto, date(2026, 9, 1), cal)
    assert nuovo["data_ultimazione"] == "2026-12-09"
    assert mappa["2026-12-01"] == "2026-12-09"
