/* Cantiere AI — interfaccia (JavaScript senza dipendenze) */
"use strict";

// ---------------------------------------------------------------------------
// Utilità

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Raw(s);
function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => {
    if (Array.isArray(v)) out += v.map((x) => (x instanceof Raw ? x.s : esc(x))).join("");
    else out += v instanceof Raw ? v.s : esc(v);
    out += strings[i + 1];
  });
  return raw(out);
}
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const MESI_LUNGHI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const isoD = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const diffDays = (a, b) => Math.round((b - a) / 86400000);
const fmtD = (s) => { if (!s) return "—"; const d = parseD(s); return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`; };
const fmtDyy = (s) => (s ? fmtD(s).slice(0, 6) + fmtD(s).slice(8) : "");
const fmtDshort = (s) => { if (!s) return "—"; const d = parseD(s); return `${d.getUTCDate()} ${MESI[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; };
const fmtN = (n, dec = 2) => (n === null || n === undefined || n === "" ? "" : Number(n).toLocaleString("it-IT", { maximumFractionDigits: dec }));
const fmtEur = (n) => (n ? Number(n).toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : "—");
const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-6h6v6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>',
};

const TIPI = [
  { id: "contratto", nome: "Contratto" },
  { id: "cme", nome: "CME" },
  { id: "capitolato", nome: "Capitolato" },
  { id: "tavola", nome: "Tavole e disegni" },
  { id: "rese", nome: "Rese e squadre" },
  { id: "altro", nome: "Altro" },
];
const nomeTipo = (t) => (TIPI.find((x) => x.id === t) || { nome: t }).nome;

// ---------------------------------------------------------------------------
// API

async function api(method, path, body, isForm = false) {
  const opt = { method, headers: {}, credentials: "same-origin" };
  if (body !== undefined) {
    if (isForm) opt.body = body;
    else { opt.body = JSON.stringify(body); opt.headers["Content-Type"] = "application/json"; }
  }
  const r = await fetch(path, opt);
  if (r.status === 401 && path !== "/api/login") { state.me.autenticato = false; render(); throw new Error("Accesso richiesto."); }
  const ct = r.headers.get("content-type") || "";
  const data = ct.includes("json") ? await r.json() : null;
  if (!r.ok) {
    let msg = data && data.detail;
    if (Array.isArray(msg)) msg = msg.map((e) => e.msg).join("; ");
    throw new Error(msg || `Errore ${r.status}`);
  }
  return data;
}

function toast(msg, err = false) {
  const t = document.createElement("div");
  t.className = "toast" + (err ? " err" : "");
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), err ? 6000 : 3000);
}

async function guarded(fn) {
  try { return await fn(); } catch (e) { toast(e.message, true); }
}

// ---------------------------------------------------------------------------
// Stato e router

const state = { me: null, poll: null, cache: {} };

