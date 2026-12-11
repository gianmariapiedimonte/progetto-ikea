"""Chiamate a Claude: lettura dei documenti, generazione del programma lavori, domande."""

import json
import logging

import anthropic

from . import schemas
from .config import CLAUDE_MODEL

log = logging.getLogger("ai")

FALLBACK_BETA = "server-side-fallback-2026-07-01"


class AIError(Exception):
    """Errore da mostrare all'utente così com'è."""


_client: anthropic.Anthropic | None = None


def client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic(timeout=1800, max_retries=3)
    return _client


def _stream(**kwargs):
    with client().beta.messages.stream(**kwargs) as stream:
        return stream.get_final_message()


def _final_message(**kwargs):
    """Chiama Claude in streaming; se un rifiuto di sicurezza blocca la richiesta, il server
    la rilancia su un modello di riserva (fallbacks="default")."""
    try:
        return _stream(betas=[FALLBACK_BETA], fallbacks="default", **kwargs)
    except anthropic.BadRequestError as e:
        # Account o piattaforma senza fallback lato server: riproviamo senza.
        if "fallback" in str(e).lower():
            log.warning("Fallback non disponibile, riprovo senza: %s", e)
            return _stream(**kwargs)
        raise


def _check(msg) -> None:
    if msg.stop_reason == "refusal":
        raise AIError("Claude ha rifiutato la richiesta per motivi di sicurezza. Controlla il contenuto del documento.")
    if msg.stop_reason == "max_tokens":
        raise AIError("La risposta ha superato la lunghezza massima. Prova a dividere il documento in file più piccoli.")


def _text(msg) -> str:
    return "".join(b.text for b in msg.content if b.type == "text")


def structured(system: str, content: list[dict], schema: dict, effort: str = "high", max_tokens: int = 64000) -> dict:
    try:
        msg = _final_message(
            model=CLAUDE_MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=[{"role": "user", "content": content}],
            output_config={"effort": effort, "format": {"type": "json_schema", "schema": schema}},
        )
    except anthropic.AuthenticationError as e:
        raise AIError("Chiave ANTHROPIC_API_KEY non valida o mancante.") from e
    except anthropic.RateLimitError as e:
        raise AIError("Limite di richieste raggiunto sull'account Anthropic. Riprova tra qualche minuto.") from e
    except anthropic.APIStatusError as e:
        raise AIError(f"Errore dall'API di Claude ({e.status_code}): {e.message}") from e
    except anthropic.APIConnectionError as e:
        raise AIError("Impossibile raggiungere l'API di Claude. Riprova più tardi.") from e
    _check(msg)
    try:
        return json.loads(_text(msg))
    except json.JSONDecodeError as e:
        raise AIError("Risposta di Claude non leggibile. Riprova l'analisi.") from e


# ---------------------------------------------------------------------------
# Lettura documenti

SYSTEM_LETTURA = """Sei un tecnico esperto di appalti e cantieri edili in Italia (direzione tecnica, \
pianificazione, computi metrici). Leggi i documenti di una commessa ed estrai dati strutturati \
che serviranno a costruire il cronoprogramma dei lavori.

Regole:
- Riporta solo ciò che il documento dice o mostra. Non inventare dati: se un dato manca, usa \
stringa vuota o 0, e se serve alla pianificazione segnalalo dove lo schema lo prevede.
- Date nel formato AAAA-MM-GG. Importi e quantità come numeri (punto decimale).
- I numeri di pagina sono quelli del file originale.
- Scrivi in italiano."""

ISTRUZIONI_TIPO = {
    "contratto": "Documento: CONTRATTO d'appalto. Estrai dati generali, termini (consegna, durata e tipo di giorni, ultimazione), "
    "scadenze intermedie, penali e vincoli esecutivi (orari, fasi obbligate, accessi, interferenze).",
    "cme": "Documento: COMPUTO METRICO ESTIMATIVO. Estrai TUTTE le voci presenti in questa parte, una per riga di articolo, "
    "con codice, descrizione, categoria/capitolo, unità di misura, quantità totale della voce, prezzo e importo. "
    "Non riportare le righe di misura parziali né i subtotali come voci.",
    "capitolato": "Documento: CAPITOLATO speciale d'appalto. Estrai materiali con le loro specifiche, prescrizioni "
    "esecutive (sequenze, tempi di maturazione, condizioni) e prove o collaudi richiesti.",
    "tavola": "Documento: TAVOLE di progetto (planimetrie, piante, sezioni, particolari). Per ogni tavola descrivi cosa "
    "rappresenta, gli elementi costruttivi e le note utili all'esecuzione. Riporta quantità solo se leggibili con certezza.",
    "rese": "Documento: TABELLA RESE o dati aziendali su squadre e mezzi. Riporta rese per lavorazione, composizione "
    "delle squadre e mezzi disponibili.",
    "altro": "Documento di commessa. Riporta i dati utili alla pianificazione dei lavori.",
}


