"""Embedding per la ricerca semantica (opzionali). Senza chiave la ricerca usa solo il full-text.

Con OPENAI_API_KEY si usano gli embedding OpenAI; altrimenti, se c'è VOYAGE_API_KEY, Voyage AI.
"""

import logging

from . import spesa
from .config import EMBED_DIM, EMBED_MODEL, OPENAI_API_KEY, OPENAI_EMBED_MODEL, VOYAGE_API_KEY

log = logging.getLogger("embeddings")
_client = None


def _provider() -> str:
    if OPENAI_API_KEY:
        return "openai"
    if VOYAGE_API_KEY:
        return "voyage"
    return ""


def enabled() -> bool:
    return bool(_provider())


def _get_client():
    global _client
    if _client is None:
        if _provider() == "openai":
            import openai

            _client = openai.OpenAI(api_key=OPENAI_API_KEY, max_retries=3)
        else:
            import voyageai

            _client = voyageai.Client(api_key=VOYAGE_API_KEY)
    return _client


def _batch(texts: list[str], input_type: str) -> list[list[float]]:
    if _provider() == "openai":
        res = _get_client().embeddings.create(model=OPENAI_EMBED_MODEL, input=texts, dimensions=EMBED_DIM)
        if res.usage is not None:
            spesa.registra("openai", OPENAI_EMBED_MODEL, "ricerca", embed_tok=res.usage.total_tokens or 0)
        return [d.embedding for d in sorted(res.data, key=lambda d: d.index)]
    return _get_client().embed(texts, model=EMBED_MODEL, input_type=input_type, output_dimension=EMBED_DIM).embeddings


def embed(texts: list[str], input_type: str) -> list[list[float]] | None:
    """Restituisce un vettore per testo, oppure None se gli embedding non sono attivi o falliscono."""
    if not enabled() or not texts:
        return None
    if _provider() == "openai" and spesa.limite_superato():
        return None  # oltre il limite di spesa: resta la ricerca full-text
    out: list[list[float]] = []
    try:
        for i in range(0, len(texts), 64):
            out.extend(_batch(texts[i : i + 64], input_type))
    except Exception as e:  # la ricerca full-text resta disponibile
        log.warning("Embedding non riusciti: %s", e)
        return None
    return out