function route() {
  const h = location.hash.replace(/^#\/?/, "").split("/");
  if (h[0] === "c" && h[1]) return { view: "commessa", id: Number(h[1]), tab: h[2] || "documenti" };
  if (h[0] === "apri") return { view: "apri", q: decodeURIComponent(h[1] || "") };
  return { view: "home" };
}

window.addEventListener("hashchange", render);

async function boot() {
  state.me = await api("GET", "/api/me");
  render();
}

function stopPoll() { if (state.poll) { clearTimeout(state.poll); state.poll = null; } }

async function render() {
  stopPoll();
  hideTip();
  const app = $("#app");
  if (!state.me.configurato) return renderSetup(app);
  if (!state.me.autenticato) return renderLogin(app);
  const r = route();
  app.innerHTML = String(shell(r));
  $("#logout").onclick = async () => { await api("POST", "/api/logout"); state.me.autenticato = false; render(); };
  aggiornaSpesa();
  const main = $("#view");
  $("#side-new").onclick = () => editCommessa();
  if (r.view === "home") await renderHome(main);
  else if (r.view === "apri") await renderApri(main, r);
  else await renderCommessa(main, r);
}

function shell(r) {
  return html`<div class="shell">
    <nav class="sidebar" aria-label="Navigazione">
      <div class="logo" title="Cantiere AI">C</div>
      <a class="side-btn ${r.view === "home" ? "active" : ""}" href="#/" title="Home" aria-label="Home">${raw(I.home)}</a>
      <a class="side-btn ${r.view !== "home" ? "active" : ""}" href="#/apri" title="Commesse" aria-label="Commesse">${raw(I.building)}</a>
      <button class="side-btn" id="side-new" title="Nuova commessa" aria-label="Nuova commessa">${raw(I.plus)}</button>
      <div class="side-sep"></div>
      <button class="side-btn" id="logout" title="Esci" aria-label="Esci">${raw(I.logout)}</button>
    </nav>
    <main class="main"><div id="view"></div></main>
    <footer class="spesa-bar no-print" id="spesa-bar" aria-live="polite"></footer>
  </div>`;
}

// Riga in basso con la spesa AI del mese e il limite
const euro = (n) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
async function aggiornaSpesa() {
  const bar = $("#spesa-bar");
  if (!bar) return;
  try {
    const s = await api("GET", "/api/spesa");
    const livello = s.superato ? "err" : s.percentuale >= 80 ? "warn" : "ok";
    bar.className = `spesa-bar no-print ${livello}`;
    bar.innerHTML = String(html`<span>Spesa AI di ${s.mese}: <b>${euro(s.speso_eur)}</b> su ${euro(s.limite_eur)}</span>
      <span class="spesa-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.percentuale}" aria-label="Spesa sul limite"><span style="width:${s.percentuale}%"></span></span>
      <span class="caption">${s.superato ? "Limite raggiunto: l'AI è ferma fino al mese prossimo" : "stima calcolata dall'app"}</span>
      <span class="spesa-sep" aria-hidden="true"></span>
      ${railwayInfo(s.railway, s.cambio_usd_eur)}`);
  } catch { bar.textContent = ""; }
}
function railwayInfo(r, cambio) {
  if (!r || !r.disponibile) return html`<span>Railway: <span class="caption">${r ? r.motivo : "non disponibile"}</span></span>`;
  const eur = (usd) => euro(usd * cambio);
  const extra = r.in_prova
    ? html` · credito di prova residuo <b>${eur(r.credito_residuo_usd)}</b>${r.giorni_prova != null ? ` (${r.giorni_prova} giorni)` : ""}`
    : r.limite_usd ? html` su limite ${eur(r.limite_usd)}` : "";
  return html`<span>Railway: <b>${eur(r.usato_usd)}</b> nel periodo${extra}</span>`;
}
setInterval(() => { if (state.me && state.me.autenticato) aggiornaSpesa(); }, 30000);

function topbar(crumbs, actions = "") {
  return html`<div class="topbar">
    <div class="crumbs">${crumbs}</div>
    ${raw(String(actions))}
  </div>`;
}

// ---------------------------------------------------------------------------
// Accesso

function renderSetup(app) {
  app.innerHTML = String(html`<div class="login"><div class="card top">
    <div class="eyebrow">Cantiere AI</div>
    <h1 class="heading-md">Manca un passaggio di configurazione</h1>
    <p class="muted" style="margin:0">Per proteggere i documenti delle commesse, l'app richiede una password. Imposta la variabile
    <b>APP_PASSWORD</b> nel servizio su Railway e ricarica la pagina.</p>
  </div></div>`);
}

function renderLogin(app) {
  app.innerHTML = String(html`<div class="login"><form class="card top" id="login-form">
    <div>
      <div class="eyebrow">Cantiere AI</div>
      <h1 class="greeting" style="font-size:32px;line-height:38px">Bentornato in <b>cantiere</b></h1>
      <p class="muted" style="margin:0">Inserisci la password per accedere alle commesse.</p>
    </div>
    <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="current-password" required autofocus></label>
    <button class="btn btn-primary" type="submit" style="justify-content:center">Accedi</button>
  </form></div>`);
  $("#login-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    try {
      await api("POST", "/api/login", { password: e.target.password.value });
      state.me = await api("GET", "/api/me");
      render();
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
}

// ---------------------------------------------------------------------------
// Home e apertura commessa

function oggi() {
  const d = new Date();
  return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI_LUNGHI[d.getMonth()]}`;
}
function saluto() {
  const h = new Date().getHours();
  return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
}

// Stato di preparazione di una commessa, dal contratto al Gantt
function statoSetup(c) {
  if (c.fine_prevista) return { cls: "ok", txt: "Gantt pronto" };
  if (!c.ha_contratto) return { cls: "warn", txt: "Contratto da caricare" };
  if (c.n_documenti > c.n_analizzati) return { cls: "info", txt: "Documenti da analizzare" };
  return { cls: "info", txt: "Gantt da generare" };
}
const sigla = (c) => c.numero || `#${c.id}`;
const oggetto = (c) => [c.nome, c.luogo].filter(Boolean).join(", ");

function avvisoAI() {
  return !state.me.ai ? html`<div class="note warn">${raw(I.alert)}<div>La chiave <b>${state.me.chiave_ai || "API"}</b> non è impostata su Railway: puoi caricare i documenti, ma l'analisi partirà solo dopo averla aggiunta.</div></div>` : "";
}

function barraCerca(valore = "") {
  return html`<form class="search" id="cerca" role="search">${raw(I.search)}<input name="q" value="${valore}" aria-label="Cerca" placeholder="Cerca commesse per numero, oggetto o committente…"></form>`;
}
function collegaCerca() {
  const f = $("#cerca");
  if (f) f.onsubmit = (e) => { e.preventDefault(); location.hash = `#/apri/${encodeURIComponent(f.q.value.trim())}`; };
}

async function renderHome(main) {
  const commesse = await api("GET", "/api/commesse");
  const recenti = commesse.slice(0, 3);
  const scadenze = commesse.filter((c) => c.fine_prevista).sort((a, b) => a.fine_prevista.localeCompare(b.fine_prevista)).slice(0, 3);
  const d = new Date(), lun = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const settimana = [0, 1, 2, 3, 4].map((i) => new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() + i));
  main.innerHTML = String(html`
    ${topbar(html`<span>Cantiere AI</span><span>›</span><span class="here">Home</span>`, html`${barraCerca()}<button class="btn btn-primary" id="new-commessa">${raw(I.plus)} Nuovo</button>`)}
    <div class="eyebrow">${oggi()}</div>
    <h1 class="greeting">${saluto()}, <b>bentornato</b></h1>
    <div class="home-grid">
      <div class="stack">
        <article class="card top lavora">
          <div class="card-head">
            <div><div class="label">Commessa</div><h2 class="heading-md">Lavora su una commessa</h2></div>
            <a href="#/apri">Tutte le commesse →</a>
          </div>
          <div class="lavora-row">
            <a class="apri-tile" href="#/apri">
              <span class="ic">${raw(I.building)}</span>
              <span><b>Apri commessa</b><span>Inserisci il numero e vai alla scheda</span></span>
            </a>
            <div class="recenti">
              <div class="label">Aperte di recente</div>
              ${recenti.length ? recenti.map((c) => { const st = statoSetup(c); return html`<a class="recente" href="#/c/${c.id}"><span><b>${sigla(c)}</b> · ${oggetto(c)}</span><span class="st ${st.cls}">${st.txt}</span></a>`; })
                : html`<p class="muted" style="margin:0">Nessuna commessa, per ora. Creane una dal tasto Nuovo.</p>`}
            </div>
          </div>
        </article>
        ${avvisoAI()}
        <section class="dark">
          <div class="row">
            <div class="tabs" role="tablist" id="hk-tabs">${Object.keys(HOSHIN).map((k, i) => html`<button class="tab ${i ? "" : "on"}" role="tab" aria-selected="${!i}" data-k="${k}">${k}</button>`)}</div>
            <span class="eyebrow glow">Hoshin Kanri 2026</span>
          </div>
          <p class="hk-text" id="hk-text">${HOSHIN["True North"]}</p>
        </section>
      </div>
      <aside class="stack">
        <article class="card top info">
          <div class="card-head"><h2 class="card-title">Il mio calendario</h2></div>
          <div class="week">${settimana.map((g) => html`<span>${GIORNI[g.getDay()].slice(0, 3).toUpperCase()}<b class="${g.toDateString() === d.toDateString() ? "on" : ""}">${g.getDate()}</b></span>`)}</div>
          <div class="label" style="margin-bottom:var(--space-2)">Prossime fini lavori</div>
          ${scadenze.length ? scadenze.map((c) => html`<a class="evento" href="#/c/${c.id}/programma"><b>${fmtD(c.fine_prevista)} · ${sigla(c)}</b><span>${c.nome}</span></a>`)
            : html`<p class="muted" style="margin:0">Nessuna scadenza: genera il programma lavori di una commessa e la vedi qui.</p>`}
        </article>
        <article class="card top">
          <div class="card-head"><h2 class="card-title">Da fare</h2></div>
          ${(() => { const todo = commesse.filter((c) => !c.fine_prevista).slice(0, 4);
            return todo.length ? html`<div class="todo">${todo.map((c) => { const st = statoSetup(c); return html`<a href="#/c/${c.id}"><span><b>${sigla(c)}</b> ${c.nome}</span><span class="tag ${st.cls}">${st.txt}</span></a>`; })}</div>`
              : html`<p class="muted" style="margin:0">Niente in sospeso oggi. Bel lavoro.</p>`; })()}
        </article>
      </aside>
    </div>
  `);
  collegaCerca();
  $("#new-commessa").onclick = () => editCommessa();
  const tabs = $("#hk-tabs");
  tabs.onclick = (e) => {
    const t = e.target.closest(".tab"); if (!t) return;
    $$(".tab", tabs).forEach((x) => { x.classList.toggle("on", x === t); x.setAttribute("aria-selected", x === t); });
    $("#hk-text").textContent = HOSHIN[t.dataset.k];
  };
}

const HOSHIN = {
  "True North": "“Guidare la trasformazione delle costruzioni, delle infrastrutture e dell’energia, attraverso soluzioni innovative e digitali.”",
  Vision: "Cantieri dove ogni lavorazione è programmata, tracciata e spiegata a chi la esegue.",
  Mission: "Dare a tecnici e squadre gli strumenti per consegnare nei tempi, in sicurezza e con qualità.",
  Valori: "Concretezza, sicurezza, trasparenza, miglioramento continuo.",
};

async function renderApri(main, r) {
  const commesse = await api("GET", "/api/commesse");
  main.innerHTML = String(html`
    ${topbar(html`<a href="#/">Cantiere AI</a><span>›</span><a href="#/apri">Commesse</a><span>›</span><span class="here">Apri</span>`, html`<button class="btn btn-primary" id="new-commessa">${raw(I.plus)} Nuova commessa</button>`)}
    <div class="eyebrow">Commesse</div>
    <h1 class="greeting">Apri una <b>commessa</b></h1>
    <div class="stack" style="margin-top:var(--space-5)">
      <form class="card top apri-form" id="apri-form">
        <label class="field"><span>Numero di commessa</span>
          <div class="apri-input"><input class="input big" name="numero" id="numero" value="${r.q}" placeholder="Es. C-2026-041" autocomplete="off" autofocus>
          <button class="btn btn-primary" type="submit">Apri commessa →</button></div>
        </label>
        <div id="esito" aria-live="polite"></div>
      </form>
      ${avvisoAI()}
      <section class="card">
        <div class="card-head"><h2 class="card-title">Le mie commesse</h2><span class="caption">${commesse.length} ${commesse.length === 1 ? "attiva" : "attive"}</span></div>
        <div id="elenco"></div>
      </section>
    </div>`);
  $("#new-commessa").onclick = () => editCommessa();
  const inp = $("#numero");
  const norm = (x) => String(x || "").toLowerCase().replace(/\s+/g, "");
  const trova = (q) => {
    const n = norm(q);
    if (!n) return { esatta: null, simili: commesse };
    const esatta = commesse.find((c) => c.numero && norm(c.numero) === n) || null;
    const simili = commesse.filter((c) => [c.numero, c.nome, c.committente, c.luogo].some((v) => norm(v).includes(n)));
    return { esatta, simili };
  };
  const aggiorna = () => {
    const q = inp.value.trim(), { esatta, simili } = trova(q);
    const unica = esatta || (q && simili.length === 1 ? simili[0] : null);
    $("#esito").innerHTML = String(!q ? "" : unica
      ? html`<div class="trovata"><span class="tag ok"><span class="dot"></span>Trovata</span><div><b>${unica.nome}</b>${unica.luogo ? `, ${unica.luogo}` : ""}${unica.committente ? html` · Committente: ${unica.committente}` : ""}</div></div>`
      : html`<div class="trovata no"><div>${simili.length ? `${simili.length} commesse corrispondono alla ricerca, scegli dall'elenco.` : "Il numero non esiste ancora?"}</div>
          <button type="button" class="btn btn-soft" id="crea-numero">Crea una nuova commessa con questo numero →</button></div>`);
    const crea = $("#crea-numero");
    if (crea) crea.onclick = () => editCommessa(null, { numero: q });
    $("#elenco").innerHTML = String(simili.length ? html`<div class="table-wrap"><table class="t elenco"><thead><tr><th>Numero</th><th>Oggetto</th><th>Committente</th><th>Fine lavori</th><th>Avanzamento setup</th></tr></thead><tbody>
      ${simili.map((c) => { const st = statoSetup(c); return html`<tr data-id="${c.id}" tabindex="0"><td class="nowrap"><b>${sigla(c)}</b></td><td>${oggetto(c)}</td><td>${c.committente || "—"}</td><td class="nowrap">${fmtD(c.fine_prevista)}</td><td><span class="tag ${st.cls}">${st.txt}</span></td></tr>`; })}
      </tbody></table></div>` : html`<p class="muted" style="margin:0">${commesse.length ? "Nessuna commessa corrisponde alla ricerca." : "Nessuna commessa, per ora. Crea la prima dal tasto Nuova commessa."}</p>`);
    return unica;
  };
  inp.oninput = aggiorna;
  $("#apri-form").onsubmit = (e) => {
    e.preventDefault();
    const c = aggiorna();
    if (c) location.hash = `#/c/${c.id}`;
    else if (inp.value.trim()) toast("Nessuna commessa con questo numero.", true);
  };
  $("#elenco").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) location.hash = `#/c/${tr.dataset.id}`; };
  $("#elenco").onkeydown = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr && e.key === "Enter") location.hash = `#/c/${tr.dataset.id}`; };
  aggiorna();
}

// ---------------------------------------------------------------------------
// Drawer generico

function drawer(title, body, foot, onMount) {
  closeDrawer();
  const wrap = document.createElement("div");
  wrap.id = "drawer";
  wrap.innerHTML = String(html`<div class="overlay"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="drawer-head"><h2 class="heading-md">${title}</h2><button class="btn btn-icon" data-close aria-label="Chiudi">${raw(I.x)}</button></div>
      <form class="drawer-body" id="drawer-form">${body}</form>
      <div class="drawer-foot">${foot}</div>
    </aside>`);
  document.body.appendChild(wrap);
  $$("[data-close], .overlay", wrap).forEach((b) => (b.onclick = closeDrawer));
  document.addEventListener("keydown", escClose);
  onMount && onMount(wrap);
  const first = $("input, select, textarea", wrap);
  first && first.focus();
}
function escClose(e) { if (e.key === "Escape") closeDrawer(); }
function closeDrawer() { const d = $("#drawer"); d && d.remove(); document.removeEventListener("keydown", escClose); }

