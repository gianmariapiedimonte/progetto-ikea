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
    rif_importo=S("Dove si trova l'importo, es. «Art. 3 · pag. 4»; stringa vuota se non indicato"),
    rif_durata=S("Dove si trova la durata, es. «Art. 14 · pag. 11»; stringa vuota se non indicato"),
    oneri_sicurezza=N("Oneri della sicurezza in euro; 0 se non indicati"),
    ribasso_percentuale=N("Ribasso d'asta in percentuale, es. 12.35; 0 se non indicato"),
    anticipazione_percentuale=N("Anticipazione del prezzo in percentuale; 0 se non indicata"),
    importo_sal=N("Importo al raggiungimento del quale si emette un SAL, in euro; 0 se non indicato"),
    sal_descrizione=S("Altra cadenza dei SAL se non è un importo (es. «ogni 2 mesi»); stringa vuota altrimenti"),
    collaudo_entro=S("Termine per il collaudo, es. «6 mesi»; stringa vuota se non indicato"),
    penale_giornaliera_permille=N("Penale per ogni giorno di ritardo in per mille dell'importo, es. 1; 0 se non indicata"),
    penale_giornaliera_euro=N("Penale per ogni giorno di ritardo in euro, se indicata o calcolabile; 0 altrimenti"),
    penale_tetto_percentuale=N("Tetto massimo delle penali in percentuale dell'importo; 0 se non indicato"),
    rif_penale=S("Dove si trova la penale, es. «Art. 18 · pag. 14»; stringa vuota se non indicato"),
    penali_intermedie=S("Penale sulle scadenze intermedie, es. «Sì, 0,5‰»; stringa vuota se non prevista"),
    risoluzione=S("Condizioni di risoluzione del contratto per ritardo; stringa vuota se non indicate"),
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
    aree_fondazioni=A(
        O(
            area=S("Nome breve dell'area, delle file o del settore, es. «File 12–8»"),
            descrizione=S("Cosa va completato o consegnato in quell'area"),
            data=S("AAAA-MM-GG oppure stringa vuota"),
            giorni_dalla_consegna=I("0 se espressa come data o non indicata"),
            pagina=PAGINA,
        ),
        "Aree, file o settori delle fondazioni con un proprio termine di completamento o di consegna "
        "(vincoli di consegna per aree); lista vuota se il contratto non li prevede",
    ),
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


SCHEDA = O(
    passi=A(
        O(
            titolo=S("Titolo breve del passo"),
            operaio=S("Cosa fare, in parole semplici, per chi esegue in cantiere"),
            tecnico=S("Per l'assistente tecnico: tolleranze, misure e verifiche del passo"),
        ),
        "Da 4 a 7 passi nell'ordine di esecuzione",
    ),
    controlli=A(S(), "Controlli da fare durante e a fine lavorazione"),
    dpi=A(S(), "Dispositivi di protezione individuale necessari"),
    errori=A(S(), "Errori frequenti da evitare o punti critici da presidiare"),
    squadra=A(O(ruolo=S(), numero=I()), "Composizione della squadra per ruolo"),
    rischio=S("Per il PM: il rischio principale per tempi o costi, in una frase"),
    riferimenti=S("Documenti di riferimento: tavole, articoli di capitolato, voci di CME"),
)
