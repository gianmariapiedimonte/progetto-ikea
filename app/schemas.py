"""Schemi JSON delle risposte strutturate di Claude.

Regola: ogni oggetto ha tutti i campi obbligatori e additionalProperties false.
Per i dati assenti si usa "" (testo) oppure 0 (numeri).
"""


def S(desc: str = "") -> dict:
    return {"type": "string", "description": desc} if desc else {"type": "string"}


def N(desc: str = "") -> dict:
    return {"type": "number", "description": desc} if desc else {"type": "number"}


def I(desc: str = "") -> dict:  # noqa: E743
    return {"type": "integer", "description": desc} if desc else {"type": "integer"}


def E(values: list[str], desc: str = "") -> dict:
    d = {"type": "string", "enum": values}
    if desc:
        d["description"] = desc
    return d


def A(items: dict, desc: str = "") -> dict:
    d = {"type": "array", "items": items}
    if desc:
        d["description"] = desc
    return d


def O(**props) -> dict:  # noqa: E743
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


PAGINA = I("Numero di pagina del file originale; 0 se non applicabile")

CONTRATTO = O(
    oggetto=S("Oggetto dell'appalto"),
    committente=S(),
    appaltatore=S(),
    importo_contrattuale=N("Importo in euro; 0 se non indicato"),
    data_stipula=S("AAAA-MM-GG oppure stringa vuota"),
    data_consegna_lavori=S("AAAA-MM-GG oppure stringa vuota se non fissata"),
    durata_giorni=I("Durata contrattuale in giorni; 0 se non indicata"),
    tipo_giorni=E(["naturali_consecutivi", "lavorativi", "non_specificato"]),
    data_ultimazione=S("AAAA-MM-GG oppure stringa vuota"),
    scadenze=A(
        O(
            descrizione=S(),
            data=S("AAAA-MM-GG oppure stringa vuota"),
            giorni_dalla_consegna=I("0 se espressa come data o non indicata"),
            penale=S("Penale collegata, testo; stringa vuota se nessuna"),
            pagina=PAGINA,
        ),
        "Scadenze intermedie e finali, milestone contrattuali",
    ),
    penali=A(O(descrizione=S(), importo=S(), pagina=PAGINA)),
    vincoli_esecutivi=A(O(descrizione=S(), pagina=PAGINA), "Vincoli su fasi, orari, accessi, interferenze, sicurezza"),
    orario_lavoro=S(),
    sintesi=S("Sintesi di 3-6 frasi"),
    dati_mancanti=A(S(), "Informazioni utili alla pianificazione che il documento non riporta"),
)

CME = O(
    voci=A(
        O(
            codice=S("Codice articolo / tariffa"),
            descrizione=S("Descrizione sintetica ma completa della lavorazione"),
            categoria=S("Capitolo, categoria o WBS di appartenenza"),
            um=S("Unità di misura"),
            quantita=N(),
            prezzo_unitario=N("0 se non indicato"),
            importo=N("0 se non indicato"),
            pagina=PAGINA,
        )
    ),
    totale_lavori=N("0 se non indicato in questa parte"),
    oneri_sicurezza=N("0 se non indicato in questa parte"),
)

CAPITOLATO = O(
    materiali=A(O(lavorazione=S(), materiale=S(), specifiche=S("Caratteristiche, classi, norme"), pagina=PAGINA)),
    prescrizioni=A(O(lavorazione=S(), prescrizione=S(), pagina=PAGINA), "Modalità esecutive, tempi di maturazione, sequenze obbligate"),
    prove_collaudi=A(O(descrizione=S(), pagina=PAGINA)),
    sintesi=S(),
)

TAVOLA = O(
    tavole=A(
        O(
            numero=S("Numero o codice della tavola"),
            titolo=S(),
            tipo=E(["planimetria", "pianta", "sezione", "prospetto", "particolare", "strutturale", "impianti", "altro"]),
            scala=S(),
            pagina=PAGINA,
            descrizione=S("Cosa rappresenta la tavola"),
            elementi_costruttivi=A(S()),
            quantita_rilevate=A(O(elemento=S(), valore=N(), um=S()), "Solo misure leggibili con certezza dal disegno"),
            note_esecutive=A(S(), "Note, prescrizioni e dettagli che influenzano l'esecuzione o la sequenza"),
        )
    )
)

GENERICO = O(
    sintesi=S(),
    elementi_rilevanti=A(O(titolo=S(), contenuto=S(), pagina=PAGINA), "Dati utili alla pianificazione: rese, squadre, mezzi, vincoli"),
)

SCHEMI_DOCUMENTO = {
    "contratto": CONTRATTO,
    "cme": CME,
    "capitolato": CAPITOLATO,
    "tavola": TAVOLA,
    "rese": GENERICO,
    "altro": GENERICO,
}

PIANO = O(
    ipotesi=A(S(), "Ipotesi adottate dove i documenti non bastano"),
    avvisi=A(S(), "Rischi, incongruenze o dati mancanti che il tecnico deve verificare"),
    fasi=A(O(codice=S("Es. F01"), nome=S())),
    attivita=A(
        O(
            id=S("Codice univoco, es. A010"),
            fase=S("Codice della fase"),
            nome=S(),
            descrizione=S(),
            voci_cme=A(S(), "Codici delle voci di CME coperte"),
            quantita=N("0 se non applicabile"),
            um=S(),
            resa_giornaliera=N("Quantità prodotta al giorno dalla squadra indicata; 0 se non applicabile"),
            durata_giorni=I("Giorni lavorativi, almeno 1"),
            persone=I("Numero di persone della squadra"),
            composizione_squadra=S("Es. 1 caposquadra, 2 operai specializzati, 1 manovale"),
            mezzi=A(O(nome=S(), quantita=I())),
            materiali=A(O(nome=S(), quantita=N(), um=S(), specifica=S())),
            predecessori=A(O(id=S(), tipo=E(["FS", "SS", "FF"]), ritardo_giorni=I("Giorni lavorativi, anche negativo"))),
            note=S(),
        )
    ),
    milestones=A(
        O(
            nome=S(),
            data=S("Scadenza AAAA-MM-GG dal contratto, oppure stringa vuota"),
            attivita=A(S(), "Attività che devono essere concluse entro la scadenza"),
            descrizione=S(),
        )
    ),
)