function editCommessa(c, base = {}) {
  const nuovo = !c;
  c = c || { nome: "", numero: "", committente: "", luogo: "", note: "", ...base };
  drawer(nuovo ? "Nuova commessa" : "Modifica commessa", html`
      <label class="field"><span>Numero di commessa</span><input class="input" name="numero" value="${c.numero || ""}" maxlength="40" placeholder="Es. C-2026-041"></label>
      <label class="field"><span>Nome commessa</span><input class="input" name="nome" value="${c.nome}" required maxlength="200" placeholder="Es. Nuova scuola primaria via Roma"></label>
      <label class="field"><span>Committente</span><input class="input" name="committente" value="${c.committente}"></label>
      <label class="field"><span>Luogo</span><input class="input" name="luogo" value="${c.luogo}"></label>
      <label class="field"><span>Note</span><textarea class="input" name="note">${c.note}</textarea></label>`,
    html`${!nuovo ? html`<button class="btn btn-danger" id="del-commessa" style="margin-right:auto">${raw(I.trash)} Elimina</button>` : ""}
      <button class="btn" data-close>Annulla</button><button class="btn btn-primary" id="save-commessa">${nuovo ? "Crea commessa" : "Salva"}</button>`,
    (w) => {
      const save = async () => {
        const f = $("#drawer-form", w);
        if (!f.reportValidity()) return;
        const body = Object.fromEntries(new FormData(f));
        await guarded(async () => {
          const res = nuovo ? await api("POST", "/api/commesse", body) : await api("PATCH", `/api/commesse/${c.id}`, body);
          closeDrawer();
          if (nuovo) location.hash = `#/c/${res.id}`; else render();
        });
      };
      $("#save-commessa", w).onclick = save;
      $("#drawer-form", w).onsubmit = (e) => { e.preventDefault(); save(); };
      const del = $("#del-commessa", w);
      if (del) del.onclick = async () => {
        if (!confirm(`Eliminare la commessa «${c.nome}» con tutti i documenti e i programmi? L'operazione non si può annullare.`)) return;
        await guarded(async () => { await api("DELETE", `/api/commesse/${c.id}`); closeDrawer(); location.hash = "#/"; });
      };
    });
}

// ---------------------------------------------------------------------------
// Commessa

const SEZIONI = [
  { id: "documenti", nome: "Documenti" },
  { id: "dati", nome: "Dati estratti" },
  { id: "programma", nome: "Programma lavori" },
  { id: "domande", nome: "Chiedi ai documenti" },
];

async function renderCommessa(main, r) {
  let c, documenti, programmi;
  try {
    [c, documenti, programmi] = await Promise.all([
      api("GET", `/api/commesse/${r.id}`),
      api("GET", `/api/commesse/${r.id}/documenti`),
      api("GET", `/api/commesse/${r.id}/programmi`),
    ]);
  } catch (e) {
    main.innerHTML = String(html`${topbar(html`<a href="#/apri">Commesse</a>`)}<div class="card empty"><div class="heading-md">Commessa non trovata</div><a href="#/apri">Torna alle commesse →</a></div>`);
    return;
  }
  const ultimo = programmi[0];
  let prog = null;
  if (ultimo && ultimo.stato === "pronto") prog = await api("GET", `/api/programmi/${ultimo.id}`);
  const ctx = { c, documenti, programmi, prog, ultimo, tab: r.tab };
  state.cache = ctx;

  main.innerHTML = String(html`
    ${topbar(html`<a href="#/apri">Commesse</a><span>›</span><span class="here">${c.numero ? `${c.numero} · ` : ""}${c.nome}</span>`, html`<button class="btn btn-soft" id="edit-commessa">Modifica dati</button>`)}
    ${pannello(ctx)}
    <div id="section" style="margin-top:var(--space-5)"></div>`);
  $("#edit-commessa").onclick = () => editCommessa(c);
  $$(".tab[data-tab]").forEach((b) => (b.onclick = () => (location.hash = `#/c/${c.id}/${b.dataset.tab}`)));
  const sec = $("#section");
  if (r.tab === "dati") await sezioneDati(sec, ctx);
  else if (r.tab === "programma") sezioneProgramma(sec, ctx);
  else if (r.tab === "domande") sezioneDomande(sec, ctx);
  else sezioneDocumenti(sec, ctx);
}

function pannello({ c, documenti, prog, tab }) {
  const calc = prog && prog.piano && prog.piano.calcolo;
  const sc = calc && calc.scadenza_finale;
  const picco = calc ? Math.max(0, ...calc.risorse.map((x) => x.picco)) : 0;
  const kpis = calc
    ? html`<div class="kpi"><div class="k">Inizio lavori</div><div class="v">${fmtDshort(calc.inizio)}</div></div>
        <div class="kpi"><div class="k">Fine prevista</div><div class="v ${sc ? (sc.stato === "ok" ? "good" : "bad") : ""}">${fmtDshort(calc.fine)}</div></div>
        <div class="kpi"><div class="k">Scadenza contrattuale</div><div class="v accent">${sc ? fmtDshort(sc.scadenza) : "—"}</div></div>
        <div class="kpi"><div class="k">${sc && sc.margine_giorni < 0 ? "Ritardo" : "Margine"}</div><div class="v ${sc ? (sc.stato === "ok" ? "good" : "bad") : ""}">${sc ? `${Math.abs(sc.margine_giorni)} gg` : "—"}</div></div>
        <div class="kpi"><div class="k">Lavorazioni</div><div class="v">${prog.piano.attivita.length}</div></div>
        <div class="kpi"><div class="k">Picco persone</div><div class="v">${picco}</div></div>`
    : html`<div class="kpi"><div class="k">Documenti</div><div class="v">${documenti.length}</div></div>
        <div class="kpi"><div class="k">Analizzati</div><div class="v good">${documenti.filter((d) => d.stato === "analizzato").length}</div></div>
        <div class="kpi"><div class="k">Programma lavori</div><div class="v accent">${documenti.some((d) => d.stato === "analizzato") ? "Da generare" : "In attesa dei documenti"}</div></div>`;
  return html`<section class="dark">
    <div class="row">
      <div class="tabs" role="tablist">${SEZIONI.map((s) => html`<button class="tab ${tab === s.id ? "on" : ""}" role="tab" aria-selected="${tab === s.id}" data-tab="${s.id}">${s.nome}</button>`)}</div>
      <span class="eyebrow glow">${c.committente || "Commessa"}</span>
    </div>
    <h1 class="heading-xl" style="color:#fff;margin-top:var(--space-4)">${c.nome}</h1>
    ${c.luogo ? html`<div style="color:var(--text-on-dark);font-size:14px">${c.luogo}</div>` : ""}
    <div class="kpis">${kpis}</div>
  </section>`;
}

function schedulePoll(fn, ms = 4000) {
  stopPoll();
  state.poll = setTimeout(fn, ms);
}

// --- Documenti -------------------------------------------------------------

function tagStato(d) {
  if (d.stato === "analizzato") return html`<span class="tag ok"><span class="dot"></span>Analizzato</span>`;
  if (d.stato === "in_analisi") return html`<span class="tag info"><span class="spin"></span>In analisi</span>`;
  if (d.stato === "errore") return html`<span class="tag err"><span class="dot"></span>Errore</span>`;
  return html`<span class="tag neutral"><span class="dot"></span>Da analizzare</span>`;
}

