# Cantiere AI

Web app per le commesse edili. Carichi contratto, computo metrico estimativo (CME), capitolato, tavole e (facoltativo) le rese della tua impresa. Claude li legge ed estrae i dati utili. Poi costruisce il **programma lavori**: un Gantt con lavorazioni di dettaglio, squadre, mezzi e materiali, che rispetta le scadenze del contratto.

L'interfaccia segue il design system **Almacis**.

## Cosa fa

- **Commesse e documenti.** Accetta PDF (anche scansioni e disegni), Excel e immagini. I file grandi vengono divisi in parti e una pagina troppo pesante viene convertita in immagine.
- **Lettura con Claude.** Estrae dati strutturati diversi per ogni tipo di documento:
  - contratto: date, durata, scadenze, penali, vincoli
  - CME: tutte le voci
  - capitolato: materiali, prescrizioni, prove
  - tavole: elementi costruttivi, quantità leggibili, note esecutive
- **Programma lavori.**
  - Claude propone fasi e lavorazioni, con quantità, rese, squadre, mezzi, materiali e legami (FS/SS/FF con ritardo).
  - Le date le calcola il software, con il metodo del percorso critico, sul calendario di cantiere: festività italiane, sabati facoltativi, chiusure estive e natalizie.
  - Le scadenze del contratto diventano milestone, con l'esito: nei tempi o in ritardo.
- **Modifiche.** Ogni lavorazione si può modificare, aggiungere o eliminare, e le date si ricalcolano subito. Anche il calendario si cambia senza rigenerare.
- **Export.** Excel (cronoprogramma, risorse, materiali e mezzi, scadenze), XML per Microsoft Project, stampa.
- **Chiedi ai documenti.** Domande in linguaggio naturale. La risposta cita documento e pagina e viene da una ricerca full-text in italiano, più quella semantica con pgvector se imposti `VOYAGE_API_KEY`.
- **Istogramma delle persone in cantiere** per settimana.

Il programma generato è una bozza ragionata: va verificato dal tecnico responsabile.

## Architettura

- **Backend:** Python 3.13 e FastAPI (`app/`). Le analisi e le generazioni girano in background e lo stato è salvato nel database.
- **Database:** PostgreSQL con l'estensione `pgvector`. Contiene commesse, documenti (file inclusi), frammenti di testo per la ricerca e programmi.
- **AI:** Claude (`claude-opus-5-5`) tramite l'SDK ufficiale `anthropic`, con risposte in JSON strutturato (`app/schemas.py`). Se un rifiuto di sicurezza blocca una richiesta, questa viene rilanciata su un modello di riserva (fallback lato server).
- **Frontend:** HTML, CSS e JavaScript senza dipendenze (`static/`), con i token del design system Almacis.

| File | Ruolo |
|---|---|
| `app/main.py` | API e accesso con password |
| `app/ai.py` | Prompt e chiamate a Claude |
| `app/docs.py` | Divisione dei PDF, testo, Excel |
| `app/jobs.py` | Analisi documenti e generazione programma |
| `app/scheduler.py` | Calendario di cantiere e percorso critico |
| `app/exporters.py` | Export Excel e MS Project |

## Variabili d'ambiente (Railway)

| Variabile | Obbligatoria | Note |
|---|---|---|
| `DATABASE_URL` | sì | Su Railway: `${{Postgres.DATABASE_URL}}` |
| `APP_PASSWORD` | sì | Password di accesso all'app. Senza, l'app resta bloccata |
| `SECRET_KEY` | consigliata | Firma i cookie di sessione (stringa casuale lunga) |
| `ANTHROPIC_API_KEY` | sì, per l'AI | Chiave API di Anthropic (console.anthropic.com) |
| `VOYAGE_API_KEY` | no | Attiva la ricerca semantica con gli embedding Voyage AI |
| `CLAUDE_MODEL` | no | Predefinito `claude-opus-5-5` |
| `MAX_UPLOAD_MB` | no | Limite per file, predefinito 150 |

## Sviluppo locale

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
export DATABASE_URL=postgresql://...  APP_PASSWORD=...  ANTHROPIC_API_KEY=...
uvicorn app.main:app --reload
```

Per i test serve un Postgres con pgvector (variabile `TEST_DATABASE_URL`). Claude viene simulato, quindi non serve una chiave:

```bash
python -m pytest
```
