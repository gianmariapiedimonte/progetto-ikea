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
    assert nuovo["data_consegna_lavori"] == "2026-09-16" and nuovo["consegna_modificata"]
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


def test_sposta_consegna_sposta_le_aree_relative():
    cal = Calendario.da_parametri({}, range(2025, 2029))
    contratto = {"data_consegna_lavori": "2026-08-24", "scadenze": [],
                 "aree_fondazioni": [{"area": "File 12–8", "data": "2026-10-08", "giorni_dalla_consegna": 45},
                                     {"area": "File 7–1", "data": "2026-11-22", "giorni_dalla_consegna": 0}]}
    nuovo, _ = jobs.sposta_consegna(contratto, date(2026, 9, 16), cal)
    assert [a["data"] for a in nuovo["aree_fondazioni"]] == ["2026-10-31", "2026-11-22"]


def test_sposta_ultimazione_e_poi_consegna():
    cal = Calendario.da_parametri({}, range(2025, 2029))
    contratto = {"data_consegna_lavori": "2026-08-24", "durata_giorni": 300, "tipo_giorni": "naturali_consecutivi",
                 "data_ultimazione": "2027-06-19",
                 "scadenze": [{"descrizione": "Termine finale", "data": "2027-06-19", "giorni_dalla_consegna": 0},
                              {"descrizione": "TI1", "data": "2027-01-01", "giorni_dalla_consegna": 0}]}
    nuovo, mappa = jobs.sposta_ultimazione(contratto, date(2027, 9, 6))
    assert nuovo["data_ultimazione"] == "2027-09-06" and nuovo["ultimazione_modificata"]
    assert [s["data"] for s in nuovo["scadenze"]] == ["2027-09-06", "2027-01-01"]
    assert mappa == {"2027-06-19": "2027-09-06"}
    # spostando poi la consegna, l'ultimazione cambiata a mano non si ricalcola dalla durata
    dopo, _ = jobs.sposta_consegna(nuovo, date(2026, 9, 16), cal)
    assert dopo["data_ultimazione"] == "2027-09-06"
