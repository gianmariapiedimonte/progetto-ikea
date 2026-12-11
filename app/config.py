"""Impostazioni lette dalle variabili d'ambiente."""

import os

# Modello Claude per lettura documenti e pianificazione.
CLAUDE_MODEL = os.environ.get("CLAUDE_MODEL", "claude-opus-5-5")

# Embedding (opzionali): senza VOYAGE_API_KEY la ricerca usa il full-text di Postgres.
VOYAGE_API_KEY = os.environ.get("VOYAGE_API_KEY", "")
EMBED_MODEL = os.environ.get("EMBED_MODEL", "voyage-3.5")
EMBED_DIM = int(os.environ.get("EMBED_DIM", "1024"))

APP_PASSWORD = os.environ.get("APP_PASSWORD", "")
SECRET_KEY = os.environ.get("SECRET_KEY", "")

# Limite di caricamento per singolo file (MB).
MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "150"))


def ai_configured() -> bool:
    return bool(os.environ.get("ANTHROPIC_API_KEY"))
