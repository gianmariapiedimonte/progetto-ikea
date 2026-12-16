"""Chiamate all'AI (OpenAI oppure Claude): lettura dei documenti, programma lavori, domande.

Il fornitore si sceglie con le variabili d'ambiente (vedi config.AI_PROVIDER).
I blocchi di contenuto arrivano nel formato di docs.py (text / document / image)
e vengono convertiti per il fornitore in uso.
"""

import json
import logging

from . import schemas, spesa
from .config import AI_PROVIDER, CLAUDE_MODEL, OPENAI_API_KEY, OPENAI_MODEL

log = logging.getLogger("ai")

FALLBACK_BETA = "server-side-fallback-2026-07-01"


class AIError(Exception):
    """Errore da mostrare all'utente così com'è."""


# ---------------------------------------------------------------------------
# OpenAI

_openai = None


def _openai_client():
    global _openai
    if _openai is None:
        import openai

        _openai = openai.OpenAI(api_key=OPENAI_API_KEY, timeout=1800, max_retries=3)
    return _openai


def _openai_content(content: list[dict]) -> list[dict]:
    out: list[dict] = []
    for b in content:
        if b["type"] == "text":
            out.append({"type": "input_text", "text": b["text"]})
        elif b["type"] == "document":
            src = b["source"]
            nome = b.get("title") or "documento"
            if not nome.lower().endswith(".pdf"):
                nome += ".pdf"
            out.append({"type": "input_file", "filename": nome, "file_data": f"data:{src['media_type']};base64,{src['data']}"})
        elif b["type"] == "image":
            src = b["source"]
            out.append({"type": "input_image", "detail": "high", "image_url": f"data:{src['media_type']};base64,{src['data']}"})
        else:
            raise ValueError(f"Blocco non supportato: {b['type']}")
    return out


def _openai_call(system: str, content: list[dict], effort: str, max_tokens: int, schema: dict | None, operazione: str) -> str:
    import openai

    kwargs: dict = {
        "model": OPENAI_MODEL,
        "instructions": system,
        "input": [{"role": "user", "content": _openai_content(content)}],
        "max_output_tokens": max_tokens,
        "reasoning": {"effort": effort},
        "store": False,
    }
    if schema is not None:
        kwargs["text"] = {"format": {"type": "json_schema", "name": "risposta", "schema": schema, "strict": True}}
    try:
        with _openai_client().responses.stream(**kwargs) as stream:
            resp = stream.get_final_response()
    except openai.AuthenticationError as e:
        log.warning("OpenAI: autenticazione fallita: %s", e)
        raise AIError("Chiave OPENAI_API_KEY non valida o revocata.") from e
    except openai.RateLimitError as e:
        log.warning("OpenAI: limite o credito: %s", e)
        if "quota" in str(e).lower():
            raise AIError("Credito OpenAI esaurito: aggiungi credito su platform.openai.com → Billing.") from e
        raise AIError("Limite di richieste raggiunto sull'account OpenAI. Riprova tra qualche minuto.") from e
    except openai.APIStatusError as e:
        log.warning("OpenAI: errore %s: %s", e.status_code, e)
        raise AIError(f"Errore dall'API di OpenAI ({e.status_code}): {e.message}") from e
    except openai.APIConnectionError as e:
        log.warning("OpenAI: connessione non riuscita: %s", e)
        raise AIError("Impossibile raggiungere l'API di OpenAI. Riprova più tardi.") from e

    u = resp.usage
    if u is not None:
        dettagli = getattr(u, "input_tokens_details", None)
        spesa.registra(
            "openai", OPENAI_MODEL, operazione,
            input_tok=u.input_tokens or 0,
            cache_tok=(getattr(dettagli, "cached_tokens", 0) or 0) if dettagli else 0,
            output_tok=u.output_tokens or 0,
        )
    for item in resp.output or []:
        for c in getattr(item, "content", None) or []:
            if getattr(c, "type", "") == "refusal":
                raise AIError("L'AI ha rifiutato la richiesta. Controlla il contenuto del documento.")
    if resp.status == "incomplete":
        motivo = resp.incomplete_details.reason if resp.incomplete_details else ""
        if motivo == "max_output_tokens":
            raise AIError("La risposta ha superato la lunghezza massima. Prova a dividere il documento in file più piccoli.")
        if motivo == "content_filter":
            raise AIError("L'AI ha bloccato la risposta per i filtri di contenuto.")
        raise AIError(f"Risposta incompleta dall'AI ({motivo or 'motivo sconosciuto'}). Riprova.")
    if resp.status == "failed":
        msg = resp.error.message if resp.error else "errore sconosciuto"
        log.warning("OpenAI: risposta fallita: %s", msg)
        raise AIError(f"L'AI non è riuscita a completare la richiesta: {msg}")
    return resp.output_text


