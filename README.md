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
- **AI:** OpenAI (`gpt-5.5`, SDK `openai`, Responses API) se è impostata `OPENAI_API_KEY`, altrimenti Claude (`claude-opus-5-5`, SDK `anthropic`). In entrambi i casi le risposte sono in JSON strutturato (`app/schemas.py`).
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
| `OPENAI_API_KEY` | sì, per l'AI (una delle due) | Chiave API di OpenAI (platform.openai.com). Se c'è, l'app usa OpenAI per l'AI e per la ricerca semantica |
| `ANTHROPIC_API_KEY` | sì, per l'AI (una delle due) | Chiave API di Anthropic (console.anthropic.com), usata se manca `OPENAI_API_KEY` |
| `AI_PROVIDER` | no | `openai` o `anthropic`, per scegliere il fornitore quando ci sono entrambe le chiavi |
| `OPENAI_MODEL` | no | Predefinito `gpt-5.5` |
| `VOYAGE_API_KEY` | no | Ricerca semantica con Voyage AI, usata solo se manca `OPENAI_API_KEY` |
| `CLAUDE_MODEL` | no | Predefinito `claude-opus-5-5` |
| `MAX_UPLOAD_MB` | no | Limite per file, predefinito 150 |
| `LIMITE_SPESA_EUR` | no | Limite di spesa AI per mese solare, predefinito 100. Raggiunto il limite l'AI si ferma fino al mese dopo |
| `OPENAI_PREZZO_INPUT` / `OPENAI_PREZZO_INPUT_CACHE` / `OPENAI_PREZZO_OUTPUT` / `OPENAI_PREZZO_EMBEDDING` | no | Prezzi in dollari per milione di token usati per la stima (predefiniti prudenti: 5 / 0,5 / 40 / 0,02) |
| `RAILWAY_API_TOKEN` | no | Token di Railway (account o workspace, da railway.com → Account Settings → Tokens) per mostrare nella riga in basso la spesa di Railway |
| `CAMBIO_USD_EUR` | no | Cambio per la stima in euro, predefinito 0,95 |

La riga in fondo alla pagina mostra la spesa AI del mese: è una stima calcolata dai token di ogni risposta, il conto ufficiale è su platform.openai.com → Usage.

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