function sezioneDocumenti(sec, ctx) {
  let tipo = sessionStorage.getItem("tipoCaricamento") || "contratto";
  const { c, documenti } = ctx;
  const mancanti = ["contratto", "cme"].filter((t) => !documenti.some((d) => d.tipo === t));
  sec.innerHTML = String(html`<div class="grid-2" style="align-items:start">
    <div class="card top">
      <div class="card-head"><h2 class="card-title">Carica documenti</h2><span class="caption">PDF, Excel o immagini</span></div>
      <div class="label" style="margin-bottom:var(--space-2)">Tipo di documento</div>
      <div class="chips" id="tipi">${TIPI.map((t) => html`<button class="chip ${t.id === tipo ? "on" : ""}" data-tipo="${t.id}">${t.nome}</button>`)}</div>
      <label class="drop" id="drop" style="display:block;margin-top:var(--space-4)">
        ${raw(I.upload)}
        <div style="margin-top:var(--space-2)"><b>Trascina qui i file</b> oppure clicca per sceglierli</div>
        <div class="caption" style="margin-top:4px">Più file insieme vanno tutti nel tipo selezionato. I DWG vanno esportati in PDF.</div>
        <input type="file" id="file" multiple accept=".pdf,.xlsx,.xlsm,.png,.jpg,.jpeg,.webp" hidden>
      </label>
      <div id="upload-status" class="caption" style="margin-top:var(--space-3)"></div>
    </div>
    <div class="card">
      <div class="card-head"><h2 class="card-title">Cosa serve per un buon programma</h2></div>
      <ul class="plain">
        <li><b>Contratto</b>: date, durata, scadenze e penali.</li>
        <li><b>CME</b>: le voci diventano le lavorazioni (meglio in Excel se ce l'hai).</li>
        <li><b>Capitolato</b>: materiali e prescrizioni esecutive.</li>
        <li><b>Tavole</b>: piante, sezioni e particolari per fasi e sequenze.</li>
        <li><b>Rese e squadre</b> (facoltativo): le rese della tua impresa rendono le durate più realistiche.</li>
      </ul>
      ${mancanti.length ? html`<div class="note info" style="margin-top:var(--space-4)">${raw(I.info)}<div>Mancano ancora: ${mancanti.map(nomeTipo).join(" e ")}.</div></div>` : ""}
    </div>
  </div>
  <div class="card" style="margin-top:var(--space-5)">
    <div class="card-head"><h2 class="card-title">Documenti della commessa</h2><span class="caption">${documenti.length} file</span></div>
    ${documenti.length ? html`<div class="table-wrap"><table class="t">
      <thead><tr><th>File</th><th>Tipo</th><th>Pagine</th><th>Peso</th><th>Stato</th><th></th></tr></thead>
      <tbody>${documenti.map((d) => html`<tr>
        <td><a href="/api/documenti/${d.id}/file" target="_blank" rel="noopener">${d.filename}</a>
          ${d.stato === "errore" ? html`<div class="caption" style="color:var(--danger)">${d.errore}</div>` : ""}</td>
        <td class="nowrap">${nomeTipo(d.tipo)}</td>
        <td class="num">${d.pagine}</td><td class="num">${fmtSize(d.size)}</td>
        <td>${tagStato(d)}</td>
        <td class="nowrap" style="text-align:right">
          ${d.stato !== "in_analisi" ? html`<button class="btn btn-icon" data-analizza="${d.id}" title="${d.stato === "analizzato" ? "Rianalizza" : "Analizza"}" aria-label="Analizza">${raw(I.refresh)}</button>` : ""}
          <button class="btn btn-icon" data-elimina="${d.id}" title="Elimina" aria-label="Elimina">${raw(I.trash)}</button>
        </td></tr>`)}</tbody></table></div>`
      : html`<div class="empty">Nessun documento caricato. Inizia dal contratto.</div>`}
  </div>`);

  $$("#tipi .chip").forEach((b) => (b.onclick = () => {
    tipo = b.dataset.tipo; sessionStorage.setItem("tipoCaricamento", tipo);
    $$("#tipi .chip").forEach((x) => x.classList.toggle("on", x === b));
  }));
  const input = $("#file"), drop = $("#drop");
  input.onchange = () => carica([...input.files]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); carica([...e.dataTransfer.files]); };

  async function carica(files) {
    if (!files.length) return;
    const st = $("#upload-status");
    let ok = 0;
    for (const [k, f] of files.entries()) {
      st.textContent = `Caricamento ${k + 1} di ${files.length}: ${f.name}…`;
      const fd = new FormData(); fd.append("tipo", tipo); fd.append("file", f);
      try { await api("POST", `/api/commesse/${c.id}/documenti`, fd, true); ok++; }
      catch (e) { toast(`${f.name}: ${e.message}`, true); }
    }
    st.textContent = "";
    if (ok) toast(ok === 1 ? "Documento caricato." : `${ok} documenti caricati.`);
    render();
  }

  $$("[data-analizza]").forEach((b) => (b.onclick = () => guarded(async () => { await api("POST", `/api/documenti/${b.dataset.analizza}/analizza`); render(); })));
  $$("[data-elimina]").forEach((b) => (b.onclick = () => {
    const d = documenti.find((x) => x.id == b.dataset.elimina);
    if (confirm(`Eliminare «${d.filename}»?`)) guarded(async () => { await api("DELETE", `/api/documenti/${d.id}`); render(); });
  }));

  if (documenti.some((d) => d.stato === "in_analisi")) schedulePoll(render);
}

// --- Dati estratti ---------------------------------------------------------

async function sezioneDati(sec, ctx) {
  const analizzati = ctx.documenti.filter((d) => d.stato === "analizzato");
  if (!analizzati.length) {
    sec.innerHTML = String(html`<div class="card empty"><div class="heading-md">Ancora niente da mostrare</div>
      <p>Quando Claude avrà letto i documenti, qui trovi date, voci di computo, materiali e tavole.</p><a href="#/c/${ctx.c.id}/documenti">Vai ai documenti →</a></div>`);
    if (ctx.documenti.some((d) => d.stato === "in_analisi")) schedulePoll(render);
    return;
  }
  const full = await Promise.all(analizzati.map((d) => api("GET", `/api/documenti/${d.id}`)));
  const ordine = ["contratto", "cme", "capitolato", "tavola", "rese", "altro"];
  full.sort((a, b) => ordine.indexOf(a.tipo) - ordine.indexOf(b.tipo));
  sec.innerHTML = String(html`<div class="stack">${full.map(datiDocumento)}</div>`);
  $$("[data-filtro-cme]").forEach((inp) => (inp.oninput = () => {
    const q = inp.value.toLowerCase();
    $$(`#${inp.dataset.filtroCme} tbody tr`).forEach((tr) => (tr.hidden = q && !tr.textContent.toLowerCase().includes(q)));
  }));
}

function pg(p) { return p ? html`<span class="caption">p. ${p}</span>` : ""; }

function datiDocumento(d) {
  const e = d.estratto || {};
  const head = html`<div class="card-head"><h2 class="card-title">${nomeTipo(d.tipo)} · ${d.filename}</h2><a href="/api/documenti/${d.id}/file" target="_blank" rel="noopener">Apri il file →</a></div>`;
  if (d.tipo === "contratto") {
    const tg = { naturali_consecutivi: "giorni naturali e consecutivi", lavorativi: "giorni lavorativi", non_specificato: "giorni (tipo non specificato)" }[e.tipo_giorni] || "giorni";
    return html`<div class="card top">${head}
      ${e.sintesi ? html`<p style="margin-top:0">${e.sintesi}</p>` : ""}
      <div class="form-grid" style="margin-bottom:var(--space-4)">
        ${[["Oggetto", e.oggetto], ["Committente", e.committente], ["Appaltatore", e.appaltatore], ["Importo", fmtEur(e.importo_contrattuale)],
          ["Consegna lavori", fmtD(e.data_consegna_lavori)], ["Durata", e.durata_giorni ? `${e.durata_giorni} ${tg}` : "—"],
          ["Ultimazione", fmtD(e.data_ultimazione)], ["Orario di lavoro", e.orario_lavoro || "—"]]
          .map(([k, v]) => html`<div><div class="label">${k}</div><div>${v || "—"}</div></div>`)}
      </div>
      ${e.scadenze && e.scadenze.length ? html`<div class="label" style="margin:var(--space-4) 0 var(--space-2)">Scadenze</div><div class="table-wrap"><table class="t">
        <thead><tr><th>Scadenza</th><th>Data</th><th>Giorni dalla consegna</th><th>Penale</th><th></th></tr></thead>
        <tbody>${e.scadenze.map((s) => html`<tr><td>${s.descrizione}</td><td class="nowrap">${fmtD(s.data)}</td><td class="num">${s.giorni_dalla_consegna || "—"}</td><td>${s.penale || "—"}</td><td>${pg(s.pagina)}</td></tr>`)}</tbody></table></div>` : ""}
      ${listaPunti("Penali", (e.penali || []).map((p) => [p.importo ? `${p.descrizione} (${p.importo})` : p.descrizione, p.pagina]))}
      ${listaPunti("Vincoli esecutivi", (e.vincoli_esecutivi || []).map((v) => [v.descrizione, v.pagina]))}
      ${e.dati_mancanti && e.dati_mancanti.length ? html`<div class="note warn" style="margin-top:var(--space-4)">${raw(I.alert)}<div><b>Dati non presenti nel contratto</b><ul class="plain">${e.dati_mancanti.map((x) => html`<li>${x}</li>`)}</ul></div></div>` : ""}
    </div>`;
  }
  if (d.tipo === "cme") {
    const voci = e.voci || [];
    const tot = voci.reduce((s, v) => s + (Number(v.importo) || 0), 0);
    const tid = `cme-${d.id}`;
    return html`<div class="card top">${head}
      <div style="display:flex;gap:var(--space-5);flex-wrap:wrap;align-items:center;margin-bottom:var(--space-3)">
        <div><div class="label">Voci</div><div class="metric">${voci.length}</div></div>
        <div><div class="label">Totale voci</div><div class="metric">${fmtEur(tot)}</div></div>
        ${e.totale_lavori ? html`<div><div class="label">Totale dichiarato</div><div class="metric">${fmtEur(e.totale_lavori)}</div></div>` : ""}
        <input class="input" style="max-width:280px;margin-left:auto" placeholder="Cerca tra le voci" data-filtro-cme="${tid}">
      </div>
      <div class="table-wrap" style="max-height:480px"><table class="t" id="${tid}">
        <thead><tr><th>Codice</th><th>Descrizione</th><th>Categoria</th><th>UM</th><th class="num">Quantità</th><th class="num">Importo</th><th></th></tr></thead>
        <tbody>${voci.map((v) => html`<tr><td class="nowrap">${v.codice}</td><td>${v.descrizione}</td><td>${v.categoria}</td><td>${v.um}</td><td class="num">${fmtN(v.quantita)}</td><td class="num">${v.importo ? fmtEur(v.importo) : ""}</td><td>${pg(v.pagina)}</td></tr>`)}</tbody>
      </table></div></div>`;
  }
  if (d.tipo === "capitolato") {
    return html`<div class="card top">${head}
      ${e.sintesi ? html`<p style="margin-top:0">${e.sintesi}</p>` : ""}
      ${(e.materiali || []).length ? html`<div class="label" style="margin-bottom:var(--space-2)">Materiali</div><div class="table-wrap" style="max-height:380px"><table class="t">
        <thead><tr><th>Lavorazione</th><th>Materiale</th><th>Specifiche</th><th></th></tr></thead>
        <tbody>${e.materiali.map((m) => html`<tr><td>${m.lavorazione}</td><td>${m.materiale}</td><td>${m.specifiche}</td><td>${pg(m.pagina)}</td></tr>`)}</tbody></table></div>` : ""}
      ${listaPunti("Prescrizioni esecutive", (e.prescrizioni || []).map((p) => [`${p.lavorazione ? p.lavorazione + ": " : ""}${p.prescrizione}`, p.pagina]))}
      ${listaPunti("Prove e collaudi", (e.prove_collaudi || []).map((p) => [p.descrizione, p.pagina]))}
    </div>`;
  }
  if (d.tipo === "tavola") {
    return html`<div class="card top">${head}<div class="grid-3">${(e.tavole || []).map((t) => html`<div class="card" style="box-shadow:none">
      <div class="label">${t.numero || "Tavola"} · ${t.tipo}${t.scala ? ` · ${t.scala}` : ""} ${t.pagina ? `· p. ${t.pagina}` : ""}</div>
      <div style="font-weight:700;color:var(--graphite);margin:4px 0">${t.titolo}</div>
      <div style="font-size:14px">${t.descrizione}</div>
      ${t.elementi_costruttivi.length ? html`<div class="chips" style="margin-top:var(--space-2)">${t.elementi_costruttivi.slice(0, 12).map((x) => html`<span class="tag neutral">${x}</span>`)}</div>` : ""}
      ${t.quantita_rilevate.length ? html`<ul class="plain caption" style="margin-top:var(--space-2)">${t.quantita_rilevate.map((q) => html`<li>${q.elemento}: ${fmtN(q.valore)} ${q.um}</li>`)}</ul>` : ""}
      ${t.note_esecutive.length ? html`<ul class="plain" style="margin-top:var(--space-2);font-size:13px">${t.note_esecutive.map((x) => html`<li>${x}</li>`)}</ul>` : ""}
    </div>`)}</div></div>`;
  }
  return html`<div class="card top">${head}${e.sintesi ? html`<p style="margin-top:0">${e.sintesi}</p>` : ""}
    ${listaPunti("Elementi rilevanti", (e.elementi_rilevanti || []).map((x) => [`${x.titolo}: ${x.contenuto}`, x.pagina]))}</div>`;
}

