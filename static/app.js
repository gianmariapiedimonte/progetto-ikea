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
  play: '<svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  check: '<svg class="i-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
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
  if (h[0] === "c" && h[1]) return { view: "commessa", id: Number(h[1]), tab: h[2] || "contratto", sub: h[3] ? decodeURIComponent(h[3]) : "" };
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

// Passi della commessa, come nella tela: Contratto → Documenti → Gantt → Avanzamento → Lavorazioni
const PASSI = [
  ["contratto", "Contratto"],
  ["documenti", "Documenti"],
  ["programma", "Gantt e risorse"],
  ["avanzamento", "Avanzamento"],
  ["lavorazioni", "Lavorazioni"],
];
const ALTRE = [["dati", "Dati estratti"], ["domande", "Chiedi ai documenti"]];

function passiNav(c, tab) {
  const voce = (id, testo, extra = "") => html`<a class="passo ${extra} ${tab === id ? "on" : ""}" href="#/c/${c.id}/${id}" ${raw(tab === id ? 'aria-current="page"' : "")}>${testo}</a>`;
  return html`<nav class="passi" aria-label="Fasi della commessa">
    ${PASSI.map(([id, n], i) => voce(id, `${i + 1} · ${n}`))}
    <span class="passi-sep" aria-hidden="true"></span>
    ${ALTRE.map(([id, n]) => voce(id, n, "extra"))}
  </nav>`;
}

// Intestazione di pagina: occhiello arancio, titolo leggero con parola in grassetto, sottotitolo, azioni
function intestazione({ eyebrow, titolo, sotto = "", azioni = "" }) {
  return html`<div class="intesta">
    <div class="intesta-txt">
      <div class="eyebrow">${eyebrow}</div>
      <h1 class="titolo">${titolo}</h1>
      ${sotto ? html`<div class="sotto">${sotto}</div>` : ""}
    </div>
    ${azioni ? html`<div class="intesta-az">${azioni}</div>` : ""}
  </div>`;
}
const testata = (h) => { const el = $("#sec-head"); if (el) el.innerHTML = String(h); };
const titoloCommessa = (c) => (c.luogo ? html`${c.nome} · <b>${c.luogo}</b>` : html`<b>${c.nome}</b>`);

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
  const ctx = { c, documenti, programmi, prog, ultimo, tab: r.tab, sub: r.sub };
  state.cache = ctx;
  const nomeTab = Object.fromEntries([...PASSI, ...ALTRE])[r.tab] || "";

  main.innerHTML = String(html`
    ${topbar(html`<a href="#/apri">Commesse</a><span>›</span><a href="#/c/${c.id}/contratto">${sigla(c)}</a>${nomeTab ? html`<span>›</span><span class="here">${nomeTab}</span>` : ""}`,
      html`<button class="btn btn-soft" id="edit-commessa">Modifica dati commessa</button>`)}
    <div class="commessa">
      ${passiNav(c, r.tab)}
      <div id="sec-head"></div>
      <div id="section"></div>
    </div>`);
  $("#edit-commessa").onclick = () => editCommessa(c);
  const sec = $("#section");
  const t = r.tab;
  if (t === "documenti") await sezioneDocumenti(sec, ctx);
  else if (t === "programma") sezioneProgramma(sec, ctx);
  else if (t === "avanzamento") await sezioneAvanzamento(sec, ctx);
  else if (t === "lavorazioni") await sezioneLavorazioni(sec, ctx);
  else if (t === "dati") {
    testata(intestazione({ eyebrow: `Commessa ${sigla(c)}`, titolo: html`Dati <b>estratti</b>`, sotto: "Tutto quello che Claude ha letto nei documenti, con la pagina di riferimento." }));
    await sezioneDati(sec, ctx);
  } else if (t === "domande") {
    testata(intestazione({ eyebrow: `Commessa ${sigla(c)}`, titolo: html`Chiedi ai <b>documenti</b>`, sotto: "Domande libere su contratto, capitolato e computo: la risposta cita file e pagina." }));
    sezioneDomande(sec, ctx);
  } else await sezioneContratto(sec, ctx);
}

function schedulePoll(fn, ms = 4000) {
  stopPoll();
  state.poll = setTimeout(fn, ms);
}

// Carica uno o più file con un tipo deciso (o indovinato dal nome) e ricarica la vista
async function caricaFile(c, files, tipo, stato) {
  if (!files.length) return;
  let ok = 0;
  for (const [k, f] of files.entries()) {
    if (stato) stato.textContent = `Caricamento ${k + 1} di ${files.length}: ${f.name}…`;
    const fd = new FormData();
    fd.append("tipo", typeof tipo === "function" ? tipo(f) : tipo);
    fd.append("file", f);
    try { await api("POST", `/api/commesse/${c.id}/documenti`, fd, true); ok++; }
    catch (e) { toast(`${f.name}: ${e.message}`, true); }
  }
  if (stato) stato.textContent = "";
  if (ok) toast(ok === 1 ? "Documento caricato: lo sto leggendo." : `${ok} documenti caricati: li sto leggendo.`);
  render();
  return ok;
}

// Classificazione dal nome del file («li classifico io»)
function indovinaTipo(f) {
  const n = f.name.toLowerCase();
  if (/contratt|appalto/.test(n)) return "contratto";
  if (/computo|\bcme\b|cme[_\-. ]|metric|estimativ/.test(n)) return "cme";
  if (/capitolat|\bcsa\b|csa[_\-. ]|disciplinare/.test(n)) return "capitolato";
  if (/rese|squadr|produttiv/.test(n)) return "rese";
  if (/tav|pianta|piante|sezion|prospett|particolar|strutt|planimetr|impiant|archit|\bdis\b|elab/.test(n)) return "tavola";
  if (/\.xlsx?$|\.xlsm$/.test(n)) return "cme";
  if (/\.(png|jpe?g|webp)$/.test(n)) return "tavola";
  return "altro";
}

function tagStato(d) {
  if (d.stato === "analizzato") return html`<span class="tag ok"><span class="dot"></span>Analizzato</span>`;
  if (d.stato === "in_analisi") return html`<span class="tag info"><span class="spin"></span>In analisi</span>`;
  if (d.stato === "errore") return html`<span class="tag err"><span class="dot"></span>Errore</span>`;
  return html`<span class="tag neutral"><span class="dot"></span>Da analizzare</span>`;
}

// --- 1 · Contratto ---------------------------------------------------------------