# ---------------------------------------------------------------------------
# Claude (Anthropic)

_anthropic = None


def _anthropic_client():
    global _anthropic
    if _anthropic is None:
        import anthropic

        _anthropic = anthropic.Anthropic(timeout=1800, max_retries=3)
    return _anthropic


def _stream(**kwargs):
    with _anthropic_client().beta.messages.stream(**kwargs) as stream:
        return stream.get_final_message()


def _final_message(**kwargs):
    """Chiama Claude in streaming; se un rifiuto di sicurezza blocca la richiesta, il server
    la rilancia su un modello di riserva (fallbacks="default")."""
    import anthropic

    try:
        return _stream(betas=[FALLBACK_BETA], fallbacks="default", **kwargs)
    except anthropic.BadRequestError as e:
        # Account o piattaforma senza fallback lato server: riproviamo senza.
        if "fallback" in str(e).lower():
            log.warning("Fallback non disponibile, riprovo senza: %s", e)
            return _stream(**kwargs)
        raise


def _claude_call(system: str, content, effort: str, max_tokens: int, schema: dict | None, operazione: str) -> str:
    import anthropic

    output_config: dict = {"effort": effort}
    if schema is not None:
        output_config["format"] = {"type": "json_schema", "schema": schema}
    try:
        msg = _final_message(
            model=CLAUDE_MODEL,
            max_tokens=max_tokens,
            system=system,
            messages=[{"role": "user", "content": content}],
            output_config=output_config,
        )
    except anthropic.AuthenticationError as e:
        raise AIError("Chiave ANTHROPIC_API_KEY non valida o mancante.") from e
    except anthropic.RateLimitError as e:
        raise AIError("Limite di richieste raggiunto sull'account Anthropic. Riprova tra qualche minuto.") from e
    except anthropic.APIStatusError as e:
        log.warning("Claude: errore %s: %s", e.status_code, e)
        raise AIError(f"Errore dall'API di Claude ({e.status_code}): {e.message}") from e
    except anthropic.APIConnectionError as e:
        raise AIError("Impossibile raggiungere l'API di Claude. Riprova più tardi.") from e
    if msg.usage is not None:
        spesa.registra(
            "anthropic", CLAUDE_MODEL, operazione,
            input_tok=(msg.usage.input_tokens or 0) + (getattr(msg.usage, "cache_read_input_tokens", 0) or 0),
            cache_tok=getattr(msg.usage, "cache_read_input_tokens", 0) or 0,
            output_tok=msg.usage.output_tokens or 0,
        )
    if msg.stop_reason == "refusal":
        raise AIError("Claude ha rifiutato la richiesta per motivi di sicurezza. Controlla il contenuto del documento.")
    if msg.stop_reason == "max_tokens":
        raise AIError("La risposta ha superato la lunghezza massima. Prova a dividere il documento in file più piccoli.")
    return "".join(b.text for b in msg.content if b.type == "text")


# ---------------------------------------------------------------------------
# Interfaccia comune


