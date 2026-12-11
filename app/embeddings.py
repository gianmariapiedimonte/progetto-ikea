"""Embedding con Voyage AI (opzionali). Senza chiave la ricerca usa solo il full-text."""

import logging

from .config import EMBED_DIM, EMBED_MODEL, VOYAGE_API_KEY

log = logging.getLogger("embeddings")
_client = None


def enabled() -> bool:
    return bool(VOYAGE_API_KEY)


def _voyage():
    global _client
    if _client is None:
        import voyageai

        _client = voyageai.Client(api_key=VOYAGE_API_KEY)
    return _client


def embed(texts: list[str], input_type: str) -> list[list[float]] | None:
    """Restituisce un vettore per testo, oppure None se gli embedding non sono attivi o falliscono."""
    if not enabled() or not texts:
        return None
    out: list[list[float]] = []
    try:
        for i in range(0, len(texts), 64):
            res = _voyage().embed(texts[i : i + 64], model=EMBED_MODEL, input_type=input_type, output_dimension=EMBED_DIM)
            out.extend(res.embeddings)
    except Exception as e:  # la ricerca full-text resta disponibile
        log.warning("Embedding non riusciti: %s", e)
        return None
    return out
