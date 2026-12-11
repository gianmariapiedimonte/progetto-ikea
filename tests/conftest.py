import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Database di test (Postgres locale con pgvector). Si può cambiare con TEST_DATABASE_URL.
os.environ.setdefault("DATABASE_URL", os.environ.get("TEST_DATABASE_URL", "postgresql://postgres@/ikea_test?host=/var/tmp/pgtest&port=5433"))
os.environ.setdefault("APP_PASSWORD", "prova-test")
os.environ.setdefault("SECRET_KEY", "chiave-di-test")
os.environ.setdefault("ANTHROPIC_API_KEY", "test-non-usata")
