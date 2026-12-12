"""Spesa di Railway (hosting dell'app e database), letta dall'API pubblica di Railway.

Serve un token di Railway nella variabile RAILWAY_API_TOKEN (token dell'account o del
workspace: railway.com → Account Settings → Tokens). Senza token la riga lo segnala.
Il risultato resta in memoria qualche minuto per non interrogare Railway a ogni pagina.
"""

import json
import logging
import os
import threading
import time
import urllib.error
import urllib.request

log = logging.getLogger("railway_spesa")

API_URL = "https://backboard.railway.com/graphql/v2"
CACHE_SECONDI = 300

QUERY = """
query($id: String!) {
  project(id: $id) {
    workspace {
      plan
      customer {
        currentUsage
        creditBalance
        isTrialing
        trialDaysRemaining
        billingPeriod { start end }
        usageLimit { softLimit hardLimit }
      }
    }
  }
}
"""

_cache: dict = {"quando": 0.0, "dati": None}
_lock = threading.Lock()


def _token() -> str:
    return os.environ.get("RAILWAY_API_TOKEN", "")


def _chiedi(token: str, project_id: str) -> dict:
    req = urllib.request.Request(
        API_URL,
        data=json.dumps({"query": QUERY, "variables": {"id": project_id}}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}", "User-Agent": "cantiere-ai"},
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def _leggi() -> dict:
    token = _token()
    project_id = os.environ.get("RAILWAY_PROJECT_ID", "")
    if not token:
        return {"disponibile": False, "motivo": "Aggiungi RAILWAY_API_TOKEN su Railway per vedere questa spesa."}
    if not project_id:
        return {"disponibile": False, "motivo": "RAILWAY_PROJECT_ID mancante: l'app non sta girando su Railway."}
    try:
        risposta = _chiedi(token, project_id)
    except urllib.error.HTTPError as e:
        log.warning("Railway API: HTTP %s", e.code)
        return {"disponibile": False, "motivo": "Token Railway non valido o senza accesso al progetto."}
    except Exception as e:  # noqa: BLE001
        log.warning("Railway API non raggiungibile: %s", e)
        return {"disponibile": False, "motivo": "Railway non raggiungibile in questo momento."}
    if risposta.get("errors") or not (risposta.get("data") or {}).get("project"):
        log.warning("Railway API: %s", (risposta.get("errors") or [{}])[0].get("message", "risposta vuota"))
        return {"disponibile": False, "motivo": "Il token Railway non può leggere la fatturazione: usa un token dell'account o del workspace."}
    ws = risposta["data"]["project"]["workspace"]
    c = ws.get("customer") or {}
    usato = float(c.get("currentUsage") or 0)
    credito = float(c.get("creditBalance") or 0)
    limite = (c.get("usageLimit") or {}).get("hardLimit")
    return {
        "disponibile": True,
        "piano": (ws.get("plan") or "").lower(),
        "in_prova": bool(c.get("isTrialing")),
        "giorni_prova": c.get("trialDaysRemaining"),
        "usato_usd": round(usato, 2),
        "credito_residuo_usd": round(max(credito - usato, 0), 2),
        "fine_periodo": ((c.get("billingPeriod") or {}).get("end") or "")[:10],
        "limite_usd": float(limite) if limite else None,
    }


def stato() -> dict:
    with _lock:
        if _cache["dati"] is None or time.time() - _cache["quando"] > CACHE_SECONDI:
            _cache["dati"] = _leggi()
            _cache["quando"] = time.time()
        return _cache["dati"]
