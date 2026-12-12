"""Impostazioni lette dalle variabili d'ambiente."""

import os

# Fornitore AI: "openai" se è impostata OPENAI_API_KEY, altrimenti "anthropic" (Claude).
# Si può forzare con AI_PROVIDER.
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
AI_PROVIDER = os.environ.get("AI_PROVIDER", "openai" if OPENAI_API_KEY else "anthropic").lower()

# Modelli per lettura documenti e pianificazione.
CLAUDE_MODEL = os.environ.get("CLAUDE_MODEL", "claude-opus-5-5")
OPENAI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-5.5")
OPENAI_EMBED_MODEL = os.environ.get("OPENAI_EMBED_MODEL", "text-embedding-3-small")

# Embedding (opzionali): senza VOYAGE_API_KEY la ricerca usa il full-text di Postgres.
VOYAGE_API_KEY = os.environ.get("VOYAGE_API_KEY", "")
EMBED_MODEL = os.environ.get("EMBED_MODEL", "voyage-3.5")
EMBED_DIM = int(os.environ.get("EMBED_DIM", "1024"))

APP_PASSWORD = os.environ.get("APP_PASSWORD", "")
SECRET_KEY = os.environ.get("SECRET_KEY", "")

# Limite di caricamento per singolo file (MB).
MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "150"))


def ai_model() -> str:
    return OPENAI_MODEL if AI_PROVIDER == "openai" else CLAUDE_MODEL


def ai_key_name() -> str:
    return "OPENAI_API_KEY" if AI_PROVIDER == "openai" else "ANTHROPIC_API_KEY"


def ai_configured() -> bool:
    return bool(os.environ.get(ai_key_name()))
