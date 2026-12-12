"""Spesa per le API dell'AI: registro dei consumi, stima in euro e limite mensile.

La spesa è una STIMA calcolata dai token che ogni risposta dichiara, moltiplicati per i
prezzi qui sotto (modificabili con le variabili d'ambiente). Il conto ufficiale resta
quello del fornitore (platform.openai.com → Usage).
"""

import logging
import os
from datetime import date

from . import db

log = logging.getLogger("spesa")


def _f(nome: str, predefinito: float) -> float:
    try:
        return float(os.environ.get(nome, predefinito))
    except ValueError:
        return predefinito


# Limite di spesa per mese solare, in euro.
LIMITE_EUR = _f("LIMITE_SPESA_EUR", 100)
# Cambio prudente (arrotondato per eccesso) per convertire i prezzi in dollari.
CAMBIO_USD_EUR = _f("CAMBIO_USD_EUR", 0.95)

# Prezzi in dollari per milione di token. Valori prudenti: meglio sovrastimare che sforare.
PREZZI_USD = {
    "openai": {
        "input": _f("OPENAI_PREZZO_INPUT", 5.0),
        "cache": _f("OPENAI_PREZZO_INPUT_CACHE", 0.5),
        "output": _f("OPENAI_PREZZO_OUTPUT", 40.0),
        "embedding": _f("OPENAI_PREZZO_EMBEDDING", 0.02),
    },
    "anthropic": {
        "input": _f("CLAUDE_PREZZO_INPUT", 4.0),
        "cache": _f("CLAUDE_PREZZO_INPUT_CACHE", 0.2),
        "output": _f("CLAUDE_PREZZO_OUTPUT", 20.0),
        "embedding": 0.0,
    },
}


def costo_eur(fornitore: str, input_tok: int = 0, cache_tok: int = 0, output_tok: int = 0, embed_tok: int = 0) -> float:
    p = PREZZI_USD.get(fornitore, PREZZI_USD["openai"])
    usd = (
        max(input_tok - cache_tok, 0) * p["input"]
        + cache_tok * p["cache"]
        + output_tok * p["output"]
        + embed_tok * p["embedding"]
    ) / 1_000_000
    return usd * CAMBIO_USD_EUR


def registra(fornitore: str, modello: str, operazione: str, input_tok: int = 0, cache_tok: int = 0, output_tok: int = 0, embed_tok: int = 0) -> None:
    """Salva un consumo. Non blocca mai il lavoro: se il database non risponde, lo scrive nei log."""
    costo = costo_eur(fornitore, input_tok, cache_tok, output_tok, embed_tok)
    try:
        db.run(
            "INSERT INTO spesa_ai (fornitore, modello, operazione, input_tokens, cache_tokens, output_tokens, embed_tokens, costo_eur) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (fornitore, modello, operazione, input_tok, cache_tok, output_tok, embed_tok, costo),
        )
    except Exception as e:  # noqa: BLE001
        log.warning("Consumo non registrato (%s, %.4f €): %s", operazione, costo, e)


def spesa_mese() -> float:
    r = db.one("SELECT COALESCE(SUM(costo_eur), 0) AS tot FROM spesa_ai WHERE created_at >= date_trunc('month', now())")
    return float(r["tot"]) if r else 0.0


def limite_superato() -> bool:
    return spesa_mese() >= LIMITE_EUR


MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]


def stato() -> dict:
    speso = spesa_mese()
    return {
        "mese": MESI[date.today().month - 1],
        "speso_eur": round(speso, 2),
        "limite_eur": LIMITE_EUR,
        "percentuale": round(min(speso / LIMITE_EUR * 100, 100), 1) if LIMITE_EUR > 0 else 100,
        "superato": speso >= LIMITE_EUR,
    }
