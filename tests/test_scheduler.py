from datetime import date

import pytest

from app import scheduler
from app.scheduler import Calendario, SchedulerError, calcola, pasqua


def test_pasqua():
    assert pasqua(2026) == date(2026, 4, 5)
    assert pasqua(2027) == date(2027, 3, 28)


def test_calendario_festivita_e_chiusure():
    cal = Calendario.da_parametri({"chiusura_agosto": True}, range(2026, 2027))
    assert not cal.lavorativo(date(2026, 4, 6))  # Pasquetta
    assert not cal.lavorativo(date(2026, 6, 2))  # Festa della Repubblica
    assert not cal.lavorativo(date(2026, 8, 10))  # chiusura estiva
    assert not cal.lavorativo(date(2026, 3, 7))  # sabato
    assert cal.lavorativo(date(2026, 3, 9))
    sab = Calendario.da_parametri({"lavora_sabato": True}, range(2026, 2027))
    assert sab.lavorativo(date(2026, 3, 7))


def att(id, durata, preds=(), persone=2, fase="F01"):
    return {"id": id, "nome": id, "fase": fase, "durata_giorni": durata, "persone": persone,
            "predecessori": [{"id": p[0], "tipo": p[1], "ritardo_giorni": p[2]} for p in preds]}


def piano(*attivita, milestones=()):
    return {"fasi": [{"codice": "F01", "nome": "Fase 1"}], "attivita": list(attivita), "milestones": list(milestones)}


def test_cpm_fs_ss_ff_e_percorso_critico():
    p = piano(
        att("A", 3),
        att("B", 2, [("A", "FS", 0)]),
        att("C", 5, [("A", "SS", 1)]),
        att("D", 2, [("B", "FS", 0), ("C", "FF", 0)]),
    )
    # lunedì 2 marzo 2026
    r = calcola(p, {}, date(2026, 3, 2))
    a = {x["id"]: x for x in r["attivita"]}
    assert a["A"]["inizio"] == "2026-03-02" and a["A"]["fine"] == "2026-03-04"
    assert a["B"]["inizio"] == "2026-03-05" and a["B"]["fine"] == "2026-03-06"
    assert a["C"]["inizio"] == "2026-03-03" and a["C"]["fine"] == "2026-03-09"  # salta il weekend
    # D: dopo B (fine 6/3), e deve finire non prima di C → inizia lunedì 9/3
    assert a["D"]["inizio"] == "2026-03-09" and a["D"]["fine"] == "2026-03-10"
    assert a["A"]["critica"] and a["B"]["critica"] and a["D"]["critica"]
    assert not a["C"]["critica"] and a["C"]["margine_giorni"] == 1
    assert r["calcolo"]["fine"] == "2026-03-10"
    assert r["calcolo"]["giorni_lavorativi"] == 7


def test_margine_attivita_non_critica():
    p = piano(att("A", 5), att("B", 1, [("A", "SS", 0)]), att("C", 1, [("A", "FS", 0)]))
    r = calcola(p, {}, date(2026, 3, 2))
    a = {x["id"]: x for x in r["attivita"]}
    assert a["B"]["margine_giorni"] == 5  # può finire entro la fine progetto
    assert not a["B"]["critica"]


def test_ciclo_e_duplicati():
    with pytest.raises(SchedulerError, match="circolari"):
        calcola(piano(att("A", 1, [("B", "FS", 0)]), att("B", 1, [("A", "FS", 0)])), {}, date(2026, 3, 2))
    with pytest.raises(SchedulerError, match="duplicati"):
        calcola(piano(att("A", 1), att("A", 2)), {}, date(2026, 3, 2))


def test_predecessore_inesistente_diventa_avviso():
    r = calcola(piano(att("A", 1, [("Z", "FS", 0)])), {}, date(2026, 3, 2))
    assert any("Z" in x for x in r["calcolo"]["avvisi"])


def test_milestone_e_scadenza_finale():
    p = piano(att("A", 10), att("B", 5, [("A", "FS", 0)]),
              milestones=[{"nome": "SAL 1", "data": "2026-03-10", "attivita": ["A"], "descrizione": ""}])
    r = calcola(p, {}, date(2026, 3, 2), date(2026, 3, 31))
    m = r["milestones"][0]
    assert m["fine_prevista"] == "2026-03-13"
    assert m["stato"] == "in_ritardo" and m["margine_giorni"] == -3
    assert r["calcolo"]["scadenza_finale"]["stato"] == "ok"


def test_durata_da_quantita_e_resa():
    assert scheduler.durata({"quantita": 105, "resa_giornaliera": 20}) == 6
    assert scheduler.durata({"durata_giorni": 0}) == 1


def test_risorse_settimanali_escludono_giorni_non_lavorativi():
    r = calcola(piano(att("A", 6, persone=4), att("B", 2, [("A", "SS", 0)], persone=3)), {}, date(2026, 3, 2))
    ris = r["calcolo"]["risorse"]
    assert ris[0]["settimana"] == "2026-03-02" and ris[0]["picco"] == 7
    assert ris[1]["picco"] == 4


def test_inizio_minimo_e_fine_entro_dalle_milestone():
    a = att("A", 3)
    b = att("B", 2, [("A", "FS", 0)])
    b["inizio_minimo"] = "2026-03-16"  # lunedì: B non parte prima, anche se A finisce prima
    m = {"nome": "Fine B", "data": "2026-03-20", "attivita": ["B"]}
    r = calcola(piano(a, b, milestones=[m]), {}, date(2026, 3, 2))
    per = {x["id"]: x for x in r["attivita"]}
    assert per["B"]["inizio"] == "2026-03-16"
    assert per["B"]["fine"] == "2026-03-17"
    # la fine più tarda che rispetta la milestone, e quale milestone la vincola
    assert per["B"]["fine_entro"] == "2026-03-20"
    assert per["B"]["fine_entro_per"] == "Fine B"
    assert per["A"]["fine_entro"] == "2026-03-18"


def test_lavorazioni_a_cadenza_chi_segue_non_finisce_prima():
    # Magrone 50 plinti in 10 giorni, armatura degli stessi 50 plinti in 6: l'armatura parte un giorno
    # dopo ma non può finire prima del magrone (si armano i plinti dove c'è già il magrone)
    m = {**att("M", 10), "quantita": 50, "um": "n"}
    a = {**att("A", 6, [("M", "SS", 1)]), "quantita": 50, "um": "n"}
    altra = att("X", 2, [("M", "SS", 0)])  # senza quantità: resta un normale inizio-inizio
    r = calcola(piano(m, a, altra), {}, date(2026, 3, 2))
    x = {v["id"]: v for v in r["attivita"]}
    assert x["M"]["fine"] == "2026-03-13"
    assert x["A"]["fine"] == "2026-03-16"  # un giorno lavorativo dopo il magrone
    assert x["A"]["inizio"] == "2026-03-09"
    assert x["X"]["inizio"] == "2026-03-02" and x["X"]["fine"] == "2026-03-03"