function listaPunti(titolo, righe) {
  if (!righe.length) return "";
  return html`<div class="label" style="margin:var(--space-4) 0 var(--space-2)">${titolo}</div>
    <ul class="plain">${righe.map(([t, p]) => html`<li>${t} ${pg(p)}</li>`)}</ul>`;
}

// --- Programma lavori ------------------------------------------------------

function formParametri(p = {}) {
  return html`<div class="form-grid">
      <label class="field"><span>Data di inizio lavori</span><input class="input" type="date" name="data_inizio" value="${p.data_inizio || ""}">
        <span class="caption">Vuota: si usa la consegna lavori del contratto.</span></label>
    </div>
    <div class="chips" style="flex-direction:column;align-items:flex-start;gap:var(--space-2)">
      <label class="check"><input type="checkbox" name="lavora_sabato" ${p.lavora_sabato ? "checked" : ""}> Si lavora anche il sabato</label>
      <label class="check"><input type="checkbox" name="chiusura_agosto" ${p.chiusura_agosto !== false ? "checked" : ""}> Chiusura estiva (8–21 agosto)</label>
      <label class="check"><input type="checkbox" name="chiusura_natale" ${p.chiusura_natale !== false ? "checked" : ""}> Chiusura natalizia (24 dicembre – 6 gennaio)</label>
    </div>`;
}

function leggiParametri(form, conNote) {
  const fd = new FormData(form);
  const p = {
    lavora_sabato: !!fd.get("lavora_sabato"),
    chiusura_agosto: !!fd.get("chiusura_agosto"),
    chiusura_natale: !!fd.get("chiusura_natale"),
  };
  if (fd.get("data_inizio")) p.data_inizio = fd.get("data_inizio");
  if (conNote) p.note = fd.get("note") || "";
  return p;
}

function sezioneProgramma(sec, ctx) {
  const { c, ultimo, prog, documenti } = ctx;
  const analizzati = documenti.filter((d) => d.stato === "analizzato");

  if (ultimo && ultimo.stato === "in_generazione") {
    const min = Math.max(0, Math.round((Date.now() - new Date(ultimo.created_at)) / 60000));
    sec.innerHTML = String(html`<div class="card top"><div class="card-head"><h2 class="card-title">Claude sta costruendo il programma lavori</h2><span class="tag info"><span class="spin"></span>In corso da ${min} min</span></div>
      <p style="margin:0" class="muted">Legge i dati di ${analizzati.length} documenti, definisce fasi e lavorazioni, squadre, mezzi e materiali, poi calcola le date sul calendario di cantiere.
      Per una commessa grande può richiedere 5–15 minuti. Puoi lasciare la pagina: il lavoro continua.</p></div>`);
    schedulePoll(render, 6000);
    return;
  }

  if (!prog) {
    const errore = ultimo && ultimo.stato === "errore" ? html`<div class="note err" style="margin-bottom:var(--space-4)">${raw(I.alert)}<div><b>L'ultima generazione non è riuscita.</b> ${ultimo.errore}</div></div>` : "";
    sec.innerHTML = String(html`<div class="grid-2" style="align-items:start"><form class="card top" id="gen-form">
      <div class="card-head"><h2 class="card-title">Genera il programma lavori</h2></div>
      ${errore}
      ${!analizzati.length ? html`<div class="note warn" style="margin-bottom:var(--space-4)">${raw(I.alert)}<div>Prima carica e analizza almeno contratto e CME.</div></div>` : ""}
      <div class="stack" style="gap:var(--space-4)">
        ${formParametri(ultimo ? ultimo.parametri : {})}
        <label class="field"><span>Indicazioni per Claude (facoltative)</span><textarea class="input" name="note" placeholder="Es. disponibili 2 squadre di carpentieri; la gru arriva dalla 3ª settimana; il getto dei solai si fa solo il martedì">${ultimo ? ultimo.parametri.note || "" : ""}</textarea></label>
        <div><button class="btn btn-primary" type="submit" ${!analizzati.length || !state.me.ai ? "disabled" : ""}>${raw(I.spark)} Genera programma</button></div>
        ${!state.me.ai ? html`<div class="caption">Serve la chiave ${state.me.chiave_ai || "API"} su Railway.</div>` : ""}
      </div></form>
      <div class="card"><div class="card-head"><h2 class="card-title">Come funziona</h2></div><ul class="plain">
        <li>Claude trasforma le voci di CME in lavorazioni di dettaglio, raggruppate per fasi.</li>
        <li>Per ogni lavorazione stima squadra, mezzi e materiali, con le specifiche del capitolato.</li>
        <li>Le durate vengono dalle quantità e dalle rese; le date le calcola il software sul calendario di cantiere (festività e chiusure comprese).</li>
        <li>Le scadenze del contratto diventano milestone: vedi subito se sei nei tempi.</li>
        <li>Poi puoi modificare ogni lavorazione: le date si ricalcolano da sole.</li>
      </ul><div class="note info" style="margin-top:var(--space-4)">${raw(I.info)}<div>È una bozza ragionata: va verificata dal tecnico responsabile, soprattutto su rese e squadre.</div></div></div></div>`);
    $("#gen-form").onsubmit = (e) => {
      e.preventDefault();
      guarded(async () => { await api("POST", `/api/commesse/${c.id}/programmi`, leggiParametri(e.target, true)); render(); });
    };
    return;
  }

  renderPiano(sec, ctx);
}