def _call(system: str, content, effort: str, max_tokens: int, schema: dict | None = None, operazione: str = "") -> str:
    if spesa.limite_superato():
        stato = spesa.stato()
        raise AIError(
            f"Limite di spesa raggiunto: {stato['speso_eur']:.2f} € su {stato['limite_eur']:.0f} € questo mese. "
            "L'AI riparte il mese prossimo, oppure alza LIMITE_SPESA_EUR su Railway."
        )
    if AI_PROVIDER == "openai":
        return _openai_call(system, content, effort, max_tokens, schema, operazione)
    return _claude_call(system, content, effort, max_tokens, schema, operazione)


def structured(system: str, content: list[dict], schema: dict, effort: str = "high", max_tokens: int = 64000, operazione: str = "") -> dict:
    testo = _call(system, content, effort, max_tokens, schema, operazione)
    try:
        return json.loads(testo)
    except json.JSONDecodeError as e:
        raise AIError("Risposta dell'AI non leggibile. Riprova l'analisi.") from e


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
    "scadenze intermedie, penali, vincoli esecutivi (orari, fasi obbligate, accessi, interferenze) e le aree o file "
    "delle fondazioni che hanno un proprio termine di completamento o di consegna.",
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
    return structured(SYSTEM_LETTURA, content, schemas.SCHEMI_DOCUMENTO[tipo], effort="medium", operazione=f"lettura {tipo}")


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
    return structured(SYSTEM_PIANO, [{"type": "text", "text": "\n".join(richiesta)}], schemas.PIANO, effort="high", max_tokens=128000, operazione="programma lavori")


# ---------------------------------------------------------------------------
# Scheda di una lavorazione

SYSTEM_SCHEDA = """Sei un direttore tecnico di cantiere italiano. Scrivi la scheda operativa di una \
lavorazione del cronoprogramma: i passi di esecuzione, i controlli, i DPI, gli errori da evitare, \
la squadra e il rischio principale per il PM.

Regole:
- Usa i dati della lavorazione e gli estratti dei documenti forniti (capitolato, tavole, CME). \
Se una prescrizione viene da un documento, citalo nei riferimenti.
- Scrivi frasi brevi e concrete, in italiano. Il testo per l'operaio è semplice e pratico; \
quello per l'assistente tecnico indica tolleranze e verifiche.
- Non inventare valori di progetto: se mancano, dai indicazioni generali di buona tecnica."""


def scheda_lavorazione(attivita: dict, contesto: str) -> dict:
    testo = (
        "Lavorazione (JSON):\n" + json.dumps(attivita, ensure_ascii=False, indent=1)
        + "\n\nEstratti dei documenti della commessa (JSON):\n" + contesto
        + "\n\nScrivi la scheda operativa della lavorazione."
    )
    return structured(SYSTEM_SCHEDA, [{"type": "text", "text": testo}], schemas.SCHEDA, effort="low", max_tokens=16000, operazione="scheda lavorazione")


# ---------------------------------------------------------------------------
# Domande sui documenti

SYSTEM_DOMANDE = """Sei l'assistente tecnico di una commessa edile. Rispondi alle domande usando solo \
gli estratti dei documenti forniti. Cita sempre documento e pagina tra parentesi quadre, così: \
[Contratto.pdf, p. 12]. Se gli estratti non bastano a rispondere, dillo chiaramente. Rispondi in \
italiano, in modo breve e concreto."""


def rispondi(domanda: str, estratti: list[dict]) -> str:
    righe = [f"[{e['filename']}, p. {e['pagina']}]\n{e['testo']}" for e in estratti]
    testo = "Estratti dei documenti:\n\n" + "\n\n---\n\n".join(righe) + f"\n\nDomanda: {domanda}"
    return _call(SYSTEM_DOMANDE, [{"type": "text", "text": testo}], "low", 16000, operazione="domanda")
