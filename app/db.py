"""Connessione a Postgres e schema del database."""

import os
from contextlib import contextmanager

from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from .config import EMBED_DIM

_pool: ConnectionPool | None = None

SCHEMA = f"""
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS commesse (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    committente TEXT NOT NULL DEFAULT '',
    luogo TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE commesse ADD COLUMN IF NOT EXISTS numero TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS documenti (
    id SERIAL PRIMARY KEY,
    commessa_id INTEGER NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    pagine INTEGER NOT NULL DEFAULT 0,
    contenuto BYTEA NOT NULL,
    stato TEXT NOT NULL DEFAULT 'caricato',
    errore TEXT NOT NULL DEFAULT '',
    estratto JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documenti_commessa_idx ON documenti(commessa_id);

CREATE TABLE IF NOT EXISTS chunks (
    id SERIAL PRIMARY KEY,
    documento_id INTEGER NOT NULL REFERENCES documenti(id) ON DELETE CASCADE,
    commessa_id INTEGER NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
    pagina INTEGER NOT NULL,
    testo TEXT NOT NULL,
    tsv TSVECTOR GENERATED ALWAYS AS (to_tsvector('italian', testo)) STORED,
    embedding vector({EMBED_DIM})
);
CREATE INDEX IF NOT EXISTS chunks_commessa_idx ON chunks(commessa_id);
CREATE INDEX IF NOT EXISTS chunks_tsv_idx ON chunks USING gin(tsv);
CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS programmi (
    id SERIAL PRIMARY KEY,
    commessa_id INTEGER NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
    stato TEXT NOT NULL DEFAULT 'in_generazione',
    errore TEXT NOT NULL DEFAULT '',
    parametri JSONB NOT NULL DEFAULT '{{}}'::jsonb,
    piano JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS programmi_commessa_idx ON programmi(commessa_id);

CREATE TABLE IF NOT EXISTS spesa_ai (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    fornitore TEXT NOT NULL,
    modello TEXT NOT NULL DEFAULT '',
    operazione TEXT NOT NULL DEFAULT '',
    input_tokens INTEGER NOT NULL DEFAULT 0,
    cache_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    embed_tokens INTEGER NOT NULL DEFAULT 0,
    costo_eur NUMERIC(12, 6) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS spesa_ai_data_idx ON spesa_ai(created_at);

CREATE TABLE IF NOT EXISTS schede (
    programma_id INTEGER NOT NULL REFERENCES programmi(id) ON DELETE CASCADE,
    attivita_id TEXT NOT NULL,
    scheda JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (programma_id, attivita_id)
);

CREATE TABLE IF NOT EXISTS avanzamento (
    programma_id INTEGER NOT NULL REFERENCES programmi(id) ON DELETE CASCADE,
    attivita_id TEXT NOT NULL,
    giorno DATE NOT NULL,
    quantita DOUBLE PRECISION NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (programma_id, attivita_id, giorno)
);
"""


def init_pool() -> None:
    global _pool
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL non impostata")
    _pool = ConnectionPool(url, min_size=1, max_size=10, kwargs={"row_factory": dict_row}, open=True)
    with conn() as c:
        c.execute(SCHEMA)
        # Le analisi interrotte da un riavvio non riprendono da sole: le segnaliamo.
        c.execute(
            "UPDATE documenti SET stato='errore', errore='Analisi interrotta da un riavvio del server: rilancia l''analisi.' "
            "WHERE stato='in_analisi'"
        )
        c.execute(
            "UPDATE programmi SET stato='errore', errore='Generazione interrotta da un riavvio del server: rigenera il programma.' "
            "WHERE stato='in_generazione'"
        )


def close_pool() -> None:
    if _pool is not None:
        _pool.close()


@contextmanager
def conn():
    assert _pool is not None, "pool non inizializzato"
    with _pool.connection() as c:
        yield c


def one(sql: str, params=None):
    with conn() as c:
        return c.execute(sql, params).fetchone()


def all_(sql: str, params=None):
    with conn() as c:
        return c.execute(sql, params).fetchall()


def run(sql: str, params=None) -> None:
    with conn() as c:
        c.execute(sql, params)


__all__ = ["Jsonb", "init_pool", "close_pool", "conn", "one", "all_", "run"]