function renderPiano(sec, ctx) {
  const { c, prog } = ctx;
  const piano = prog.piano, calc = piano.calcolo;
  const avvisi = [...(piano.avvisi || []), ...(calc.avvisi || [])];
  const msLate = piano.milestones.filter((m) => m.stato === "in_ritardo");
  sec.innerHTML = String(html`<div class="stack">
    <div class="card top">
      <div class="card-head" style="flex-wrap:wrap">
        <h2 class="card-title">Cronoprogramma</h2>
        <div class="gantt-tools no-print">
          <div class="chips" id="zoom">${[["giorni", "Giorni"], ["settimane", "Settimane"], ["mesi", "Mesi"]].map(([z, n]) => html`<button class="chip ${zoom() === z ? "on" : ""}" data-zoom="${z}">${n}</button>`)}</div>
          <button class="btn btn-soft" id="add-att">${raw(I.plus)} Lavorazione</button>
          <button class="btn btn-soft" id="calendario">${raw(I.calendar)} Calendario</button>
          <a class="btn btn-soft" href="/api/programmi/${prog.id}/export.xlsx">${raw(I.download)} Excel</a>
          <a class="btn btn-soft" href="/api/programmi/${prog.id}/export.xml" title="XML da aprire con Microsoft Project">${raw(I.download)} MS Project</a>
          <button class="btn btn-soft" id="stampa">${raw(I.print)} Stampa</button>
          <button class="btn btn-soft" id="rigenera">${raw(I.spark)} Rigenera</button>
        </div>
      </div>
      <div class="legend" style="margin-bottom:var(--space-3)">
        <span><i style="background:var(--orange)"></i>Lavorazione critica (nessun margine)</span>
        <span><i style="background:var(--info)"></i>Lavorazione con margine</span>
        <span><i style="background:var(--graphite);height:5px"></i>Fase</span>
        <span><i class="dia"></i>Scadenza contrattuale</span>
        <span><i style="background:var(--danger);width:2px;height:12px;border-radius:0"></i>Oggi</span>
      </div>
      <div class="gantt" id="gantt"></div>
      <div class="caption" style="margin-top:var(--space-2)">Clicca una lavorazione per modificarla: le date si ricalcolano. Aggiornato ${new Date(prog.updated_at).toLocaleString("it-IT")}.</div>
    </div>
    ${msLate.length || (calc.scadenza_finale && calc.scadenza_finale.stato === "in_ritardo") ? html`<div class="note err">${raw(I.alert)}<div><b>Il programma non rispetta tutte le scadenze del contratto.</b>
      ${calc.scadenza_finale && calc.scadenza_finale.stato === "in_ritardo" ? html` Fine prevista ${fmtD(calc.fine)}, ${-calc.scadenza_finale.margine_giorni} giorni oltre l'ultimazione contrattuale (${fmtD(calc.scadenza_finale.scadenza)}).` : ""}
      ${msLate.map((m) => html` «${m.nome}»: ${-m.margine_giorni} giorni di ritardo.`)} Aumenta le squadre o le sovrapposizioni sulle lavorazioni critiche.</div></div>` : ""}
    <div class="grid-2" style="align-items:start">
      <div class="card"><div class="card-head"><h2 class="card-title">Scadenze contrattuali</h2></div>
        ${piano.milestones.length ? html`<div class="table-wrap"><table class="t"><thead><tr><th>Milestone</th><th>Scadenza</th><th>Fine prevista</th><th>Esito</th></tr></thead><tbody>
          ${piano.milestones.map((m) => html`<tr><td>${m.nome}</td><td class="nowrap">${fmtD(m.data)}</td><td class="nowrap">${fmtD(m.fine_prevista)}</td>
            <td class="nowrap">${m.stato === "ok" ? html`<span class="tag ok"><span class="dot"></span>${m.margine_giorni} gg di margine</span>` : m.stato === "in_ritardo" ? html`<span class="tag err"><span class="dot"></span>${-m.margine_giorni} gg di ritardo</span>` : html`<span class="tag neutral">Senza data</span>`}</td></tr>`)}
          </tbody></table></div>` : html`<p class="muted" style="margin:0">Nessuna scadenza intermedia nel contratto.</p>`}
      </div>
      <div class="card"><div class="card-head"><h2 class="card-title">Persone in cantiere</h2><span class="caption">picco settimanale</span></div>
        <div id="hist"></div><div class="caption">Passa sulle barre per vedere picco e media della settimana.</div></div>
    </div>
    <div class="grid-2" style="align-items:start">
      <div class="card"><div class="card-head"><h2 class="card-title">Ipotesi adottate</h2></div>${(piano.ipotesi || []).length ? html`<ul class="plain">${piano.ipotesi.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="muted" style="margin:0">Nessuna.</p>`}</div>
      <div class="card"><div class="card-head"><h2 class="card-title">Da verificare</h2></div>${avvisi.length ? html`<ul class="plain">${avvisi.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="muted" style="margin:0">Niente da segnalare. Bel lavoro.</p>`}</div>
    </div>
  </div>`);

  drawGantt($("#gantt"), piano, (id) => editAttivita(prog, id));
  drawHist($("#hist"), calc.risorse);
  $$("#zoom .chip").forEach((b) => (b.onclick = () => { localStorage.setItem("zoom", b.dataset.zoom); renderPiano(sec, ctx); }));
  $("#add-att").onclick = () => editAttivita(prog, null);
  $("#stampa").onclick = () => window.print();
  $("#calendario").onclick = () => editCalendario(prog);
  $("#rigenera").onclick = () => rigenera(c, prog);
}

const zoom = () => localStorage.getItem("zoom") || "settimane";

function rigenera(c, prog) {
  drawer("Rigenera il programma", html`
    <div class="note warn">${raw(I.alert)}<div>Claude crea un nuovo programma dai documenti: le modifiche fatte a mano su quello attuale non vengono riportate.</div></div>
    ${formParametri(prog.parametri)}
    <label class="field"><span>Indicazioni per Claude</span><textarea class="input" name="note">${prog.parametri.note || ""}</textarea></label>`,
    html`<button class="btn" data-close>Annulla</button><button class="btn btn-primary" id="go">${raw(I.spark)} Rigenera</button>`,
    (w) => ($("#go", w).onclick = () => guarded(async () => {
      await api("POST", `/api/commesse/${c.id}/programmi`, leggiParametri($("#drawer-form", w), true));
      closeDrawer(); render();
    })));
}

function editCalendario(prog) {
  drawer("Calendario di cantiere", html`<p class="muted" style="margin:0">Cambia data di inizio, sabati e chiusure: le date vengono ricalcolate subito, senza rigenerare le lavorazioni.</p>${formParametri(prog.parametri)}`,
    html`<button class="btn" data-close>Annulla</button><button class="btn btn-primary" id="go">Ricalcola date</button>`,
    (w) => ($("#go", w).onclick = () => guarded(async () => {
      const p = { ...leggiParametri($("#drawer-form", w), false), note: prog.parametri.note || "" };
      await api("PUT", `/api/programmi/${prog.id}/parametri`, p);
      closeDrawer(); toast("Date ricalcolate."); render();
    })));
}

// Gantt -----------------------------------------------------------------------

const PX = { giorni: 22, settimane: 6, mesi: 2 };
const ROW = 34;

function drawGantt(el, piano, onClick) {
  const calc = piano.calcolo;
  const px = PX[zoom()];
  const date = [calc.inizio, calc.fine, ...piano.milestones.map((m) => m.data).filter(Boolean)];
  if (calc.scadenza_finale) date.push(calc.scadenza_finale.scadenza);
  const min = date.map(parseD).reduce((a, b) => (a < b ? a : b));
  const max = date.map(parseD).reduce((a, b) => (a > b ? a : b));
  let start = addDays(min, -((min.getUTCDay() + 6) % 7) - 7);
  const end = addDays(max, 21);
  const days = diffDays(start, end);
  const W = days * px;
  const x = (s) => diffDays(start, parseD(s)) * px;

  // righe: fase, poi le sue attività in ordine di inizio
  const righe = [];
  const usate = new Set();
  for (const f of piano.fasi) {
    const figlie = piano.attivita.filter((a) => a.fase === f.codice).sort((a, b) => a.inizio.localeCompare(b.inizio) || a.id.localeCompare(b.id));
    if (!figlie.length) continue;
    righe.push({ fase: f, figlie });
    figlie.forEach((a) => { righe.push({ a }); usate.add(a.id); });
  }
  const altre = piano.attivita.filter((a) => !usate.has(a.id));
  if (altre.length) {
    righe.push({ fase: { codice: "", nome: "Altre lavorazioni", inizio: altre.reduce((m, a) => (a.inizio < m ? a.inizio : m), altre[0].inizio), fine: altre.reduce((m, a) => (a.fine > m ? a.fine : m), altre[0].fine) } });
    altre.forEach((a) => righe.push({ a }));
  }
  const rowOf = {};
  righe.forEach((r, i) => r.a && (rowOf[r.a.id] = i));

  // scala: mesi e settimane
  let mesi = "", sett = "", grid = "", off = "";
  for (let d = new Date(start); d < end; d = addDays(d, 1)) {
    const dx = diffDays(start, d) * px;
    if (d.getUTCDate() === 1 || +d === +start) {
      const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
      const w = Math.min(diffDays(d, next), diffDays(d, end)) * px;
      mesi += `<div class="g-month" style="left:${dx}px;width:${w}px">${w > 40 ? MESI_LUNGHI[d.getUTCMonth()] + " " + d.getUTCFullYear() : w > 18 ? MESI[d.getUTCMonth()] : ""}</div>`;
      if (zoom() === "mesi") grid += `<div class="g-grid" style="left:${dx}px"></div>`;
    }
    if (d.getUTCDay() === 1 && zoom() !== "mesi") {
      sett += `<div class="g-week" style="left:${dx}px;width:${7 * px}px">${zoom() === "giorni" ? `${d.getUTCDate()}/${d.getUTCMonth() + 1}` : d.getUTCDate()}</div>`;
      grid += `<div class="g-grid" style="left:${dx}px"></div>`;
    }
    if (zoom() === "giorni" && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) off += `<div class="g-off" style="left:${dx}px;width:${px}px"></div>`;
  }
  const H = righe.length * ROW;

  // barre
  const rows = righe.map((r) => {
    if (r.fase) {
      const f = r.fase;
      const bar = f.inizio ? `<div class="g-bar fase" style="left:${x(f.inizio)}px;width:${Math.max(px, x(f.fine) - x(f.inizio) + px)}px"></div>` : "";
      return `<div class="g-row fase"><div class="g-left"><span>${esc(f.codice)}</span><span title="${esc(f.nome)}">${esc(f.nome)}</span><span></span><span>${fmtDyy(f.inizio)}</span><span>${fmtDyy(f.fine)}</span><span></span></div><div class="g-right" style="width:${W}px">${bar}</div></div>`;
    }
    const a = r.a;
    const left = x(a.inizio), w = Math.max(px * 0.8, x(a.fine) - left + px);
    const label = zoom() !== "mesi" || w > 60 ? `<div class="g-bar-label" style="left:${left + w + 6}px">${esc(a.persone ? a.persone + " pers." : "")}</div>` : "";
    return `<div class="g-row att" data-id="${esc(a.id)}" tabindex="0"><div class="g-left"><span>${esc(a.id)}</span><span title="${esc(a.nome)}">${esc(a.nome)}</span><span class="n">${a.durata_giorni}</span><span>${fmtDyy(a.inizio)}</span><span>${fmtDyy(a.fine)}</span><span class="n">${a.persone || ""}</span></div>`
      + `<div class="g-right" style="width:${W}px"><div class="g-bar ${a.critica ? "crit" : ""}" data-id="${esc(a.id)}" style="left:${left}px;width:${w}px"></div>${label}</div></div>`;
  }).join("");

  // legami (solo fine-inizio e inizio-inizio, per leggibilità)
  let links = "";
  const nLink = piano.attivita.reduce((n, a) => n + a.predecessori.length, 0);
  if (nLink <= 600) {
    for (const a of piano.attivita) {
      for (const p of a.predecessori) {
        const pa = piano.attivita.find((z) => z.id === p.id);
        if (!pa || rowOf[a.id] === undefined || rowOf[pa.id] === undefined) continue;
        const y1 = rowOf[pa.id] * ROW + ROW / 2, y2 = rowOf[a.id] * ROW + ROW / 2;
        const x1 = p.tipo === "SS" ? x(pa.inizio) : x(pa.fine) + px;
        const x2 = x(a.inizio);
        const mid = Math.max(x1 + 4, Math.min(x2 - 4, x1 + 8));
        links += `<path d="M${x1} ${y1} H${mid} V${y2} H${x2}"/>`;
      }
    }
  }

  // linee verticali: oggi, milestone, ultimazione
  let vlines = "";
  const today = isoD(new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())));
  if (parseD(today) >= start && parseD(today) <= end) vlines += `<div class="g-today" style="left:${x(today)}px" title="Oggi"></div>`;
  const ms = [...piano.milestones.filter((m) => m.data)];
  if (calc.scadenza_finale) ms.push({ nome: "Ultimazione lavori (contratto)", data: calc.scadenza_finale.scadenza, stato: calc.scadenza_finale.stato, margine_giorni: calc.scadenza_finale.margine_giorni, fine_prevista: calc.fine });
  ms.forEach((m, k) => (vlines += `<div class="g-ms ${m.stato === "in_ritardo" ? "late" : ""}" data-ms="${k}" style="left:${x(m.data) + px}px"><div class="g-ms-flag"></div></div>`));

  el.innerHTML = `<div class="g-inner" style="width:${520 + W}px">
    <div class="g-head"><div class="g-left"><span>ID</span><span>Lavorazione</span><span class="n" title="Giorni lavorativi">gg</span><span>Inizio</span><span>Fine</span><span class="n" title="Persone">Pers</span></div>
      <div class="g-scale" style="width:${W}px">${mesi}${sett}</div></div>
    <div style="position:relative">
      ${rows}
      <div style="position:absolute;left:520px;top:0;width:${W}px;height:${H}px;pointer-events:none">${grid}${off}
        <svg class="g-links" width="${W}" height="${H}">${links}</svg>${vlines}</div>
    </div></div>`;

  const per = Object.fromEntries(piano.attivita.map((a) => [a.id, a]));
  $$(".g-row.att", el).forEach((r) => {
    r.onclick = () => onClick(r.dataset.id);
    r.onkeydown = (e) => { if (e.key === "Enter") onClick(r.dataset.id); };
  });
  $$(".g-bar[data-id]", el).forEach((b) => {
    b.onmousemove = (e) => showTip(e, tipAttivita(per[b.dataset.id]));
    b.onmouseleave = hideTip;
  });
  $$(".g-ms", el).forEach((m) => {
    const d = ms[m.dataset.ms];
    m.onmousemove = (e) => showTip(e, `<b>${esc(d.nome)}</b><br><span class="tt-k">Scadenza</span> ${fmtD(d.data)}<br>`
      + (d.fine_prevista ? `<span class="tt-k">Fine prevista</span> ${fmtD(d.fine_prevista)}<br>` : "")
      + (d.margine_giorni !== null && d.margine_giorni !== undefined ? (d.margine_giorni >= 0 ? `${d.margine_giorni} giorni di margine` : `${-d.margine_giorni} giorni di ritardo`) : ""));
    m.onmouseleave = hideTip;
  });
  // porta in vista l'inizio lavori
  el.scrollLeft = 0;
}