def leggi_parte(tipo: str, filename: str, part: dict, totale_parti: int, indice: int) -> dict:
    prima, ultima = part["pagine"]
    contesto = f"File «{filename}»"
    if totale_parti > 1:
        contesto += f", parte {indice + 1} di {totale_parti}: contiene le pagine da {prima} a {ultima} del file originale"
    content = list(part["blocks"]) + [{"type": "text", "text": f"{ISTRUZIONI_TIPO[tipo]}\n\n{contesto}."}]
    return structured(SYSTEM_LETTURA, content, schemas.SCHEMI_DOCUMENTO[tipo], effort="medium")


def unisci(tipo: str, risultati: list[dict]) -> dict:
    """Unisce i risultati delle parti di uno stesso documento: le liste si concatenano,
    per i campi singoli vale il primo valore non vuoto."""
    if len(risultati) == 1:
        return risultati[0]
    out: dict = {}
    for r in risultati:
        for k, v in r.items():
            if isinstance(v, list):
                out.setdefault(k, []).extend(v)
            elif k not in out or out[k] in ("", 0, "non_specificato"):
                out[k] = v
            elif k == "sintesi" and v:
                out[k] = f"{out[k]}\n{v}"
    return out


# ---------------------------------------------------------------------------
# Programma lavori

SYSTEM_PIANO = """Sei un direttore tecnico di cantiere italiano con grande esperienza nella pianificazione \
dei lavori edili. Costruisci il cronoprogramma esecutivo di una commessa a partire dai dati estratti \
da contratto, computo metrico estimativo (CME), capitolato, tavole ed eventuali tabelle rese aziendali.

Come lavorare:
- Organizza il lavoro in fasi (cantierizzazione, scavi, fondazioni, strutture, ecc. secondo la commessa) \
e in attività di dettaglio eseguibili da una squadra. Ogni voce di CME deve essere coperta da almeno \
un'attività (elenca i codici in voci_cme); più voci affini possono stare nella stessa attività.
- Includi le attività senza voce di CME che servono davvero: allestimento e smobilizzo cantiere, \
tempi di maturazione e disarmo, prove e collaudi richiesti dal capitolato, pulizie finali.
- Per ogni attività indica quantità, resa giornaliera della squadra, squadra (numero e composizione), \
mezzi d'opera e materiali con quantità e specifica dal capitolato.
- durata_giorni = quantità / resa giornaliera, arrotondata per eccesso, in giorni lavorativi. \
Usa le rese aziendali se fornite; altrimenti rese realistiche di mercato, e dichiaralo nelle ipotesi.
- Collega le attività con predecessori realistici (FS di norma; SS con ritardo per lavorazioni che \
si sovrappongono). Non creare cicli. Ogni attività tranne la prima deve avere almeno un predecessore.
- Rispetta i vincoli e le scadenze del contratto: crea una milestone per ogni scadenza contrattuale con \
le attività che devono concludersi entro quella data. Se il tempo non basta, aumenta squadre o \
sovrapposizioni e segnalalo negli avvisi.
- Non inventare dati di progetto: dove mancano, adotta un'ipotesi prudente e scrivila nelle ipotesi.
- Scrivi in italiano. Le date sono calcolate dal software: tu fornisci durate e legami."""


def genera_piano(contesto: str, parametri: dict) -> dict:
    richiesta = [
        "Dati estratti dai documenti della commessa (JSON):",
        contesto,
        "",
        "Parametri di pianificazione:",
        json.dumps(parametri, ensure_ascii=False, indent=1),
        "",
        "Costruisci il cronoprogramma completo.",
    ]
    return structured(SYSTEM_PIANO, [{"type": "text", "text": "\n".join(richiesta)}], schemas.PIANO, effort="high", max_tokens=128000)


# ---------------------------------------------------------------------------
# Domande sui documenti

SYSTEM_DOMANDE = """Sei l'assistente tecnico di una commessa edile. Rispondi alle domande usando solo \
gli estratti dei documenti forniti. Cita sempre documento e pagina tra parentesi quadre, così: \
[Contratto.pdf, p. 12]. Se gli estratti non bastano a rispondere, dillo chiaramente. Rispondi in \
italiano, in modo breve e concreto."""


def rispondi(domanda: str, estratti: list[dict]) -> str:
    righe = [f"[{e['filename']}, p. {e['pagina']}]\n{e['testo']}" for e in estratti]
    testo = "Estratti dei documenti:\n\n" + "\n\n---\n\n".join(righe) + f"\n\nDomanda: {domanda}"
    try:
        msg = _final_message(
            model=CLAUDE_MODEL,
            max_tokens=16000,
            system=SYSTEM_DOMANDE,
            messages=[{"role": "user", "content": testo}],
            output_config={"effort": "low"},
        )
    except anthropic.APIError as e:
        raise AIError(f"Errore dall'API di Claude: {e}") from e
    _check(msg)
    return _text(msg)