const fmtEur0 = (n) => (n ? "€ " + Number(n).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
const fmtPerc = (n) => (n ? `${fmtN(n, 2)}%` : "—");
const quando = (s) => { if (!s) return ""; const d = new Date(s); const oggi = new Date(); const ora = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === oggi.toDateString() ? `oggi alle ${ora}` : `il ${d.toLocaleDateString("it-IT")}`; };
const riga = (k, v) => html`<div class="kv"><span>${k}</span><strong>${v || "—"}</strong></div>`;

function contaDati(e) {
  const vuoto = (v) => v === "" || v === 0 || v === null || v === undefined || v === "non_specificato" || (Array.isArray(v) && !v.length);
  let n = 0;
  for (const [k, v] of Object.entries(e)) {
    if (["sintesi", "dati_mancanti"].includes(k) || k.startsWith("rif_") || vuoto(v)) continue;
    n += Array.isArray(v) ? v.length : 1;
  }
  return n;
}

async function sezioneContratto(sec, ctx) {
  const { c, documenti } = ctx;
  const contr = documenti.filter((d) => d.tipo === "contratto");
  const doc = contr.find((d) => d.stato === "analizzato") || contr[contr.length - 1];
  let e = {};
  if (doc && doc.stato === "analizzato") e = (await api("GET", `/api/documenti/${doc.id}`)).estratto || {};
  const sotto = [e.oggetto || c.note, c.committente || e.committente ? `Committente: ${c.committente || e.committente}` : ""].filter(Boolean).join(" · ");
  testata(intestazione({
    eyebrow: `Commessa ${sigla(c)}`, titolo: titoloCommessa(c), sotto,
    azioni: html`<a class="btn btn-primary btn-lg" href="#/c/${c.id}/documenti">Avanti: documenti →</a>`,
  }));

  if (!doc) {
    sec.innerHTML = String(html`<div class="g3">
      <label class="card file-card span3 drop-card" id="drop-contratto">
        <div class="doc-badge">PDF</div>
        <div class="grow"><h2 class="card-title">Contratto d’appalto</h2>
          <div>Non ancora caricato. Trascinalo qui o clicca: leggo importi, tempi, penali, scadenze e vincoli.</div>
          <div class="caption" id="up-stato"></div></div>
        <span class="btn btn-primary">${raw(I.upload)} Carica il contratto</span>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple hidden>
      </label>
      ${["Importi", "Tempistiche", "Penali"].map((t, i) => html`<section class="card ${["", "top info", "top danger"][i]} vuota"><h2 class="card-title">${t}</h2><p class="muted">Compare dopo l’analisi del contratto.</p></section>`)}
    </div>`);
    const box = $("#drop-contratto"), inp = $("input", box);
    inp.onchange = () => caricaFile(c, [...inp.files], "contratto", $("#up-stato"));
    box.ondragover = (ev) => { ev.preventDefault(); box.classList.add("over"); };
    box.ondragleave = () => box.classList.remove("over");
    box.ondrop = (ev) => { ev.preventDefault(); box.classList.remove("over"); caricaFile(c, [...ev.dataTransfer.files], "contratto", $("#up-stato")); };
    return;
  }

  const fileCard = html`<section class="card top file-card span3">
    <div class="doc-badge">${(doc.filename.split(".").pop() || "PDF").toUpperCase().slice(0, 4)}</div>
    <div class="grow">
      <h2 class="card-title">Contratto d’appalto</h2>
      <div><a href="/api/documenti/${doc.id}/file" target="_blank" rel="noopener">${doc.filename}</a> · ${doc.pagine} ${doc.pagine === 1 ? "pagina" : "pagine"} · caricato ${quando(doc.created_at)}</div>
      ${doc.stato === "analizzato" ? html`<div class="esito ok">Analisi completata: ${contaDati(e)} dati estratti. Controllali e correggili se serve.</div>`
        : doc.stato === "in_analisi" ? html`<div class="esito info"><span class="spin"></span> Claude sta leggendo il contratto…</div>`
        : doc.stato === "errore" ? html`<div class="esito err">${doc.errore || "Analisi non riuscita."}</div>`
        : html`<div class="esito">Da analizzare.</div>`}
      <div class="caption" id="up-stato"></div>
    </div>
    ${doc.stato !== "in_analisi" && doc.stato !== "analizzato" ? html`<button class="btn btn-primary" id="analizza">${raw(I.spark)} Analizza</button>` : ""}
    <label class="btn">Sostituisci file<input type="file" id="sostituisci" accept=".pdf,.png,.jpg,.jpeg,.webp" hidden></label>
    <label class="btn btn-soft">+ Atti aggiuntivi / varianti<input type="file" id="atti" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" hidden></label>
  </section>`;

  const bind = () => {
    $("#sostituisci").onchange = async (ev) => {
      const f = [...ev.target.files];
      if (!f.length || !confirm(`Sostituire «${doc.filename}» con «${f[0].name}»? I dati estratti verranno riletti dal nuovo file.`)) return;
      await guarded(async () => { await api("DELETE", `/api/documenti/${doc.id}`); });
      caricaFile(c, f, "contratto", $("#up-stato"));
    };
    $("#atti").onchange = (ev) => caricaFile(c, [...ev.target.files], "contratto", $("#up-stato"));
    const an = $("#analizza");
    if (an) an.onclick = () => guarded(async () => { await api("POST", `/api/documenti/${doc.id}/analizza`); render(); });
  };

  if (doc.stato !== "analizzato") {
    sec.innerHTML = String(html`<div class="g3">${fileCard}
      ${["Importi", "Tempistiche", "Penali"].map((t, i) => html`<section class="card ${["", "top info", "top danger"][i]} vuota"><h2 class="card-title">${t}</h2><p class="muted">Compare dopo l’analisi del contratto.</p></section>`)}</div>`);
    bind();
    if (doc.stato === "in_analisi") schedulePoll(render);
    return;
  }

  const tg = { naturali_consecutivi: "naturali e consecutivi", lavorativi: "lavorativi", non_specificato: "" }[e.tipo_giorni] || "";
  const pm = Number(e.penale_giornaliera_permille) || 0;
  const peur = Number(e.penale_giornaliera_euro) || (pm && e.importo_contrattuale ? (e.importo_contrattuale * pm) / 1000 : 0);
  const penaleBig = pm || peur ? [pm ? `${fmtN(pm, 2)}‰` : "", peur ? `€ ${fmtN(Math.round(peur), 0)}` : ""].filter(Boolean).join(" · ")
    : (e.penali && e.penali[0] && e.penali[0].importo) || "—";
  const tetto = Number(e.penale_tetto_percentuale) || 0;
  const vecchia = !("oneri_sicurezza" in e);

  // Scadenze: consegna, intermedie, ultimazione
  const corta = (s) => (s.length > 24 ? s.slice(0, 22) + "…" : s);
  const sc = [];
  if (e.data_consegna_lavori) sc.push({ data: e.data_consegna_lavori, descrizione: "Consegna lavori e allestimento cantiere", tag: ["info", "Inizio"] });
  (e.scadenze || []).forEach((s, i) => {
    if (s.data && (s.data === e.data_consegna_lavori || s.data === e.data_ultimazione)) return;
    sc.push({ ...s, i, tag: s.penale ? ["warn", `Penale ${corta(s.penale.replace(/^penale\s*/i, ""))}`] : ["err", "Vincolante"] });
  });
  if (e.data_ultimazione) sc.push({ data: e.data_ultimazione, descrizione: "Ultimazione di tutte le opere", tag: pm ? ["err", `Penale ${fmtN(pm, 2)}‰`] : ["err", "Vincolante"] });
  sc.sort((a, b) => (a.data || "9999").localeCompare(b.data || "9999"));

  sec.innerHTML = String(html`
    ${vecchia ? html`<div class="note info" style="margin-bottom:var(--space-5)">${raw(I.info)}<div style="flex:1">Questo contratto è stato letto con una versione precedente: rileggilo per avere anche oneri, ribasso, anticipazione e penale giornaliera.</div><button class="btn btn-soft" id="rileggi">${raw(I.refresh)} Rileggi</button></div>` : ""}
    <div class="g3">
      ${fileCard}
      <section class="card">
        <h2 class="card-title">Importi</h2>
        <div class="big-k"><div class="label">Importo lavori</div><div class="big">${fmtEur0(e.importo_contrattuale)}</div><div class="caption">${e.rif_importo || ""}</div></div>
        <div class="kvs">
          ${riga("Oneri sicurezza", e.oneri_sicurezza ? fmtEur0(e.oneri_sicurezza) : "")}
          ${riga("Ribasso d’asta", e.ribasso_percentuale ? fmtPerc(e.ribasso_percentuale) : "")}
          ${riga("Anticipazione", e.anticipazione_percentuale ? fmtPerc(e.anticipazione_percentuale) : "")}
          ${riga("SAL ogni", e.importo_sal ? fmtEur0(e.importo_sal) : e.sal_descrizione)}
        </div>
      </section>
      <section class="card top info">
        <h2 class="card-title">Tempistiche</h2>
        <div class="big-k"><div class="label">Durata lavori</div><div class="big">${e.durata_giorni ? `${e.durata_giorni} giorni` : "—"}</div><div class="caption">${[tg, e.rif_durata].filter(Boolean).join(" · ")}</div></div>
        <div class="kvs">
          ${riga("Consegna lavori", e.data_consegna_lavori ? fmtD(e.data_consegna_lavori) : "")}
          ${riga("Ultimazione", e.data_ultimazione ? fmtD(e.data_ultimazione) : "")}
          ${riga("Collaudo entro", e.collaudo_entro)}
          ${riga("Orario cantiere", e.orario_lavoro)}
        </div>
      </section>
      <section class="card top danger">
        <h2 class="card-title">Penali</h2>
        <div class="big-k"><div class="label">Per ogni giorno di ritardo</div><div class="big bad">${penaleBig}</div><div class="caption">${[pm ? "dell’importo netto" : "", e.rif_penale].filter(Boolean).join(" · ")}</div></div>
        <div class="kvs">
          ${riga("Tetto massimo", tetto ? `${fmtN(tetto, 2)}%${e.importo_contrattuale ? ` · € ${fmtN(Math.round((e.importo_contrattuale * tetto) / 100), 0)}` : ""}` : "")}
          ${riga("Su scadenze intermedie", e.penali_intermedie || ((e.scadenze || []).some((s) => s.penale) ? "Sì" : ""))}
        </div>
        ${e.risoluzione ? html`<div class="box-err">${e.risoluzione}</div>` : ""}
        ${(e.penali || []).length > (pm ? 0 : 1) ? html`<ul class="plain caption">${(e.penali || []).slice(pm ? 0 : 1, 4).map((p) => html`<li>${p.descrizione}${p.importo ? ` (${p.importo})` : ""}${p.pagina ? ` · p. ${p.pagina}` : ""}</li>`)}</ul>` : ""}
      </section>
      <section class="card span2">
        <div class="card-head"><h2 class="card-title">Scadenze contrattuali</h2><span class="caption">Diventano i vincoli del Gantt</span></div>
        ${sc.length ? sc.map((s) => html`<div class="scad"><strong>${s.data ? fmtD(s.data) : s.giorni_dalla_consegna ? `+${s.giorni_dalla_consegna} gg` : "—"}</strong>
          <span>${s.descrizione}${s.pagina ? html` <span class="caption">p. ${s.pagina}</span>` : ""}</span>
          <span class="tag ${s.tag[0]}" title="${s.penale || ""}">${s.tag[1]}</span></div>`) : html`<p class="muted" style="margin:0">Nessuna scadenza trovata nel contratto.</p>`}
        <div><button class="btn btn-soft" id="add-scad">+ Aggiungi scadenza</button></div>
      </section>
      <section class="card">
        <h2 class="card-title">Vincoli contrattuali</h2>
        ${(e.vincoli_esecutivi || []).length ? e.vincoli_esecutivi.map((v) => html`<div class="box-warn">${v.descrizione}${v.pagina ? html` <span class="caption">p. ${v.pagina}</span>` : ""}</div>`)
          : html`<p class="muted" style="margin:0">Nessun vincolo esecutivo indicato.</p>`}
      </section>
      ${e.dati_mancanti && e.dati_mancanti.length ? html`<div class="note warn span3">${raw(I.alert)}<div><b>Dati non presenti nel contratto</b><ul class="plain">${e.dati_mancanti.map((x) => html`<li>${x}</li>`)}</ul></div></div>` : ""}
    </div>`);
  bind();
  const ril = $("#rileggi");
  if (ril) ril.onclick = () => guarded(async () => { await api("POST", `/api/documenti/${doc.id}/analizza`); render(); });
  $("#add-scad").onclick = () => drawer("Aggiungi scadenza", html`
    <p class="muted" style="margin:0">Le scadenze del contratto diventano milestone del Gantt alla prossima generazione.</p>
    <label class="field"><span>Descrizione</span><input class="input" name="descrizione" required placeholder="Es. Blocco aule agibile per l’anno scolastico"></label>
    <div class="form-grid"><label class="field"><span>Data</span><input class="input" type="date" name="data" required></label>
    <label class="field"><span>Penale collegata (facoltativa)</span><input class="input" name="penale" placeholder="Es. 0,5‰ al giorno"></label></div>`,
    html`<button class="btn" data-close>Annulla</button><button class="btn btn-primary" id="go">Aggiungi</button>`,
    (w) => ($("#go", w).onclick = () => {
      const f = $("#drawer-form", w);
      if (!f.reportValidity()) return;
      const nuova = { descrizione: f.descrizione.value.trim(), data: f.data.value, giorni_dalla_consegna: 0, penale: f.penale.value.trim(), pagina: 0 };
      guarded(async () => {
        await api("PATCH", `/api/documenti/${doc.id}/estratto`, { scadenze: [...(e.scadenze || []), nuova] });
        closeDrawer(); toast("Scadenza aggiunta."); render();
      });
    }));
}

// --- 2 · Documenti ---------------------------------------------------------------

const OBBLIGATORI = [
  { tipo: "contratto", nome: "Contratto", desc: "Contratto d’appalto, atti aggiuntivi e varianti" },
  { tipo: "cme", nome: "CME", desc: "Computo metrico estimativo" },
  { tipo: "capitolato", nome: "Capitolato", desc: "Capitolato speciale d’appalto" },
  { tipo: "tavola", nome: "Tavole e disegni", desc: "Piante, sezioni, particolari strutturali e impianti" },
];
const FACOLTATIVI = [
  { nome: "Rese e squadre dell’impresa", tipo: "rese", test: (d) => d.tipo === "rese" },
  { nome: "PSC · Piano di sicurezza e coordinamento", tipo: "altro", test: (d) => /psc|sicurezza|coordinament/i.test(d.filename) },
  { nome: "Cronoprogramma di gara", tipo: "altro", test: (d) => /crono/i.test(d.filename) },
  { nome: "Relazione geotecnica", tipo: "altro", test: (d) => /geotec|geolog/i.test(d.filename) },
];

const plur = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
function ricavati(tipo, estratti) {
  const somma = (f) => estratti.reduce((n, e) => n + f(e || {}), 0);
  const lista = (k) => estratti.flatMap((e) => (e && e[k]) || []);
  if (tipo === "contratto") {
    const e = estratti[0] || {};
    return [e.importo_contrattuale ? `importo ${fmtEur(e.importo_contrattuale)}` : "", e.durata_giorni ? `durata ${e.durata_giorni} giorni` : "",
      plur(lista("scadenze").length, "scadenza", "scadenze"), plur(lista("penali").length, "penale", "penali"), plur(lista("vincoli_esecutivi").length, "vincolo", "vincoli")].filter(Boolean).join(", ");
  }
  if (tipo === "cme") {
    const voci = lista("voci");
    const cat = new Set(voci.map((v) => v.categoria).filter(Boolean)).size;
    const tot = voci.reduce((s, v) => s + (Number(v.importo) || 0), 0);
    return `${voci.length} voci con quantità, ${cat} categorie di lavorazione${tot ? `, totale ${fmtEur(tot)}` : ""}`;
  }
  if (tipo === "capitolato") return `${lista("materiali").length} specifiche di materiali, ${lista("prescrizioni").length} prescrizioni esecutive, ${lista("prove_collaudi").length} prove e collaudi`;
  if (tipo === "tavola") {
    const tav = lista("tavole");
    const el = new Set(tav.flatMap((t) => t.elementi_costruttivi || [])).size;
    return `${tav.length} tavole lette, ${el} elementi costruttivi${tav.length ? `: ${tav.slice(0, 2).map((t) => t.titolo).filter(Boolean).join("; ")}` : ""}`;
  }
  const s = estratti.map((e) => (e && e.sintesi) || "").filter(Boolean)[0] || "";
  return s.length > 140 ? s.slice(0, 138) + "…" : s;
}

async function sezioneDocumenti(sec, ctx) {
  const { c, documenti, prog } = ctx;
  const analizzati = documenti.filter((d) => d.stato === "analizzato");
  const full = await Promise.all(analizzati.map((d) => api("GET", `/api/documenti/${d.id}`).catch(() => d)));
  const est = Object.fromEntries(full.map((d) => [d.id, d.estratto || {}]));
  const perTipo = (t) => documenti.filter((d) => d.tipo === t);
  const okTipo = (t) => perTipo(t).some((d) => d.stato === "analizzato");
  const caricati = OBBLIGATORI.filter((o) => perTipo(o.tipo).length).length;
  const analOk = OBBLIGATORI.filter((o) => okTipo(o.tipo)).length;
  const mancFac = FACOLTATIVI.filter((f) => !documenti.some(f.test)).length;
  const inAnalisi = documenti.some((d) => d.stato === "in_analisi");
  const pronto = okTipo("contratto") && okTipo("cme");
  const voci = perTipo("cme").reduce((n, d) => n + ((est[d.id] && est[d.id].voci) || []).length, 0);
  const tavole = perTipo("tavola").reduce((n, d) => n + ((est[d.id] && est[d.id].tavole) || []).length, 0);

  testata(intestazione({
    eyebrow: `Commessa ${sigla(c)}`, titolo: html`Documenti di <b>progetto</b>`,
    sotto: "Carica i documenti tecnici: il software li legge per ricavare quantità, lavorazioni e vincoli.",
    azioni: html`<a class="btn btn-primary btn-lg" href="#/c/${c.id}/programma">${prog ? "Vai al Gantt →" : "Genera il Gantt →"}</a>`,
  }));

  const gruppi = [...OBBLIGATORI, ...["rese", "altro"].filter((t) => perTipo(t).length).map((t) => ({ tipo: t, nome: nomeTipo(t), desc: t === "rese" ? "Rese, squadre e mezzi dell’impresa" : "Altri documenti di commessa" }))];
  const card = (g) => {
    const ds = perTipo(g.tipo);
    const err = ds.some((d) => d.stato === "errore"), run = ds.some((d) => d.stato === "in_analisi");
    const ok = ds.length && ds.every((d) => d.stato === "analizzato");
    const [cls, tag] = !ds.length ? ["warn", html`<span class="tag warn">Da caricare</span>`]
      : err ? ["danger", html`<span class="tag err">Errore</span>`] : run ? ["info", html`<span class="tag info"><span class="spin"></span>In analisi</span>`]
      : ok ? ["ok", html`<span class="tag ok">Analizzato</span>`] : ["", html`<span class="tag neutral">Da analizzare</span>`];
    return html`<article class="card top ${cls} doc-card">
      <div class="card-head"><h2 class="card-title">${g.nome}</h2>${tag}</div>
      <div class="caption" style="font-size:13px">${g.desc}</div>
      ${ds.map((d) => html`<div class="file-box">
        <span class="fb-name"><a href="/api/documenti/${d.id}/file" target="_blank" rel="noopener">${d.filename}</a> · ${d.tipo === "cme" && est[d.id] && est[d.id].voci ? `${est[d.id].voci.length} voci` : `${d.pagine} ${d.pagine === 1 ? "pagina" : "pagine"}`}
          ${d.stato === "errore" ? html`<span class="caption" style="color:var(--danger);display:block">${d.errore}</span>` : ""}</span>
        <span class="fb-az">
          ${d.stato !== "in_analisi" ? html`<button class="btn btn-icon" data-analizza="${d.id}" title="${d.stato === "analizzato" ? "Rianalizza" : "Analizza"}" aria-label="Analizza ${d.filename}">${raw(I.refresh)}</button>` : ""}
          <button class="btn btn-icon" data-elimina="${d.id}" title="Elimina" aria-label="Elimina ${d.filename}">${raw(I.trash)}</button>
        </span></div>`)}
      ${ok ? html`<div class="ricavati">Ricavati: ${ricavati(g.tipo, ds.map((d) => est[d.id]))}.</div>` : ""}
      ${!ds.length ? html`<label class="btn btn-soft" style="align-self:flex-start">${raw(I.upload)} Carica ${g.nome.toLowerCase()}<input type="file" multiple hidden data-carica="${g.tipo}" accept=".pdf,.xlsx,.xlsm,.png,.jpg,.jpeg,.webp"></label>` : ""}
    </article>`;
  };

  sec.innerHTML = String(html`
    <section class="dark banner">
      <div class="banner-main">
        <div class="eyebrow glow">${inAnalisi ? "ANALISI IN CORSO" : pronto ? "PRONTO PER IL GANTT" : "MANCANO DOCUMENTI"}</div>
        <div class="banner-txt">${caricati} documenti obbligatori su ${OBBLIGATORI.length} caricati · ${mancFac ? `${mancFac} facoltativi mancanti` : "tutti i facoltativi caricati"}</div>
        <div class="barra"><span style="width:${Math.round((analOk / OBBLIGATORI.length) * 100)}%"></span></div>
      </div>
      <div class="kpis" style="margin:0">
        <div class="kpi"><div class="k">Voci di CME</div><div class="v">${voci || "—"}</div></div>
        <div class="kpi"><div class="k">Lavorazioni</div><div class="v accent">${prog ? prog.piano.attivita.length : "—"}</div></div>
        <div class="kpi"><div class="k">Tavole</div><div class="v">${tavole || perTipo("tavola").length || "—"}</div></div>
      </div>
    </section>
    <div class="g3" style="margin-top:var(--space-5)">
      ${gruppi.map(card)}
      <label class="drop-card-big" id="drop">
        ${raw(I.upload)}
        <strong>Trascina qui altri file</strong>
        <span class="caption" style="font-size:13px">PDF, Excel o immagini · li classifico io dal nome</span>
        <span class="caption" id="upload-status"></span>
        <input type="file" id="file" multiple accept=".pdf,.xlsx,.xlsm,.png,.jpg,.jpeg,.webp" hidden>
      </label>
    </div>
    <section class="card" style="margin-top:var(--space-5)">
      <h2 class="card-title">Facoltativi, migliorano il Gantt</h2>
      <div class="chips" style="margin-top:var(--space-3)">${FACOLTATIVI.map((f, i) => {
        const c2 = documenti.some(f.test);
        return html`<label class="chip fac ${c2 ? "ok" : ""}">${f.nome} <strong>· ${c2 ? "caricato" : "manca"}</strong>${c2 ? "" : html`<input type="file" hidden data-fac="${i}" accept=".pdf,.xlsx,.xlsm,.png,.jpg,.jpeg,.webp">`}</label>`;
      })}</div>
    </section>`);

  const st = $("#upload-status");
  const input = $("#file"), drop = $("#drop");
  input.onchange = () => caricaFile(c, [...input.files], indovinaTipo, st);
  drop.ondragover = (ev) => { ev.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (ev) => { ev.preventDefault(); drop.classList.remove("over"); caricaFile(c, [...ev.dataTransfer.files], indovinaTipo, st); };
  $$("[data-carica]").forEach((inp) => (inp.onchange = () => caricaFile(c, [...inp.files], inp.dataset.carica, st)));
  $$("[data-fac]").forEach((inp) => (inp.onchange = () => caricaFile(c, [...inp.files], FACOLTATIVI[inp.dataset.fac].tipo, st)));
  $$("[data-analizza]").forEach((b) => (b.onclick = () => guarded(async () => { await api("POST", `/api/documenti/${b.dataset.analizza}/analizza`); render(); })));
  $$("[data-elimina]").forEach((b) => (b.onclick = () => {
    const d = documenti.find((x) => x.id == b.dataset.elimina);
    if (confirm(`Eliminare «${d.filename}»?`)) guarded(async () => { await api("DELETE", `/api/documenti/${d.id}`); render(); });
  }));
  if (inAnalisi) schedulePoll(render);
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
  const { c, ultimo, prog, documenti, programmi } = ctx;
  const analizzati = documenti.filter((d) => d.stato === "analizzato");
  const fonti = [...new Set(analizzati.map((d) => ({ contratto: "contratto", cme: "CME", capitolato: "capitolato", tavola: "tavole", rese: "rese" }[d.tipo])).filter(Boolean))];
  const generato = fonti.length ? `Generato da ${fonti.length > 1 ? fonti.slice(0, -1).join(", ") + " e " + fonti[fonti.length - 1] : fonti[0]}` : "Generato dai documenti della commessa";
  let sotto = "Le lavorazioni, le squadre e le date vengono dai documenti analizzati.";
  if (prog) {
    const sc = prog.piano.calcolo.scadenza_finale;
    const tardi = prog.piano.milestones.filter((m) => m.stato === "in_ritardo").length;
    const esito = !sc ? "senza data di ultimazione nel contratto"
      : sc.stato === "ok" && !tardi ? `rispetta tutte le scadenze con ${sc.margine_giorni} giorni di margine`
      : sc.stato === "ok" ? `${tardi} scadenze intermedie in ritardo`
      : `${-sc.margine_giorni} giorni oltre l’ultimazione contrattuale`;
    sotto = `${generato} · versione ${programmi.filter((p) => p.stato === "pronto").length} · ${esito}`;
  }
  testata(intestazione({
    eyebrow: `Commessa ${sigla(c)}`, titolo: html`Gantt e <b>risorse</b>`, sotto,
    azioni: prog ? html`<button class="btn btn-lg" id="esporta">Esporta PDF / MS Project</button><button class="btn btn-primary btn-lg" id="ricalcola">Ricalcola</button>` : "",
  }));
  if (prog) {
    $("#esporta").onclick = () => drawer("Esporta il Gantt", html`
      <a class="btn" href="/api/programmi/${prog.id}/export.xml">${raw(I.download)} MS Project (XML)</a>
      <a class="btn" href="/api/programmi/${prog.id}/export.xlsx">${raw(I.download)} Excel</a>
      <button class="btn" type="button" id="pdf">${raw(I.print)} PDF (stampa)</button>
      <p class="caption" style="margin:0">Il file XML si apre con Microsoft Project; per il PDF scegli «Salva come PDF» nella finestra di stampa.</p>`,
      html`<button class="btn" data-close>Chiudi</button>`, (w) => ($("#pdf", w).onclick = () => { closeDrawer(); window.print(); }));
    $("#ricalcola").onclick = () => editCalendario(prog);
  }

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
        <div><button class="btn btn-primary" type="submit" ${!analizzati.length || !state.me.ai ? "disabled" : ""}>${raw(I.spark)} Genera il Gantt</button></div>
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

const selKey = (prog) => `sel-${prog.id}`;
function attivitaScelta(prog) {
  const att = prog.piano.attivita;
  const id = sessionStorage.getItem(selKey(prog));
  return att.find((a) => a.id === id) || att.find((a) => a.critica) || att[0];
}
const listaMezzi = (a) => (a.mezzi || []).map((m) => (m.quantita > 1 ? `${m.quantita}× ${m.nome}` : m.nome)).join(", ");
const listaMateriali = (a) => (a.materiali || []).map((m) => `${m.nome}${m.quantita ? ` ${fmtN(m.quantita)} ${m.um || ""}`.trimEnd() : ""}`).join(", ");

function renderPiano(sec, ctx) {
  const { c, prog } = ctx;
  const piano = prog.piano, calc = piano.calcolo;
  const avvisi = [...(piano.avvisi || []), ...(calc.avvisi || [])];
  const msLate = piano.milestones.filter((m) => m.stato === "in_ritardo");
  sec.innerHTML = String(html`<div class="stack">
    <div class="gantt-bar">
      <div class="legend">
        <span><i class="lp" style="background:var(--orange)"></i>Lavorazione</span>
        <span><i class="lp" style="background:var(--danger)"></i>Percorso critico</span>
        <span><i class="vl" style="background:var(--graphite)"></i>Scadenza contrattuale</span>
        <span><i class="vl" style="background:var(--info)"></i>Oggi</span>
      </div>
      <div class="gantt-tools no-print">
        <div class="chips" id="zoom">${[["giorni", "Giorni"], ["settimane", "Settimane"], ["mesi", "Mesi"]].map(([z, n]) => html`<button class="chip ${zoom() === z ? "on" : ""}" data-zoom="${z}">${n}</button>`)}</div>
        <button class="btn btn-soft" id="add-att">${raw(I.plus)} Lavorazione</button>
        <button class="btn btn-soft" id="rigenera">${raw(I.spark)} Rigenera</button>
      </div>
    </div>
    <section class="card top gantt-card"><div class="gantt" id="gantt"></div></section>
    ${msLate.length || (calc.scadenza_finale && calc.scadenza_finale.stato === "in_ritardo") ? html`<div class="note err">${raw(I.alert)}<div><b>Il programma non rispetta tutte le scadenze del contratto.</b>
      ${calc.scadenza_finale && calc.scadenza_finale.stato === "in_ritardo" ? html` Fine prevista ${fmtD(calc.fine)}, ${-calc.scadenza_finale.margine_giorni} giorni oltre l'ultimazione contrattuale (${fmtD(calc.scadenza_finale.scadenza)}).` : ""}
      ${msLate.map((m) => html` «${m.nome}»: ${-m.margine_giorni} giorni di ritardo.`)} Aumenta le squadre o le sovrapposizioni sulle lavorazioni critiche.</div></div>` : ""}
    <div class="g3">
      <section class="card span2 sel-panel" id="sel-panel"></section>
      <section class="card top info">
        <h2 class="card-title">Manodopera per mese</h2>
        <div class="caption" style="font-size:13px;margin:4px 0 var(--space-3)">Picco di operai al giorno in cantiere. In rosso i mesi oltre 20: valuta un subappalto.</div>
        <div id="mano"></div>
      </section>
      <section class="card">
        <div class="card-head"><h2 class="card-title">Scadenze contrattuali</h2></div>
        ${piano.milestones.length || calc.scadenza_finale ? html`<div class="scad-list">
          ${[...piano.milestones, ...(calc.scadenza_finale ? [{ nome: "Ultimazione lavori", data: calc.scadenza_finale.scadenza, fine_prevista: calc.fine, stato: calc.scadenza_finale.stato, margine_giorni: calc.scadenza_finale.margine_giorni }] : [])]
            .map((m) => html`<div class="scad"><strong>${m.data ? fmtD(m.data) : "—"}</strong><span>${m.nome}<span class="caption" style="display:block">Fine prevista ${fmtD(m.fine_prevista)}</span></span>
            ${m.stato === "ok" ? html`<span class="tag ok">+${m.margine_giorni} gg</span>` : m.stato === "in_ritardo" ? html`<span class="tag err">${m.margine_giorni} gg</span>` : html`<span class="tag neutral">Senza data</span>`}</div>`)}
          </div>` : html`<p class="muted" style="margin:0">Nessuna scadenza nel contratto.</p>`}
      </section>
      <section class="card"><div class="card-head"><h2 class="card-title">Ipotesi adottate</h2></div>${(piano.ipotesi || []).length ? html`<ul class="plain">${piano.ipotesi.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="muted" style="margin:0">Nessuna.</p>`}</section>
      <section class="card"><div class="card-head"><h2 class="card-title">Da verificare</h2></div>${avvisi.length ? html`<ul class="plain">${avvisi.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="muted" style="margin:0">Niente da segnalare.</p>`}</section>
    </div>
    <div class="caption">Aggiornato ${new Date(prog.updated_at).toLocaleString("it-IT")}.</div>
  </div>`);

  const seleziona = (id) => {
    sessionStorage.setItem(selKey(prog), id);
    $$(".g-row.att", $("#gantt")).forEach((r) => r.classList.toggle("sel", r.dataset.id === id));
    pannelloSel(c, prog);
  };
  drawGantt($("#gantt"), piano, seleziona, attivitaScelta(prog).id);
  pannelloSel(c, prog);
  drawManodopera($("#mano"), calc.risorse);
  $$("#zoom .chip").forEach((b) => (b.onclick = () => { localStorage.setItem("zoom", b.dataset.zoom); renderPiano(sec, ctx); }));
  $("#add-att").onclick = () => editAttivita(prog, null);
  $("#rigenera").onclick = () => rigenera(c, prog);
}

function pannelloSel(c, prog) {
  const a = attivitaScelta(prog);
  const el = $("#sel-panel");
  if (!a || !el) return;
  el.innerHTML = String(html`
    <div class="card-head" style="flex-wrap:wrap;align-items:flex-end">
      <div><div class="label">Lavorazione selezionata</div><h2 class="heading-md" style="margin-top:2px">${a.nome}</h2></div>
      <div class="chips"><button class="btn" id="mod-att">Modifica</button>
        <a class="btn btn-dark" href="#/c/${c.id}/lavorazioni/${encodeURIComponent(a.id)}">${raw(I.play)} Apri scheda e video</a></div>
    </div>
    <div class="boxes4">
      <div class="box"><div class="caption">Inizio</div><strong>${fmtD(a.inizio)}</strong></div>
      <div class="box"><div class="caption">Fine</div><strong>${fmtD(a.fine)}</strong></div>
      <div class="box"><div class="caption">Operai al giorno</div><strong>${a.persone || "—"}</strong></div>
      <div class="box"><div class="caption">Percorso critico</div>${a.critica ? html`<strong class="bad">Sì, zero margine</strong>` : html`<strong class="good">No, ${a.margine_giorni} gg di margine</strong>`}</div>
    </div>
    <div class="boxes2">
      <div class="box line"><div class="label">Mezzi</div><div>${listaMezzi(a) || "—"}</div></div>
      <div class="box line"><div class="label">Materiali</div><div>${listaMateriali(a) || "—"}</div></div>
    </div>
    <p class="caption" style="margin:0;font-size:13px">Clicca una riga del Gantt per vedere le risorse di un’altra lavorazione.</p>`);
  $("#mod-att").onclick = () => editAttivita(prog, a.id);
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
const ROW = 38, ROW_FASE = 30, LW = 300;

function drawGantt(el, piano, onSelect, selId) {
  const calc = piano.calcolo;
  const px = PX[zoom()];
  const date = [calc.inizio, calc.fine, ...piano.milestones.map((m) => m.data).filter(Boolean)];
  if (calc.scadenza_finale) date.push(calc.scadenza_finale.scadenza);
  const min = date.map(parseD).reduce((a, b) => (a < b ? a : b));
  const max = date.map(parseD).reduce((a, b) => (a > b ? a : b));
  const start = addDays(min, -((min.getUTCDay() + 6) % 7) - 7);
  const end = addDays(max, 21);
  const W = diffDays(start, end) * px;
  const x = (s) => diffDays(start, parseD(s)) * px;

  // righe: titolo di fase, poi le sue lavorazioni in ordine di inizio
  const righe = [];
  const usate = new Set();
  for (const f of piano.fasi) {
    const figlie = piano.attivita.filter((a) => a.fase === f.codice).sort((a, b) => a.inizio.localeCompare(b.inizio) || a.id.localeCompare(b.id));
    if (!figlie.length) continue;
    righe.push({ fase: f });
    figlie.forEach((a) => { righe.push({ a }); usate.add(a.id); });
  }
  const altre = piano.attivita.filter((a) => !usate.has(a.id));
  if (altre.length) { righe.push({ fase: { nome: "Altre lavorazioni" } }); altre.forEach((a) => righe.push({ a })); }

  // scala: mesi e settimane
  let mesi = "", sett = "", grid = "", off = "";
  for (let d = new Date(start); d < end; d = addDays(d, 1)) {
    const dx = diffDays(start, d) * px;
    if (d.getUTCDate() === 1 || +d === +start) {
      const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
      const w = Math.min(diffDays(d, next), diffDays(d, end)) * px;
      mesi += `<div class="g-month" style="left:${dx}px;width:${w}px">${w > 40 ? MESI[d.getUTCMonth()] + " " + String(d.getUTCFullYear()).slice(2) : w > 18 ? MESI[d.getUTCMonth()] : ""}</div>`;
      grid += `<div class="g-grid m" style="left:${dx}px"></div>`;
    }
    if (d.getUTCDay() === 1 && zoom() !== "mesi") {
      sett += `<div class="g-week" style="left:${dx}px;width:${7 * px}px">${zoom() === "giorni" ? `${d.getUTCDate()}/${d.getUTCMonth() + 1}` : d.getUTCDate()}</div>`;
      grid += `<div class="g-grid" style="left:${dx}px"></div>`;
    }
    if (zoom() === "giorni" && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) off += `<div class="g-off" style="left:${dx}px;width:${px}px"></div>`;
  }
  const H = righe.reduce((h, r) => h + (r.fase ? ROW_FASE : ROW), 0);

  const rows = righe.map((r) => {
    if (r.fase) return `<div class="g-row fase"><div class="g-left"><span>${esc(r.fase.nome)}</span></div><div class="g-right" style="width:${W}px"></div></div>`;
    const a = r.a;
    const left = x(a.inizio), w = Math.max(px * 0.8, x(a.fine) - left + px);
    return `<div class="g-row att ${a.id === selId ? "sel" : ""}" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.nome)}"><div class="g-left"><span title="${esc(a.id + " · " + a.nome)}">${esc(a.nome)}</span><span class="op">${a.persone ? a.persone + " op." : ""}</span></div>`
      + `<div class="g-right" style="width:${W}px"><div class="g-bar ${a.critica ? "crit" : ""}" data-id="${esc(a.id)}" style="left:${left}px;width:${w}px"></div></div></div>`;
  }).join("");

  // linee verticali: oggi, scadenze
  let vlines = "";
  const now = new Date();
  const today = isoD(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  if (parseD(today) >= start && parseD(today) <= end) vlines += `<div class="g-today" style="left:${x(today)}px" title="Oggi"></div>`;
  const ms = [...piano.milestones.filter((m) => m.data)];
  if (calc.scadenza_finale) ms.push({ nome: "Ultimazione lavori (contratto)", data: calc.scadenza_finale.scadenza, stato: calc.scadenza_finale.stato, margine_giorni: calc.scadenza_finale.margine_giorni, fine_prevista: calc.fine });
  ms.forEach((m, k) => (vlines += `<div class="g-ms ${m.stato === "in_ritardo" ? "late" : ""}" data-ms="${k}" style="left:${x(m.data) + px}px"></div>`));

  el.innerHTML = `<div class="g-inner" style="width:${LW + W}px">
    <div class="g-head"><div class="g-left"><span>Lavorazione · squadra</span></div>
      <div class="g-scale" style="width:${W}px">${mesi}${sett}</div></div>
    <div style="position:relative">
      ${rows}
      <div style="position:absolute;left:${LW}px;top:0;width:${W}px;height:${H}px;pointer-events:none">${grid}${off}${vlines}</div>
    </div></div>`;

  const per = Object.fromEntries(piano.attivita.map((a) => [a.id, a]));
  $$(".g-row.att", el).forEach((r) => {
    r.onclick = () => onSelect(r.dataset.id);
    r.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(r.dataset.id); } };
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
  el.scrollLeft = 0;
}

function tipAttivita(a) {
  const lista = (xs, f) => xs.map(f).join(", ");
  return `<b>${esc(a.id)} · ${esc(a.nome)}</b><br>`
    + `<span class="tt-k">Dal</span> ${fmtD(a.inizio)} <span class="tt-k">al</span> ${fmtD(a.fine)} · ${a.durata_giorni} gg lav.<br>`
    + (a.quantita ? `<span class="tt-k">Quantità</span> ${fmtN(a.quantita)} ${esc(a.um)}${a.resa_giornaliera ? ` · resa ${fmtN(a.resa_giornaliera)}/g` : ""}<br>` : "")
    + (a.persone ? `<span class="tt-k">Squadra</span> ${a.persone} pers.${a.composizione_squadra ? " — " + esc(a.composizione_squadra) : ""}<br>` : "")
    + (a.mezzi.length ? `<span class="tt-k">Mezzi</span> ${esc(lista(a.mezzi, (m) => `${m.quantita}× ${m.nome}`))}<br>` : "")
    + (a.critica ? "Percorso critico: nessun margine" : `Margine ${a.margine_giorni} gg lav.`);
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

// Manodopera per mese: il picco settimanale più alto di ogni mese
function drawManodopera(el, risorse) {
  if (!risorse.length) { el.innerHTML = '<p class="muted">Nessun dato.</p>'; return; }
  const mesi = [];
  for (const r of risorse) {
    const d = parseD(r.settimana), k = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    let m = mesi[mesi.length - 1];
    if (!m || m.k !== k) { m = { k, mese: d.getUTCMonth(), anno: d.getUTCFullYear(), v: 0, media: 0, n: 0 }; mesi.push(m); }
    m.v = Math.max(m.v, r.picco); m.media += r.media; m.n++;
  }
  const top = Math.max(...mesi.map((m) => m.v), 20 * 1.15);
  const col = `repeat(${mesi.length}, minmax(22px, 1fr))`;
  el.innerHTML = `<div class="mano-scroll"><div class="mano" style="grid-template-columns:${col}">${mesi.map((m, i) => `<div class="mano-col" data-i="${i}"><span>${m.v}</span><div class="${m.v > 20 ? "over" : ""}" style="height:${Math.max(2, (m.v / top) * 128).toFixed(0)}px"></div></div>`).join("")}</div>
    <div class="mano-x" style="grid-template-columns:${col}">${mesi.map((m, i) => `<span>${MESI[m.mese]}${i === 0 || m.mese === 0 ? " " + String(m.anno).slice(2) : ""}</span>`).join("")}</div></div>`;
  $$(".mano-col", el).forEach((b) => {
    const m = mesi[b.dataset.i];
    b.onmousemove = (e) => showTip(e, `<b>${MESI_LUNGHI[m.mese]} ${m.anno}</b><br><span class="tt-k">Picco</span> ${m.v} operai<br><span class="tt-k">Media</span> ${fmtN(m.media / m.n, 1)} operai`);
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

// --- 5 · Lavorazioni: scheda, video e traccia scritta --------------------------------

const VISTE = [
  ["sez", "Sezione di cantiere", "https://claude.ai/artifact/ATypA7pGMoFYhyjJXEJREh"],
  ["tav", "Tavola tecnica", "https://claude.ai/artifact/K4AvKVadiBQW3FUAiEPgDZ"],
  ["iso", "Plastico isometrico", "https://claude.ai/artifact/SYfsm8A4d7nsVaTFZtp2Xw"],
];
const PUBBLICO = [["op", "Operaio", "Cosa fare passo per passo, in cantiere."], ["at", "Assistente tecnico", "Passi, tolleranze e controlli da verificare."], ["pm", "PM", "Tempi, costi, rischi e impatto sulle scadenze."]];

// Traccia scritta del video «FONDAZIONI: PLINTI E TRAVI»
const FASI_FONDAZIONI = [
  { n: "1", t: "Tracciamento", g: "A · Plinti di fondazione", c: "Il topografo, con la stazione totale, materializza a terra gli assi dei plinti con picchetti e fili tesi tra le “modine” (cavalletti di riferimento posti fuori dallo scavo). Fissa poi la quota di riferimento.", m: "Stazione totale o livello, picchetti, modine, filo, bomboletta spray.", k: ["Assi e quote confrontati con la tavola delle fondazioni", "Distanze tra i plinti e diagonali"] },
  { n: "2", t: "Scavo", g: "A · Plinti di fondazione", c: "L’escavatore scava a sezione obbligata fino alla quota di imposta. L’ultimo tratto si rifinisce a mano o con benna liscia, per non smuovere il terreno del fondo.", m: "Escavatore, camion per il trasporto del materiale, operatore a terra.", k: ["Pareti stabili (scarpa o sbadacchiature se servono)", "Fondo pulito e piano", "Quota di imposta raggiunta", "Terreno conforme alla relazione geotecnica"] },
  { n: "3", t: "Magrone", g: "A · Plinti di fondazione", c: "Si getta sul fondo uno strato di calcestruzzo magro, di solito circa 10 cm, e lo si livella con la staggia. Serve a dare un piano pulito e in quota su cui appoggiare l’armatura.", m: "Autobetoniera, pompa o canala, staggia.", k: ["Spessore", "Planarità", "Quota del piano finito"] },
  { n: "4", t: "Armatura", g: "A · Plinti di fondazione", c: "Si posano i distanziatori sul magrone. Poi la gru cala la gabbia d’armatura, preassemblata o legata sul posto, completa dei ferri di ripresa (le “chiamate”) per il pilastro soprastante.", m: "Gru o autogru, ferraioli, distanziatori, filo per legature.", k: ["Diametri, numero e passo dei ferri secondo la tavola", "Copriferro garantito su tutte le facce", "Posizione e lunghezza delle riprese per il pilastro"] },
  { n: "4b", t: "Posa armatubo", g: "A · Plinti di fondazione", c: "Tra armatura e casseratura si posano gli armatubo: tubi corrugati verticali, centrati con una dima sagomata sugli assi del pilastro prefabbricato, legati alla gabbia e tappati in testa.", m: "Armatubo (tubi corrugati), dima sagomata, legature, livella, tappi.", k: ["Posizione e interasse dei tubi come da dima e tavola", "Verticalità e quota della testa dei tubi", "Tubi tappati e ben fissati: non si spostano durante il getto"] },
  { n: "5", t: "Casseratura", g: "A · Plinti di fondazione", c: "Si montano i pannelli ai lati della gabbia, fissati con puntelli e tiranti. Le facce interne si trattano con disarmante.", m: "Casseri (pannelli metallici o in legno), puntelli, tiranti, disarmante.", k: ["Verticalità", "Dimensioni interne", "Stabilità e tenuta dei giunti (il cassero non deve perdere boiacca)"] },
  { n: "6", t: "Getto", g: "A · Plinti di fondazione", c: "Con la pompa si getta il calcestruzzo a strati, vibrando ogni strato con l’ago vibrante in punti diversi.", m: "Autobetoniera, autopompa, ago vibrante.", k: ["Bolla di consegna: classe di resistenza, esposizione e consistenza conformi", "Prelievo dei cubetti", "Nessuna caduta da altezze eccessive", "Vibrazione senza toccare i ferri", "Superficie superiore finita in quota"] },
  { n: "7", t: "Maturazione e disarmo", g: "A · Plinti di fondazione", c: "Si lascia maturare il getto mantenendolo umido, soprattutto se fa caldo. Si tolgono tiranti e casseri solo dopo il tempo previsto.", m: "Acqua o teli per la stagionatura, attrezzi per lo smontaggio.", k: ["Tempo minimo di disarmo rispettato", "Superfici senza nidi di ghiaia", "Pulizia e accatastamento dei casseri per il riuso"] },
  { n: "8", t: "Travi", g: "B · Travi di collegamento (cordoli)", c: "Le travi seguono lo stesso ciclo dei plinti, lungo la linea che unisce due plinti: scavo a sezione obbligata fino alla quota della trave; magrone sul fondo; armatura collegata alle armature dei plinti, rispettando sovrapposizioni e ancoraggi; casseratura delle sponde; getto e vibrazione, poi maturazione e disarmo.", m: "Gli stessi dei plinti.", k: ["Nodo trave-plinto presidiato: lunghezze di sovrapposizione e di ancoraggio", "Allineamento e quota delle sponde"] },
  { n: "9", t: "Lavorazioni in parallelo", g: "C · Organizzazione e chiusura", c: "Nel programma le fasi si sovrappongono. Mentre si fanno casseri e getto dei plinti, si sta già scavando per le travi, e la squadra dei ferraioli passa dai plinti alle travi. L’unica cosa che non si comprime è la maturazione dei getti: in quei giorni si lavora altrove.", m: "", k: ["La maturazione dei getti non si comprime"] },
  { n: "10", t: "Rinterro", g: "C · Organizzazione e chiusura", c: "A fondazioni disarmate e controllate, si riempie lo scavo a strati e si compatta ogni strato. L’ultimo strato si compatta con la piastra vibrante.", m: "Escavatore o miniescavatore, piastra vibrante (o rullo).", k: ["Materiale idoneo", "Spessore degli strati", "Compattazione", "Nessun urto sulle riprese dei pilastri"] },
  { n: "11", t: "Punti critici", g: "C · Organizzazione e chiusura", c: "Da presidiare sempre (scena finale del filmato).", m: "", k: ["Copriferro garantito dai distanziatori su tutte le facce", "Casseri stabili e a tenuta, prima e durante il getto", "Disarmo solo dopo la maturazione prevista"] },
];

const faseDi = (piano, a) => piano.fasi.find((f) => f.codice === a.fase);
function isFondazione(piano, a) {
  const f = faseDi(piano, a);
  return /fondaz|plint|magron|armatub|cordol|trav[ei] (rovesc|di collegamento|di fondazione)/i.test(`${a.nome} ${f ? f.nome : ""}`);
}
function capitoloDi(a) {
  const n = a.nome.toLowerCase();
  const regole = [[/tracciam/, "Tracciamento"], [/rinterr|reinterr/, "Rinterro"], [/scav/, "Scavo"], [/magron/, "Magrone"], [/armatub/, "Posa armatubo"],
    [/casser/, "Casseratura"], [/disarm|maturaz|stagion/, "Maturazione e disarmo"], [/gett|calcestruzz|\bcls\b/, "Getto"], [/armatur|ferr|gabbi|acciaio/, "Armatura"], [/trav|cordol/, "Travi"]];
  const r = regole.find(([re]) => re.test(n));
  return r ? r[1] : null;
}
function ordinaAttivita(piano) {
  const ordine = Object.fromEntries(piano.fasi.map((f, i) => [f.codice, i]));
  return [...piano.attivita].sort((a, b) => (ordine[a.fase] ?? 99) - (ordine[b.fase] ?? 99) || a.inizio.localeCompare(b.inizio) || a.id.localeCompare(b.id));
}
function squadraDi(a, scheda) {
  if (scheda && scheda.squadra && scheda.squadra.length) return scheda.squadra.map((s) => [s.ruolo, s.numero]);
  const parti = (a.composizione_squadra || "").split(/[,;+]| e /).map((s) => s.trim()).filter(Boolean);
  const righe = parti.map((p) => { const m = p.match(/^(\d+)\s*(?:x|×)?\s*(.+)$/i) || p.match(/^(.+?)\s*(?:x|×|:)?\s*(\d+)$/i); return m ? (/^\d/.test(m[1]) ? [m[2], Number(m[1])] : [m[1], Number(m[2])]) : [p, ""]; });
  return righe.length ? righe : [["Operai", a.persone || "—"]];
}

async function sezioneLavorazioni(sec, ctx) {
  const { c, prog } = ctx;
  if (!prog) {
    testata(intestazione({ eyebrow: `Commessa ${sigla(c)}`, titolo: html`Schede delle <b>lavorazioni</b>`, sotto: "Ogni lavorazione del Gantt ha la sua scheda: passi, squadra, mezzi, sicurezza e video della fase." }));
    sec.innerHTML = String(html`<div class="card empty"><div class="heading-md">Prima serve il Gantt</div><p>Le schede nascono dalle lavorazioni del programma lavori.</p><a href="#/c/${c.id}/programma">Vai a Gantt e risorse →</a></div>`);
    return;
  }
  const piano = prog.piano;
  const att = ordinaAttivita(piano);
  const oggi = isoD(new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())));
  const a = att.find((x) => x.id === ctx.sub) || attivitaScelta(prog) || att.find((x) => x.inizio <= oggi && x.fine >= oggi) || att[0];
  sessionStorage.setItem(selKey(prog), a.id);
  const idx = att.indexOf(a);
  const fase = faseDi(piano, a);
  const aud = localStorage.getItem("pubblico") || "op";
  const fond = isFondazione(piano, a);
  const cap = fond ? capitoloDi(a) : null;
  let scheda = null;
  try { scheda = (await api("GET", `/api/programmi/${prog.id}/schede/${encodeURIComponent(a.id)}`)).scheda; } catch { /* scheda non ancora generata */ }

  const rif = (scheda && scheda.riferimenti) || (a.voci_cme.length ? `voci CME ${a.voci_cme.slice(0, 3).join(", ")}${a.voci_cme.length > 3 ? "…" : ""}` : "");
  testata(html`<div class="intesta">
    <div class="intesta-txt">
      <div class="eyebrow">${sigla(c)} · Lavorazione ${idx + 1} di ${att.length}${fase ? ` · ${fase.nome}` : ""}</div>
      <h1 class="titolo forte">${a.nome}</h1>
      <div class="sotto">${fmtD(a.inizio)} – ${fmtD(a.fine)} · ${a.persone || "—"} operai${rif ? ` · ${rif}` : ""}${a.critica ? html` · <strong class="bad">percorso critico</strong>` : ""}</div>
    </div>
    <div class="pubblico"><span class="caption">Mostra la scheda per</span>
      <div class="chips">${PUBBLICO.map(([k, l]) => html`<button class="pill ${aud === k ? "on" : ""}" data-aud="${k}">${l}</button>`)}</div></div>
  </div>`);

  // macroaree = fasi del Gantt
  const areaKey = `area-${prog.id}`;
  const aperta = sessionStorage.getItem(areaKey) ?? a.fase;
  const fasiUsate = piano.fasi.filter((f) => att.some((x) => x.fase === f.codice));
  const passi = scheda && scheda.passi && scheda.passi.length ? scheda.passi
    : [{ titolo: a.nome, operaio: a.descrizione || "Descrizione non disponibile.", tecnico: a.note || a.descrizione || "" }];
  const passoKey = `passo-${prog.id}-${a.id}`;
  let passo = Math.min(Number(sessionStorage.getItem(passoKey) || 0), passi.length - 1);
  const testoPasso = (p) => (aud === "at" ? p.tecnico || p.operaio : p.operaio);
  const fattiKey = `fasi-fatte-${prog.id}`;
  const fatti = JSON.parse(localStorage.getItem(fattiKey) || "{}");
  const vista = localStorage.getItem("vista-video") || "sez";
  const V = VIDEO_FONDAZIONI;
  const capObj = cap ? V.PV_CH.find((q) => q.c === cap) : null;

  sec.innerHTML = String(html`
    <section class="card macro">
      <div class="macro-head"><span class="label">Lavorazioni della commessa · scegli una macroarea</span><a href="#/c/${c.id}/programma">← Torna al Gantt</a></div>
      <div class="chips">${fasiUsate.map((f) => { const n = att.filter((x) => x.fase === f.codice).length, on = f.codice === aperta;
        return html`<button class="macro-btn ${on ? "on" : ""}" data-area="${f.codice}" aria-expanded="${on}"><span>${on ? "▾" : "▸"}</span>${f.nome}<span class="cnt">${n} ${n === 1 ? "lavorazione" : "lavorazioni"}</span></button>`; })}</div>
      ${fasiUsate.some((f) => f.codice === aperta) ? html`<div class="lav-list">${att.filter((x) => x.fase === aperta).map((x) => html`<a class="lav-chip ${x.id === a.id ? "on" : ""}" href="#/c/${c.id}/lavorazioni/${encodeURIComponent(x.id)}"><span class="dot ${x.critica ? "crit" : ""}"></span>${x.nome}</a>`)}</div>` : ""}
    </section>
    <div class="g3" style="margin-top:var(--space-5)">
      <div class="span2 colonna">
        ${fond ? html`
          <div class="pv" id="pv">
            <div class="pv-stage"><div class="pv-cam"></div><div class="pv-fade"></div>
              <div class="pv-text"><p class="pv-eb"></p><p class="pv-ti"></p><p class="pv-sub"></p><div class="pv-ctl"></div></div>
              <div class="pv-badges"><span class="pv-seg"></span><span class="pv-name"></span></div>
            </div>
            <div class="pv-bar"><button class="pv-play" aria-label="Riproduci">${raw(I.play)}${raw(I.pause)}</button><span class="pv-time"></span><div class="pv-prog"><div></div></div>
              <button class="pv-full" hidden>Torna al video integrale</button><span class="pv-pill">Musica nel video completo</span></div>
          </div>
          <section class="video-box">
            <div class="vb-head"><div><div class="label">Video della fase</div><h2 class="heading-md">LAVORAZIONI DA EFFETTUARE - FONDAZIONI: PLINTI E TRAVI</h2></div><span class="caption" style="font-size:13px">${V.orologio(V.PV_END)} · ${V.PV_CH.length} capitoli · musica</span></div>
            <div><div class="caption vb-lab">Scegli come vederlo</div><div class="chips">${VISTE.map(([k, l]) => html`<button class="pill arancio ${k === vista ? "on" : ""}" data-vista="${k}">${l}</button>`)}</div></div>
            <div><div class="caption vb-lab">Capitoli: clicca una fase per vedere solo quel tratto nel player</div>
              <div class="chips" id="capitoli">${V.PV_CH.map((q, i) => html`<button class="pill small" data-cap="${i}">${V.orologio(q.start)} · ${q.c}</button>`)}</div></div>
            <div class="vb-foot"><a class="btn btn-dark" id="video-link" href="${VISTE.find((v) => v[0] === vista)[2]}" target="_blank" rel="noopener">${raw(I.play)} Apri il video completo con musica</a>
              <span>${cap ? html`Questa lavorazione è il capitolo <b>${cap}</b>` : "Questa lavorazione fa parte delle fondazioni: guarda il video integrale"}</span></div>
          </section>
          <section class="card top ok">
            <div class="card-head" style="flex-wrap:wrap"><div><div class="label">Traccia scritta</div><h2 class="heading-md">FASI DI LAVORAZIONE - FONDAZIONI: PLINTI E TRAVI</h2></div>
              <span><strong class="good">${FASI_FONDAZIONI.filter((f) => fatti[f.n]).length}</strong> di ${FASI_FONDAZIONI.length} eseguite</span></div>
            <div class="fasi">${FASI_FONDAZIONI.map((f) => html`<article class="fase-item ${f.t === cap ? "on" : ""}">
              <span class="num">${f.n}</span>
              <div class="grow">
                <div class="fase-top"><div><div class="label">${f.g}</div><strong>${f.t}</strong></div>
                  <button class="pill small ${fatti[f.n] ? "fatto" : ""}" data-fatto="${f.n}">${fatti[f.n] ? "Eseguita" : "Segna come eseguita"}</button></div>
                <p><b>Cosa si fa:</b> ${f.c}</p>
                ${f.m ? html`<p><b>Mezzi:</b> ${f.m}</p>` : ""}
                <p><b>Controlli:</b></p><ul class="plain">${f.k.map((k) => html`<li>${k}</li>`)}</ul>
              </div></article>`)}</div>
          </section>`
        : html`<div class="illustra">
            <div class="ill-stage">
              <div class="pv-badges"><span class="pv-seg">Passo ${passo + 1} · ${passi[passo].titolo}</span><span class="pv-name">Scheda illustrata</span></div>
              <div class="ill-num">${passo + 1}<span>/${passi.length}</span></div>
              <div class="ill-txt">${testoPasso(passi[passo])}</div>
            </div>
            <div class="pv-bar"><button class="btn btn-icon ill-nav" id="ill-prev" aria-label="Passo precedente" ${passo === 0 ? "disabled" : ""}>‹</button>
              <button class="btn btn-icon ill-nav" id="ill-next" aria-label="Passo successivo" ${passo >= passi.length - 1 ? "disabled" : ""}>›</button>
              <span>Passo ${passo + 1} di ${passi.length}</span><div class="pv-prog"><div style="width:${(((passo + 1) / passi.length) * 100).toFixed(1)}%"></div></div>
              <span class="pv-pill">Il video c’è per le fondazioni</span></div>
          </div>`}
        <section class="card">
          <div class="card-head" style="flex-wrap:wrap"><h2 class="card-title">Descrizione della lavorazione</h2><span class="caption" style="font-size:13px">${PUBBLICO.find((p) => p[0] === aud)[2]}</span></div>
          <div class="passi-list">${passi.map((p, i) => html`<button class="passo-item ${i === passo ? "on" : ""}" data-passo="${i}"><span class="num">${i + 1}</span>
            <span class="grow"><strong>${p.titolo}</strong><span>${testoPasso(p)}</span></span></button>`)}</div>
          ${!scheda ? html`<div class="note info" style="margin-top:var(--space-3)">${raw(I.spark)}<div style="flex:1">Claude può scrivere la scheda completa di questa lavorazione: passi per l’operaio e per il tecnico, controlli, DPI ed errori da evitare, dai documenti della commessa.</div>
            <button class="btn btn-primary" id="gen-scheda" ${state.me.ai ? "" : "disabled"}>${raw(I.spark)} Genera la scheda</button></div>`
            : html`<div class="caption" style="margin-top:var(--space-3)">Scheda scritta da Claude dai documenti della commessa: va verificata dal tecnico. <button class="linkbtn" id="gen-scheda">Riscrivi</button></div>`}
        </section>
      </div>
      <aside class="colonna">
        ${aud === "pm" ? html`<section class="dark pm-box"><div class="eyebrow glow">PER IL PM</div>
          ${riga("Resa", a.resa_giornaliera ? `${fmtN(a.resa_giornaliera)} ${a.um}/giorno` : `${a.durata_giorni} giorni lavorativi`)}
          ${riga("Durata", `${a.durata_giorni} giorni lavorativi`)}
          ${riga("Margine sulla scadenza", a.critica ? "0 giorni (percorso critico)" : `${a.margine_giorni} giorni`)}
          ${riga("Rischio", scheda ? scheda.rischio : "Genera la scheda per la stima")}</section>` : ""}
        <section class="card top"><h2 class="card-title">Squadra</h2><div class="kvs">${squadraDi(a, scheda).map(([r, n]) => riga(r.charAt(0).toUpperCase() + r.slice(1), String(n)))}</div></section>
        <section class="card"><h2 class="card-title">Mezzi e attrezzature</h2><div>${listaMezzi(a) || "—"}</div></section>
        <section class="card"><h2 class="card-title">Materiali</h2>
          ${a.materiali.length ? html`<div class="kvs">${a.materiali.map((m) => riga(m.nome, m.quantita ? `${fmtN(m.quantita)} ${m.um || ""}` : m.specifica || "—"))}</div>` : html`<div>—</div>`}</section>
        <section class="card"><h2 class="card-title">Sicurezza (DPI)</h2>
          ${scheda && scheda.dpi.length ? html`<div class="chips">${scheda.dpi.map((d) => html`<span class="dpi">${d}</span>`)}</div>` : html`<div class="caption" style="font-size:13px">Arrivano con la scheda generata.</div>`}</section>
        ${scheda && scheda.controlli.length && aud !== "op" ? html`<section class="card top ok"><h2 class="card-title">Controlli</h2>${scheda.controlli.map((x) => html`<div class="check-row">${raw(I.check)}<span>${x}</span></div>`)}</section>` : ""}
        <section class="err-box"><h2 class="card-title">${fond ? "Punti critici da presidiare" : "Errori da evitare"}</h2>
          ${(scheda ? scheda.errori : fond ? FASI_FONDAZIONI[11].k : []).map((x) => html`<div>${x}</div>`)}
          ${!scheda && !fond ? html`<div class="caption" style="font-size:13px">Arrivano con la scheda generata.</div>` : ""}</section>
      </aside>
    </div>`);

  // interazioni
  $$("[data-aud]").forEach((b) => (b.onclick = () => { localStorage.setItem("pubblico", b.dataset.aud); render(); }));
  $$("[data-area]").forEach((b) => (b.onclick = () => { sessionStorage.setItem(areaKey, b.dataset.area === aperta ? "" : b.dataset.area); render(); }));
  $$("[data-passo]").forEach((b) => (b.onclick = () => { sessionStorage.setItem(passoKey, b.dataset.passo); render(); }));
  const vai = (d) => { sessionStorage.setItem(passoKey, String(passo + d)); render(); };
  if ($("#ill-prev")) { $("#ill-prev").onclick = () => vai(-1); $("#ill-next").onclick = () => vai(1); }
  const gen = $("#gen-scheda");
  if (gen) gen.onclick = async () => {
    gen.disabled = true; gen.innerHTML = '<span class="spin"></span> Claude sta scrivendo la scheda…';
    try { await api("POST", `/api/programmi/${prog.id}/schede/${encodeURIComponent(a.id)}`); toast("Scheda pronta."); }
    catch (e) { toast(e.message, true); }
    render();
  };
  $$("[data-fatto]").forEach((b) => (b.onclick = () => { fatti[b.dataset.fatto] = !fatti[b.dataset.fatto]; localStorage.setItem(fattiKey, JSON.stringify(fatti)); render(); }));

  if (fond) {
    const evidenzia = (ch) => $$("#capitoli [data-cap]").forEach((b) => b.classList.toggle("on", V.PV_CH[b.dataset.cap] === ch));
    const player = V.monta($("#pv"), { vista, nome: VISTE.find((v) => v[0] === vista)[1], onCapitolo: evidenzia });
    if (capObj) player.tratto(capObj.start, capObj.start + capObj.dur, capObj.start + capObj.dur * 0.55, false);
    $$("[data-cap]").forEach((b) => (b.onclick = () => { const q = V.PV_CH[b.dataset.cap]; player.tratto(q.start, q.start + q.dur); }));
    $$("[data-vista]").forEach((b) => (b.onclick = () => {
      const v = VISTE.find((x) => x[0] === b.dataset.vista);
      localStorage.setItem("vista-video", v[0]);
      $$("[data-vista]").forEach((x) => x.classList.toggle("on", x === b));
      $("#video-link").href = v[2];
      player.vista(v[0], v[1]);
    }));
  }
}

// --- 4 · Avanzamento: programmato e realizzato, giorno per giorno ------------------------

async function sezioneAvanzamento(sec, ctx) {
  const { c, prog } = ctx;
  if (!prog) {
    testata(intestazione({ eyebrow: `Commessa ${sigla(c)}`, titolo: html`<b>Avanzamento</b> lavori`, sotto: "Programmato e realizzato, giorno per giorno." }));
    sec.innerHTML = String(html`<div class="card empty"><div class="heading-md">Prima serve il Gantt</div><p>L’avanzamento si confronta con il programma lavori.</p><a href="#/c/${c.id}/programma">Vai a Gantt e risorse →</a></div>`);
    return;
  }
  const piano = prog.piano;
  const av = await api("GET", `/api/programmi/${prog.id}/avanzamento`);
  const giorni = av.giorni_lavorativi;
  const reg = {};
  av.registrazioni.forEach((r) => ((reg[r.attivita_id] = reg[r.attivita_id] || {})[r.giorno] = r.quantita));
  const now = new Date();
  const oggi = isoD(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  const fasiUsate = piano.fasi.filter((f) => piano.attivita.some((a) => a.fase === f.codice));
  const faseKey = `avfase-${prog.id}`;
  const corrente = (f) => piano.attivita.some((a) => a.fase === f.codice && a.inizio <= oggi && a.fine >= oggi);
  const fase = fasiUsate.find((f) => f.codice === sessionStorage.getItem(faseKey)) || fasiUsate.find((f) => /fondaz/i.test(f.nome)) || fasiUsate.find(corrente) || fasiUsate[0];
  const atts = piano.attivita.filter((a) => a.fase === fase.codice).sort((a, b) => a.inizio.localeCompare(b.inizio) || a.id.localeCompare(b.id));

  // giorno di cantiere di oggi (ultimo giorno lavorativo non futuro)
  let iOggi = -1;
  giorni.forEach((g, i) => { if (g <= oggi) iOggi = i; });
  const giornoOggi = giorni[iOggi];
  const fInizio = atts.reduce((m, a) => (a.inizio < m ? a.inizio : m), atts[0].inizio);
  const fFine = atts.reduce((m, a) => (a.fine > m ? a.fine : m), atts[0].fine);
  const finestra = giorni.filter((g) => g >= fInizio && g <= fFine);

  const righe = atts.map((a) => {
    const gg = giorni.filter((g) => g >= a.inizio && g <= a.fine);
    const tot = a.quantita || a.durata_giorni;
    const um = a.quantita ? a.um : "gg";
    const per = tot / Math.max(1, gg.length);
    const fatti = reg[a.id] || {};
    const cumP = per * gg.filter((g) => g <= oggi).length;
    const cumA = Object.entries(fatti).filter(([g]) => g <= oggi).reduce((s, [, v]) => s + v, 0);
    const iniziata = a.inizio <= oggi;
    const delta = cumA - cumP;
    const tol = Math.max(per * 0.25, tot * 0.005);
    const late = iniziata && delta < -tol, early = delta > tol;
    const giorniRit = late ? -delta / per : 0;
    const badge = !iniziata ? [`neutral`, `Parte il ${fmtD(a.inizio).slice(0, 5)}`]
      : cumA >= tot - 1e-9 ? ["ok", "Completata"]
      : late ? ["err", `In ritardo: ${fmtN(-delta, 1)} ${um} (≈ ${fmtN(giorniRit, 1)} g)`]
      : early ? ["ok", `In anticipo: +${fmtN(delta, 1)} ${um}`] : ["neutral", "In linea"];
    return { a, gg, tot, um, per, fatti, cumP, cumA, late, giorniRit, badge, attiva: giornoOggi && a.inizio <= giornoOggi && (a.fine >= giornoOggi || cumA < tot) };
  });
  const completate = righe.filter((r) => r.cumA >= r.tot - 1e-9).length;
  const perc = righe.length ? Math.round((righe.reduce((s, r) => s + Math.min(1, r.cumA / r.tot), 0) / righe.length) * 100) : 0;
  const peggio = righe.filter((r) => r.late).sort((x, y) => y.giorniRit - x.giorniRit)[0];
  const ritardoMax = peggio ? Math.ceil(peggio.giorniRit) : 0;
  const iFine = giorni.indexOf(fFine);
  const fineStimata = iFine >= 0 && giorni[iFine + ritardoMax] ? giorni[iFine + ritardoMax] : fFine;
  const primoLav = atts[0];

  testata(intestazione({
    eyebrow: `Commessa ${sigla(c)} · ${fase.nome}`, titolo: html`Avanzamento <b>${fase.nome.toLowerCase()}</b>`,
    sotto: "Programma ricavato dal computo metrico e dal Gantt, confrontato ogni giorno con quanto eseguito.",
    azioni: html`<a class="link-forte" href="#/c/${c.id}/lavorazioni/${encodeURIComponent(primoLav.id)}">Schede e video delle fasi →</a>`,
  }));

  const dd = (g) => { const d = parseD(g); return d.getUTCDate(); };
  const meseCambia = (g, i) => i === 0 || parseD(g).getUTCMonth() !== parseD(finestra[i - 1]).getUTCMonth();
  const colonne = `repeat(${finestra.length}, minmax(34px, 1fr))`;
  const pct = (g) => (100 * Math.max(0, finestra.indexOf(g))) / finestra.length;
  const passoDi = (r) => (r.per >= 20 ? Math.round(r.per / 10) : 1);

  sec.innerHTML = String(html`
    <div class="chips fasi-scelta"><span class="caption" style="font-size:13px">Fase:</span>${fasiUsate.map((f) => html`<button class="pill ${f.codice === fase.codice ? "on" : ""}" data-fase="${f.codice}">${f.nome}</button>`)}</div>
    <section class="dark banner av-kpi">
      <div class="kpi"><div class="k">Oggi</div><div class="v">${fmtDshort(oggi)}${iOggi >= 0 && oggi >= piano.calcolo.inizio ? ` · giorno ${iOggi + 1}` : ""}</div></div>
      <div class="kpi"><div class="k">Lavorazioni finite</div><div class="v">${completate} su ${righe.length}</div></div>
      <div class="kpi"><div class="k">Avanzamento fase</div><div class="v">${perc}%</div></div>
      <div class="kpi"><div class="k">Fine fase prevista</div><div class="v accent">${fmtD(fineStimata)}</div></div>
      <div class="guardare"><div class="eyebrow glow">DA GUARDARE</div><div>${peggio ? `${peggio.a.nome} · ${peggio.badge[1]}` : oggi < fInizio ? `La fase parte il ${fmtD(fInizio)}` : "Tutto in linea con il programma"}</div></div>
    </section>
    <div class="g3" style="margin-top:var(--space-5)">
      <section class="card top ok">
        <div class="card-head"><h2 class="card-title">Quantità dal computo metrico</h2><span class="caption">${righe.length} lavorazioni</span></div>
        <div class="kvs">${righe.map((r) => html`<div class="kv"><span>${r.a.nome}${r.a.voci_cme.length ? html`<span class="caption" style="display:block">voce ${r.a.voci_cme.slice(0, 2).join(", ")}${r.a.voci_cme.length > 2 ? "…" : ""}</span>` : ""}</span><strong>${fmtN(r.tot)} ${r.um}</strong></div>`)}</div>
      </section>
      <section class="card top span2">
        <div class="card-head"><h2 class="card-title">Programma della fase</h2><span class="caption">${fmtD(fInizio)} → ${fmtD(fFine)} · ${finestra.length} giorni lavorativi</span></div>
        <div class="mini-gantt">
          ${righe.map((r) => html`<div class="mg-row"><span class="mg-n" title="${r.a.nome}">${r.a.nome}</span>
            <div class="mg-track"><div class="mg-bar ${r.a.critica ? "crit" : ""}" style="left:${pct(r.gg[0] || r.a.inizio).toFixed(2)}%;width:${Math.max(1, (100 * r.gg.length) / finestra.length).toFixed(2)}%"></div>
              ${giornoOggi >= fInizio && giornoOggi <= fFine ? html`<div class="mg-oggi" style="left:${pct(giornoOggi).toFixed(2)}%"></div>` : ""}</div>
            <span class="mg-span">${fmtD(r.a.inizio).slice(0, 5)} → ${fmtD(r.a.fine).slice(0, 5)}</span></div>`)}
        </div>
        <p class="caption" style="margin:0;font-size:13px">Date dal Gantt: le lavorazioni si sovrappongono come nel programma. In rosso quelle sul percorso critico; la riga verticale è oggi.</p>
      </section>
    </div>
    <section class="card" style="margin-top:var(--space-5)">
      <div class="card-head" style="flex-wrap:wrap;align-items:flex-end">
        <div><h2 class="card-title">Programmato e realizzato, giorno per giorno</h2><div class="caption" style="font-size:13px">Per ogni lavorazione: in alto la quantità da fare quel giorno, sotto quella fatta davvero. Clicca una casella passata per correggerla.</div></div>
        <div class="legend"><span><i class="sq" style="background:var(--info-soft)"></i>Programmato</span><span><i class="sq" style="background:var(--success-soft)"></i>Fatto, in linea</span><span><i class="sq" style="background:var(--danger-soft)"></i>Fatto, sotto programma</span><span><i class="vl" style="background:var(--orange)"></i>Oggi</span></div>
      </div>
      <div class="pr-scroll" id="pr-scroll"><div class="pr" style="min-width:${250 + 250 + finestra.length * 34}px">
        <div class="pr-row pr-head"><span class="pr-n label">Lavorazione</span>
          <div class="pr-days" style="grid-template-columns:${colonne}">${finestra.map((g, i) => html`<span class="${g === giornoOggi ? "oggi" : ""}" title="${fmtD(g)}">${meseCambia(g, i) ? html`<em>${MESI[parseD(g).getUTCMonth()]}</em>` : ""}${dd(g)}</span>`)}</div>
          <span class="pr-st label">Stato · registra oggi</span></div>
        ${righe.map((r) => {
          let cumP = 0, cumA = 0;
          const celle = finestra.map((g) => {
            const p = r.gg.includes(g) ? r.per : 0;
            cumP += p;
            const fut = g > oggi;
            const v = r.fatti[g];
            if (v !== undefined) cumA += v;
            const ok = cumA >= cumP - r.per * 0.25;
            return { g, p, v, fut, ok };
          });
          return html`<div class="pr-row" data-att="${r.a.id}">
            <div class="pr-n"><strong>${r.a.nome}</strong>
              <span class="caption" style="font-size:12px;color:var(--text)">Fatti ${fmtN(r.cumA, 1)} · da programma ${fmtN(r.cumP, 1)} · totale ${fmtN(r.tot)} ${r.um}</span>
              <div class="pr-bar"><div style="width:${Math.min(100, (100 * r.cumA) / r.tot).toFixed(1)}%"></div><i style="left:${Math.min(100, (100 * r.cumP) / r.tot).toFixed(1)}%"></i></div></div>
            <div class="pr-cells">
              <div class="pr-days" style="grid-template-columns:${colonne}">${celle.map((x) => html`<span class="p ${x.p ? "on" : ""} ${x.g === giornoOggi ? "oggi" : ""}">${x.p ? fmtN(x.p, 1) : ""}</span>`)}</div>
              <div class="pr-days" style="grid-template-columns:${colonne}">${celle.map((x) => html`<button class="a ${x.fut ? "fut" : x.v !== undefined || (x.p && x.g !== giornoOggi) ? (x.ok ? "ok" : "ko") : ""} ${x.g === giornoOggi ? "oggi" : ""}" data-g="${x.g}" ${x.fut ? "disabled" : ""} title="${fmtD(x.g)}">${x.v !== undefined ? fmtN(x.v, 1) : ""}</button>`)}</div>
            </div>
            <div class="pr-st"><span class="tag ${r.badge[0]}">${r.badge[1]}</span>
              ${r.attiva ? html`<div class="oggi-ctl"><span>Oggi</span><button class="btn mini" data-dec aria-label="Meno ${passoDi(r)}">−</button><input class="input mini" type="number" min="0" step="any" value="${r.fatti[giornoOggi] ?? ""}" placeholder="0" aria-label="Quantità fatta oggi" data-oggi><button class="btn mini" data-inc aria-label="Più ${passoDi(r)}">+</button><span>su ${fmtN(r.gg.includes(giornoOggi) ? r.per : 0, 1)}</span></div>` : ""}
            </div></div>`;
        })}
      </div></div>
    </section>`);

  // scorre alla colonna di oggi
  const sc = $("#pr-scroll"), co = $(".pr-head .oggi", sc);
  if (co) sc.scrollLeft = Math.max(0, co.offsetLeft - 250 - sc.clientWidth / 3);

  $$("[data-fase]").forEach((b) => (b.onclick = () => { sessionStorage.setItem(faseKey, b.dataset.fase); render(); }));
  const salva = (aid, giorno, quantita) => guarded(async () => {
    await api("PUT", `/api/programmi/${prog.id}/avanzamento`, { attivita_id: aid, giorno, quantita });
    sezioneAvanzamento(sec, ctx);
  });
  $$(".pr-row[data-att]").forEach((row) => {
    const r = righe.find((x) => x.a.id === row.dataset.att);
    const inp = $("[data-oggi]", row);
    if (inp) {
      let timer = null;
      const invia = () => { clearTimeout(timer); timer = setTimeout(() => salva(r.a.id, giornoOggi, inp.value === "" ? null : Math.max(0, Number(inp.value))), 500); };
      inp.oninput = invia;
      $("[data-dec]", row).onclick = () => { inp.value = Math.max(0, (Number(inp.value) || 0) - passoDi(r)); invia(); };
      $("[data-inc]", row).onclick = () => { inp.value = (Number(inp.value) || 0) + passoDi(r); invia(); };
    }
    $$("button.a[data-g]", row).forEach((b) => (b.onclick = () => {
      const v = prompt(`${r.a.nome}\nQuantità fatta il ${fmtD(b.dataset.g)} (${r.um}). Lascia vuoto per cancellare.`, r.fatti[b.dataset.g] ?? "");
      if (v === null) return;
      const n = v.trim() === "" ? null : Number(v.replace(",", "."));
      if (n !== null && (isNaN(n) || n < 0)) { toast("Scrivi un numero valido.", true); return; }
      salva(r.a.id, b.dataset.g, n);
    }));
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