function tipAttivita(a) {
  const lista = (xs, f) => xs.map(f).join(", ");
  return `<b>${esc(a.id)} · ${esc(a.nome)}</b><br>`
    + `<span class="tt-k">Dal</span> ${fmtD(a.inizio)} <span class="tt-k">al</span> ${fmtD(a.fine)} · ${a.durata_giorni} gg lav.<br>`
    + (a.quantita ? `<span class="tt-k">Quantità</span> ${fmtN(a.quantita)} ${esc(a.um)}${a.resa_giornaliera ? ` · resa ${fmtN(a.resa_giornaliera)}/g` : ""}<br>` : "")
    + (a.persone ? `<span class="tt-k">Squadra</span> ${a.persone} pers.${a.composizione_squadra ? " — " + esc(a.composizione_squadra) : ""}<br>` : "")
    + (a.mezzi.length ? `<span class="tt-k">Mezzi</span> ${esc(lista(a.mezzi, (m) => `${m.quantita}× ${m.nome}`))}<br>` : "")
    + (a.critica ? "Critica: nessun margine" : `Margine ${a.margine_giorni} gg lav.`);
}

let tipEl = null;
function showTip(e, htmlStr) {
  if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "tooltip"; document.body.appendChild(tipEl); }
  tipEl.innerHTML = htmlStr;
  const r = tipEl.getBoundingClientRect();
  let left = e.clientX + 14, top = e.clientY + 14;
  if (left + r.width > innerWidth - 8) left = e.clientX - r.width - 14;
  if (top + r.height > innerHeight - 8) top = e.clientY - r.height - 14;
  tipEl.style.left = left + "px"; tipEl.style.top = top + "px";
}
function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }

// Istogramma persone -----------------------------------------------------------

function drawHist(el, risorse) {
  if (!risorse.length) { el.innerHTML = '<p class="muted">Nessun dato.</p>'; return; }
  const W = 640, H = 180, L = 32, B = 22, T = 8;
  const maxV = Math.max(...risorse.map((r) => r.picco), 1);
  const step = maxV <= 10 ? 2 : maxV <= 25 ? 5 : maxV <= 60 ? 10 : 20;
  const top = Math.ceil(maxV / step) * step;
  const bw = (W - L) / risorse.length;
  const y = (v) => T + (H - T - B) * (1 - v / top);
  let s = "";
  for (let v = 0; v <= top; v += step) s += `<line class="gridline" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  let mese = -1;
  risorse.forEach((r, i) => {
    const bx = L + i * bw + Math.min(2, bw * 0.15), w = Math.max(1, bw - Math.min(4, bw * 0.3));
    const h = y(0) - y(r.picco);
    const rr = Math.min(4, w / 2, h);
    // barra con angoli superiori arrotondati, ancorata alla base
    s += `<path class="bar" data-i="${i}" d="M${bx} ${y(0)} V${y(r.picco) + rr} Q${bx} ${y(r.picco)} ${bx + rr} ${y(r.picco)} H${bx + w - rr} Q${bx + w} ${y(r.picco)} ${bx + w} ${y(r.picco) + rr} V${y(0)} Z"/>`;
    const m = parseD(r.settimana).getUTCMonth();
    if (m !== mese) { mese = m; s += `<text class="axis" x="${bx}" y="${H - 6}">${MESI[m]}</text>`; }
  });
  el.innerHTML = `<svg class="hist" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Persone in cantiere per settimana">${s}</svg>`;
  $$(".bar", el).forEach((b) => {
    const r = risorse[b.dataset.i];
    b.onmousemove = (e) => showTip(e, `<b>Settimana dal ${fmtD(r.settimana)}</b><br><span class="tt-k">Picco</span> ${r.picco} persone<br><span class="tt-k">Media</span> ${fmtN(r.media, 1)} persone`);
    b.onmouseleave = hideTip;
  });
}

// Modifica attività --------------------------------------------------------------

function nuovoId(piano) {
  const nums = piano.attivita.map((a) => parseInt(String(a.id).replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
  const n = (nums.length ? Math.max(...nums) : 0) + 10;
  return "A" + String(n).padStart(3, "0");
}

function editAttivita(prog, id) {
  const piano = prog.piano;
  const nuovo = !id;
  const a = nuovo
    ? { id: nuovoId(piano), fase: piano.fasi[0] ? piano.fasi[0].codice : "", nome: "", descrizione: "", voci_cme: [], quantita: 0, um: "", resa_giornaliera: 0, durata_giorni: 1, persone: 2, composizione_squadra: "", mezzi: [], materiali: [], predecessori: [], note: "" }
    : piano.attivita.find((x) => x.id === id);
  const altri = piano.attivita.filter((x) => x.id !== a.id);
  const optAtt = (sel) => altri.map((x) => html`<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${x.id} · ${x.nome}</option>`);

  const rigaMezzo = (m = { nome: "", quantita: 1 }) => html`<div class="r" style="grid-template-columns:1fr 80px 36px" data-row="mezzo">
    <input class="input" name="m_nome" value="${m.nome}" placeholder="Es. escavatore cingolato 20 t"><input class="input" name="m_q" type="number" min="0" value="${m.quantita}">
    <button type="button" class="btn btn-icon" data-del aria-label="Rimuovi">${raw(I.x)}</button></div>`;
  const rigaMat = (m = { nome: "", quantita: 0, um: "", specifica: "" }) => html`<div class="r" style="grid-template-columns:1.3fr 80px 60px 1fr 36px" data-row="mat">
    <input class="input" name="t_nome" value="${m.nome}" placeholder="Materiale"><input class="input" name="t_q" type="number" step="any" value="${m.quantita}">
    <input class="input" name="t_um" value="${m.um}" placeholder="UM"><input class="input" name="t_spec" value="${m.specifica}" placeholder="Specifica">
    <button type="button" class="btn btn-icon" data-del aria-label="Rimuovi">${raw(I.x)}</button></div>`;
  const rigaPred = (p = { id: "", tipo: "FS", ritardo_giorni: 0 }) => html`<div class="r" style="grid-template-columns:1fr 70px 80px 36px" data-row="pred">
    <select class="input" name="p_id"><option value="">Scegli…</option>${optAtt(p.id)}</select>
    <select class="input" name="p_tipo">${["FS", "SS", "FF"].map((t) => html`<option ${t === p.tipo ? "selected" : ""}>${t}</option>`)}</select>
    <input class="input" name="p_lag" type="number" value="${p.ritardo_giorni}" title="Ritardo in giorni lavorativi">
    <button type="button" class="btn btn-icon" data-del aria-label="Rimuovi">${raw(I.x)}</button></div>`;

  drawer(nuovo ? "Nuova lavorazione" : `Lavorazione ${a.id}`, html`
    ${!nuovo ? html`<div class="note ${a.critica ? "warn" : "info"}">${raw(a.critica ? I.alert : I.info)}<div>Dal ${fmtD(a.inizio)} al ${fmtD(a.fine)}. ${a.critica ? "È sul percorso critico: ogni giorno in più sposta la fine lavori." : `Margine di ${a.margine_giorni} giorni lavorativi.`}</div></div>` : ""}
    <div class="form-grid" style="grid-template-columns:110px 1fr">
      <label class="field"><span>Codice</span><input class="input" name="id" value="${a.id}" required maxlength="20"></label>
      <label class="field"><span>Fase</span><select class="input" name="fase">${piano.fasi.map((f) => html`<option value="${f.codice}" ${f.codice === a.fase ? "selected" : ""}>${f.codice} · ${f.nome}</option>`)}</select></label>
    </div>
    <label class="field"><span>Lavorazione</span><input class="input" name="nome" value="${a.nome}" required></label>
    <label class="field"><span>Descrizione</span><textarea class="input" name="descrizione">${a.descrizione}</textarea></label>
    <div class="form-grid" style="grid-template-columns:repeat(4,1fr)">
      <label class="field"><span>Quantità</span><input class="input" name="quantita" type="number" step="any" min="0" value="${a.quantita}"></label>
      <label class="field"><span>UM</span><input class="input" name="um" value="${a.um}"></label>
      <label class="field"><span>Resa / giorno</span><input class="input" name="resa_giornaliera" type="number" step="any" min="0" value="${a.resa_giornaliera}"></label>
      <label class="field"><span>Giorni lav.</span><input class="input" name="durata_giorni" type="number" min="1" value="${a.durata_giorni}" required></label>
    </div>
    <div class="caption" id="calc-durata"></div>
    <div class="form-grid" style="grid-template-columns:110px 1fr">
      <label class="field"><span>Persone</span><input class="input" name="persone" type="number" min="0" value="${a.persone}"></label>
      <label class="field"><span>Composizione squadra</span><input class="input" name="composizione_squadra" value="${a.composizione_squadra}"></label>
    </div>
    <div><div class="label" style="margin-bottom:6px">Mezzi</div><div class="rows" id="mezzi">${a.mezzi.map(rigaMezzo)}</div><button type="button" class="btn btn-soft" style="margin-top:6px" id="add-mezzo">${raw(I.plus)} Mezzo</button></div>
    <div><div class="label" style="margin-bottom:6px">Materiali</div><div class="rows" id="materiali">${a.materiali.map(rigaMat)}</div><button type="button" class="btn btn-soft" style="margin-top:6px" id="add-mat">${raw(I.plus)} Materiale</button></div>
    <div><div class="label" style="margin-bottom:6px">Predecessori · ritardo in giorni lavorativi</div><div class="rows" id="preds">${a.predecessori.map(rigaPred)}</div><button type="button" class="btn btn-soft" style="margin-top:6px" id="add-pred">${raw(I.plus)} Predecessore</button></div>
    <label class="field"><span>Voci di CME (codici separati da virgola)</span><input class="input" name="voci_cme" value="${a.voci_cme.join(", ")}"></label>
    <label class="field"><span>Note</span><textarea class="input" name="note">${a.note}</textarea></label>`,
    html`${!nuovo ? html`<button class="btn btn-danger" id="del-att" style="margin-right:auto">${raw(I.trash)} Elimina</button>` : ""}
      <button class="btn" data-close>Annulla</button><button class="btn btn-primary" id="save-att">${nuovo ? "Aggiungi" : "Salva e ricalcola"}</button>`,
    (w) => {
      const f = $("#drawer-form", w);
      const addRow = (cont, frag) => { cont.insertAdjacentHTML("beforeend", String(frag)); bindDel(); };
      const bindDel = () => $$("[data-del]", w).forEach((b) => (b.onclick = () => b.closest(".r").remove()));
      bindDel();
      $("#add-mezzo", w).onclick = () => addRow($("#mezzi", w), rigaMezzo());
      $("#add-mat", w).onclick = () => addRow($("#materiali", w), rigaMat());
      $("#add-pred", w).onclick = () => addRow($("#preds", w), rigaPred());
      const suggerisci = () => {
        const q = parseFloat(f.quantita.value), r = parseFloat(f.resa_giornaliera.value);
        $("#calc-durata", w).textContent = q > 0 && r > 0 ? `Da quantità e resa: ${Math.ceil(q / r)} giorni lavorativi.` : "";
      };
      f.quantita.oninput = f.resa_giornaliera.oninput = suggerisci;
      suggerisci();
      f.onsubmit = (e) => { e.preventDefault(); salva(); };
      $("#save-att", w).onclick = salva;
      const del = $("#del-att", w);
      if (del) del.onclick = () => {
        if (confirm(`Eliminare la lavorazione ${a.id}? I legami verso di essa vengono rimossi.`))
          guarded(async () => { await api("DELETE", `/api/programmi/${prog.id}/attivita/${encodeURIComponent(a.id)}`); closeDrawer(); render(); });
      };
      async function salva() {
        if (!f.reportValidity()) return;
        const num = (v) => (v === "" ? 0 : Number(v));
        const body = {
          id: f.id.value.trim(), fase: f.fase.value, nome: f.nome.value.trim(), descrizione: f.descrizione.value,
          quantita: num(f.quantita.value), um: f.um.value, resa_giornaliera: num(f.resa_giornaliera.value),
          durata_giorni: Math.max(1, parseInt(f.durata_giorni.value, 10) || 1), persone: parseInt(f.persone.value, 10) || 0,
          composizione_squadra: f.composizione_squadra.value,
          mezzi: $$('[data-row="mezzo"]', w).map((r) => ({ nome: $('[name="m_nome"]', r).value.trim(), quantita: parseInt($('[name="m_q"]', r).value, 10) || 0 })).filter((m) => m.nome),
          materiali: $$('[data-row="mat"]', w).map((r) => ({ nome: $('[name="t_nome"]', r).value.trim(), quantita: num($('[name="t_q"]', r).value), um: $('[name="t_um"]', r).value, specifica: $('[name="t_spec"]', r).value })).filter((m) => m.nome),
          predecessori: $$('[data-row="pred"]', w).map((r) => ({ id: $('[name="p_id"]', r).value, tipo: $('[name="p_tipo"]', r).value, ritardo_giorni: parseInt($('[name="p_lag"]', r).value, 10) || 0 })).filter((p) => p.id),
          voci_cme: f.voci_cme.value.split(",").map((s) => s.trim()).filter(Boolean),
          note: f.note.value,
        };
        await guarded(async () => {
          if (nuovo) await api("POST", `/api/programmi/${prog.id}/attivita`, body);
          else await api("PUT", `/api/programmi/${prog.id}/attivita/${encodeURIComponent(a.id)}`, body);
          closeDrawer(); toast("Programma ricalcolato."); render();
        });
      }
    });
}

// --- Domande ---------------------------------------------------------------------

function sezioneDomande(sec, ctx) {
  const key = `qa-${ctx.c.id}`;
  const storia = JSON.parse(sessionStorage.getItem(key) || "[]");
  const esempi = ["Quali sono le penali per ritardo?", "Che classe di calcestruzzo è prevista per le fondazioni?", "Ci sono vincoli sugli orari di lavoro?", "Quali prove sui materiali richiede il capitolato?"];
  sec.innerHTML = String(html`<div class="card top info">
    <div class="card-head"><h2 class="card-title">Chiedi ai documenti</h2><span class="caption">${state.me.embeddings ? "Ricerca semantica e testuale" : "Ricerca testuale"} · risposte con pagina di riferimento</span></div>
    <form class="qa-form" id="qa-form"><input class="input" name="q" placeholder="Fai una domanda su contratto, capitolato, CME…" required minlength="3" autocomplete="off">
      <button class="btn btn-primary" type="submit">Chiedi</button></form>
    <div class="chips" style="margin-top:var(--space-3)">${esempi.map((q) => html`<button class="chip" data-q="${q}">${q}</button>`)}</div>
    <div class="qa" id="qa" style="margin-top:var(--space-5)">${storia.map(qaItem)}</div>
  </div>`);
  const ask = async (q) => {
    const box = $("#qa");
    const tmp = document.createElement("div");
    tmp.innerHTML = String(html`<div class="qa-item"><div class="q">${q}</div><div class="a muted"><span class="spin"></span> Cerco nei documenti…</div></div>`);
    box.prepend(tmp.firstElementChild);
    try {
      const r = await api("POST", `/api/commesse/${ctx.c.id}/domande`, { domanda: q });
      storia.unshift({ q, a: r.risposta, fonti: r.fonti });
      sessionStorage.setItem(key, JSON.stringify(storia.slice(0, 20)));
    } catch (e) { toast(e.message, true); }
    box.innerHTML = String(html`${storia.map(qaItem)}`);
  };
  $("#qa-form").onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); e.target.q.value = ""; ask(q); };
  $$("[data-q]").forEach((b) => (b.onclick = () => ask(b.dataset.q)));
}

function qaItem(x) {
  return html`<div class="qa-item card" style="box-shadow:none"><div class="q">${x.q}</div><div class="a">${x.a}</div>
    ${x.fonti && x.fonti.length ? html`<div class="chips" style="margin-top:var(--space-2)">${x.fonti.slice(0, 8).map((f) => html`<span class="tag neutral">${f.filename} · p. ${f.pagina}</span>`)}</div>` : ""}</div>`;
}

boot().catch((e) => { document.body.textContent = "Errore di caricamento: " + e.message; });
