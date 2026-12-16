// Motori di disegno dei video «FONDAZIONI: PLINTI E TRAVI» (dalla tela Alma Agorà).
// Ogni motore disegna la scena in SVG e la aggiorna fase per fase.
(function () {
const ENGINES = {};
ENGINES.sez = (function () {
// Sezione di cantiere: due plinti e la trave che li collega, visti in sezione.
const SG = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
var __W = {
  world(kit) {
    const P = [290, 930], FLOOR = 830, TOP = 470;
    let m = '<svg class="art" viewBox="0 0 1920 1080">';
    m += '<g class="sz-terreno"><rect x="-200" y="470" width="2320" height="700" style="fill:var(--earth)"/>';
    for (let i = 0; i < 6; i++) { const y = 545 + i * 92; m += '<path d="M-200 ' + y + ' Q300 ' + (y - 16) + ' 700 ' + (y + 8) + ' T1500 ' + (y - 6) + ' T2200 ' + y + '" style="fill:none;stroke:var(--earth2);stroke-width:3;opacity:.55"/>'; }
    const r = kit.rng(7);
    for (let i = 0; i < 40; i++) m += '<circle cx="' + (r() * 1300).toFixed(0) + '" cy="' + (500 + r() * 560).toFixed(0) + '" r="' + (3 + r() * 5).toFixed(1) + '" style="fill:var(--earth2);opacity:.5"/>';
    m += '<rect x="-200" y="462" width="2320" height="10" style="fill:var(--earth2)"/></g>';
    P.forEach((px) => { m += '<rect class="sz-pit" x="' + (px - 150) + '" y="470" width="300" height="0" style="fill:var(--air)"/>'; });
    m += '<rect class="sz-trench" x="440" y="470" width="340" height="0" style="fill:var(--air)"/>';
    P.forEach((px) => { m += '<rect class="sz-fill" x="' + (px - 150) + '" y="830" width="300" height="0" style="fill:var(--earth2)"/>'; });
    m += '<rect class="sz-tfill" x="440" y="716" width="340" height="0" style="fill:var(--earth2)"/>';
    m += '<path class="sz-heap" d="M1050 470 Q1110 330 1200 470 Z" style="fill:var(--earth2)"/>';
    P.forEach((px) => { m += '<rect class="sz-mag" x="' + (px - 150) + '" y="830" width="300" height="0" style="fill:var(--lean)"/>'; });
    m += '<rect class="sz-tmag" x="440" y="716" width="340" height="0" style="fill:var(--lean)"/>';
    P.forEach((px) => {
      let c = '<g class="sz-cage" style="opacity:0">';
      c += '<path d="M' + (px - 100) + ' 796 H' + (px + 100) + ' M' + (px - 100) + ' 654 H' + (px + 100) + ' M' + (px - 100) + ' 654 V796 M' + (px + 100) + ' 654 V796" style="fill:none;stroke:var(--second);stroke-width:6"/>';
      for (let k = 0; k < 7; k++) c += '<circle cx="' + (px - 90 + k * 30) + '" cy="788" r="6" style="fill:var(--second)"/>';
      [-45, -15, 15, 45].forEach((dx, k) => { c += '<path d="M' + (px + dx + (k < 2 ? -28 : 28)) + ' 788 H' + (px + dx) + ' V420" style="fill:none;stroke:var(--second);stroke-width:6"/>'; });
      [600, 540, 480].forEach((y) => { c += '<path d="M' + (px - 52) + ' ' + y + ' H' + (px + 52) + '" style="fill:none;stroke:var(--second);stroke-width:4"/>'; });
      [-80, 0, 80].forEach((dx) => { c += '<path d="M' + (px + dx - 9) + ' 806 L' + (px + dx) + ' 796 L' + (px + dx + 9) + ' 806 Z" style="fill:var(--main)"/>'; });
      m += c + '</g>';
    });
    P.forEach((px) => { m += '<g class="sz-atb" style="opacity:0"><rect x="' + (px - 90) + '" y="628" width="180" height="8" rx="2" style="fill:var(--accent)"/>' + [-72, 72].map((dx) => '<rect x="' + (px + dx - 9) + '" y="636" width="18" height="70" style="fill:var(--muted)"/><path d="M' + (px + dx - 9) + ' 650h18M' + (px + dx - 9) + ' 664h18M' + (px + dx - 9) + ' 678h18M' + (px + dx - 9) + ' 692h18" style="stroke:var(--ground);stroke-width:2"/>').join('') + '</g>'; });
    m += '<g class="sz-brebar" style="opacity:0"><path class="sz-bbar" pathLength="1" d="M380 612 H840" style="fill:none;stroke:var(--second);stroke-width:6;stroke-dasharray:1"/><path class="sz-bbar" pathLength="1" d="M380 688 H840" style="fill:none;stroke:var(--second);stroke-width:6;stroke-dasharray:1"/><g class="sz-staffe" style="opacity:0">';
    for (let x = 450; x <= 770; x += 40) m += '<path d="M' + x + ' 606 V694" style="stroke:var(--second);stroke-width:4"/>';
    m += '</g></g>';
    P.forEach((px) => { m += '<rect class="sz-conc" x="' + (px - 120) + '" y="806" width="240" height="0" style="fill:var(--conc)"/><rect class="sz-conc2" x="' + (px - 120) + '" y="806" width="240" height="0" style="fill:var(--conc2);opacity:0"/>'; });
    m += '<rect class="sz-bconc" x="410" y="700" width="400" height="0" style="fill:var(--conc)"/>';
    P.forEach((px) => {
      ['L', 'R'].forEach((sd) => {
        const x = sd === 'L' ? px - 134 : px + 120, f = sd === 'L' ? -1 : 1;
        m += '<g class="sz-cas sz-cas' + sd + '" style="opacity:0"><rect x="' + x + '" y="600" width="14" height="210" rx="2" style="fill:var(--wood)"/><path d="M' + (x + 7) + ' 640 L' + (px + f * 148) + ' 560 M' + (x + 7) + ' 760 L' + (px + f * 148) + ' 700" style="stroke:var(--wood);stroke-width:6"/></g>';
      });
    });
    m += '<rect class="sz-bcas" x="424" y="584" width="372" height="122" rx="4" style="fill:none;stroke:var(--wood);stroke-width:8;opacity:0"/>';
    P.forEach((px) => {
      m += '<g class="sz-mod" style="opacity:0">';
      [px - 200, px + 200].forEach((x) => { m += '<rect x="' + (x - 4) + '" y="396" width="8" height="80" style="fill:var(--wood)"/><rect x="' + (x - 26) + '" y="404" width="52" height="8" style="fill:var(--wood)"/>'; });
      m += '<path class="sz-filo" pathLength="1" d="M' + (px - 200) + ' 412 H' + (px + 200) + '" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1"/><path class="sz-asse" d="M' + px + ' 380 V470" style="stroke:var(--accent);stroke-width:3;stroke-dasharray:10 8"/></g>';
      m += '<g class="sz-pic" style="opacity:0"><path d="M' + (px - 156) + ' 450 h12 l-6 34 Z M' + (px + 144) + ' 450 h12 l-6 34 Z" style="fill:var(--main)"/></g>';
      m += '<path class="sz-hook" style="fill:none;stroke:var(--second);stroke-width:4;opacity:0"/>';
      m += '<path class="sz-pump" d="M' + (px + 260) + ' -20 Q' + (px + 200) + ' 380 ' + (px + 30) + ' 560" style="fill:none;stroke:var(--muted);stroke-width:22;stroke-linecap:round;opacity:0"/>';
      m += '<path class="sz-vib" style="stroke:var(--main);stroke-width:8;stroke-linecap:round;opacity:0"/>';
    });
    m += '<circle class="sz-hl" r="70" style="fill:none;stroke:var(--main);stroke-width:8;opacity:0"/>';
    m += '</svg>';
    let E = {};
    return {
      markup: m,
      bind(root) { const qa = (s) => [...root.querySelectorAll(s)]; E = { pit: qa('.sz-pit'), trench: qa('.sz-trench')[0], fill: qa('.sz-fill'), tfill: qa('.sz-tfill')[0], heap: qa('.sz-heap')[0], mag: qa('.sz-mag'), tmag: qa('.sz-tmag')[0], cage: qa('.sz-cage'), brebar: qa('.sz-brebar')[0], bbar: qa('.sz-bbar'), staffe: qa('.sz-staffe')[0], conc: qa('.sz-conc'), conc2: qa('.sz-conc2'), bconc: qa('.sz-bconc')[0], casL: qa('.sz-casL'), casR: qa('.sz-casR'), bcas: qa('.sz-bcas')[0], mod: qa('.sz-mod'), filo: qa('.sz-filo'), pic: qa('.sz-pic'), hook: qa('.sz-hook'), pump: qa('.sz-pump'), vib: qa('.sz-vib'), hl: qa('.sz-hl')[0], atb: qa('.sz-atb') }; },
      render(s) {
        const ease = kit.eio, H = FLOOR - TOP;
        const set = (el, a) => { for (const k in a) el.setAttribute(k, a[k]); };
        P.forEach((px, i) => {
          set(E.pit[i], { height: (H * s.sca).toFixed(1) });
          const fh = H * s.rin; set(E.fill[i], { y: (FLOOR - fh).toFixed(1), height: fh.toFixed(1) });
          const mh = 24 * s.mag; set(E.mag[i], { y: (FLOOR - mh).toFixed(1), height: mh.toFixed(1) });
          const off = (1 - ease(s.arm)) * 430;
          E.cage[i].setAttribute('transform', 'translate(0 ' + (-off).toFixed(1) + ')');
          E.cage[i].style.opacity = s.arm > 0 ? 1 : 0;
          E.atb[i].setAttribute('transform', 'translate(0 ' + (-(1 - ease(s.atb || 0)) * 380).toFixed(1) + ')'); E.atb[i].style.opacity = s.atb > 0 ? 1 : 0;
          E.hook[i].setAttribute('d', 'M' + px + ' -20 V' + (420 - off).toFixed(1) + ' M' + (px - 45) + ' ' + (420 - off).toFixed(1) + ' L' + px + ' ' + (380 - off).toFixed(1) + ' L' + (px + 45) + ' ' + (420 - off).toFixed(1));
          E.hook[i].style.opacity = SG(s.arm, 0, 0.04) * (1 - SG(s.arm, 0.9, 1));
          const ch = 170 * s.get; [E.conc[i], E.conc2[i]].forEach((el) => set(el, { y: (806 - ch).toFixed(1), height: ch.toFixed(1) }));
          E.conc2[i].style.opacity = s.dis;
          const ce = ease(s.cas), co = (1 - ce) * 80 + ease(s.dis) * 90, cop = ce * (1 - SG(s.dis, 0.35, 1));
          E.casL[i].setAttribute('transform', 'translate(' + (-co).toFixed(1) + ' 0)'); E.casL[i].style.opacity = cop;
          E.casR[i].setAttribute('transform', 'translate(' + co.toFixed(1) + ' 0)'); E.casR[i].style.opacity = cop;
          E.mod[i].style.opacity = SG(s.pic, 0, 0.15) * (1 - SG(s.rin, 0.5, 1));
          E.filo[i].style.strokeDashoffset = 1 - SG(s.pic, 0.15, 0.6);
          E.pic[i].style.opacity = SG(s.pic, 0.45, 0.6) * (1 - SG(s.sca, 0, 0.12));
          const po = SG(s.get, 0, 0.05) * (1 - SG(s.get, 0.92, 1)); E.pump[i].style.opacity = po; E.vib[i].style.opacity = po;
          const vx = px + Math.sin(s.t * 1.3 + i) * 70, vy = 806 - ch;
          E.vib[i].setAttribute('d', 'M' + vx.toFixed(1) + ' ' + (vy - 40).toFixed(1) + ' V' + (vy + 50 + 10 * Math.sin(s.t * 9)).toFixed(1));
        });
        const ta = SG(s.tra, 0, 0.2), tb = SG(s.tra, 0.2, 0.3), tc = SG(s.tra, 0.3, 0.5), te = SG(s.tra, 0.7, 0.9);
        set(E.trench, { height: (246 * ta).toFixed(1) });
        const th = 246 * s.rin; set(E.tfill, { y: (716 - th).toFixed(1), height: th.toFixed(1) });
        set(E.tmag, { y: (716 - 16 * tb).toFixed(1), height: (16 * tb).toFixed(1) });
        E.brebar.style.opacity = SG(s.tra, 0.3, 0.33);
        E.bbar.forEach((b) => { b.style.strokeDashoffset = 1 - tc; });
        E.staffe.style.opacity = SG(s.tra, 0.45, 0.55);
        set(E.bconc, { y: (700 - 110 * te).toFixed(1), height: (110 * te).toFixed(1) });
        E.bcas.style.opacity = SG(s.tra, 0.55, 0.68) * (1 - SG(s.tra, 0.9, 1));
        const hk = Math.max(s.sca, s.tra > 0 ? 1 : 0);
        E.heap.setAttribute('transform', 'translate(0 470) scale(1 ' + (s.sca * 0.8 + SG(s.tra, 0, 0.2) * 0.25) * (1 - s.rin) + ') translate(0 -470)');
        const spots = [[190, 806], [156, 700], [290, 720]];
        if (s.hl > 0) { const p = spots[s.hl - 1]; set(E.hl, { cx: p[0], cy: p[1], r: (66 * kit.breathe(s.t, 0.05, 1.6)).toFixed(1) }); }
        E.hl.style.opacity = s.hl > 0 ? s.hlo : 0;
      },
    };
  },
  // One phase of the film: the world in its state for this phase, and the words beside it.
  view(kit, idx, html) {
    const w = W.world(kit);
    kit.stage.append(kit.h('<div class="ground"><div class="cam">' + w.markup + '</div>' + html + '</div>'));
    w.bind(kit.stage);
    const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
    const cam = q('.cam'), eyebrow = q('.eyebrow'), title = q('.line'), sub = q('.sub'), lis = qa('.ctl li'), mz = q('.mz');
    const KEYS = ['pic', 'sca', 'mag', 'arm', 'cas', 'get', 'dis', 'tra', 'par', 'rin', 'crit'];
    const dur = kit.dur, o = idx === 0 ? -0.8 : 0;
    const show = (el, a) => { if (!el) return; const v = kit.eo(SG(t0 + 0, 0, 1)); };
    let t0 = 0;
    const fade = (el, t, a) => { if (!el) return; const v = kit.eo(SG(t, a, a + 0.6)); el.style.opacity = v; el.style.transform = 'translateX(' + ((1 - v) * 30).toFixed(1) + 'px)'; };
    return {
      q,
      render(t) {
        const p = kit.eio(SG(t, 1.2, dur - 3));
        const s = { t };
        KEYS.forEach((k, i) => { s[k] = i + 1 < idx ? 1 : (i + 1 === idx ? p : 0); });
        if (idx === 0) { KEYS.forEach((k) => { s[k] = 1; }); s.rin = 0; s.par = 0; s.crit = 0; }
        if (idx === 9) s.rin = 0;
        if (idx === 11) { Object.assign(s, { pic: 1, sca: 1, mag: 1, arm: 1, cas: 1, get: 0.55, dis: 0, tra: 0, rin: 0 }); }
        if (idx === 12) { KEYS.forEach((k, i) => { s[k] = i < 4 ? 1 : 0; }); } s.atb = idx === 12 ? p : (idx >= 5 || idx === 0 ? 1 : 0);
        s.hl = 0; s.hlo = 0;
        if (idx === 11) { const seg3 = (dur - 3) / 3, k = Math.floor((t - 2) / seg3); s.hl = t < 2 ? 0 : Math.min(3, k + 1); s.hlo = kit.eo(SG(t - 2 - (s.hl - 1) * seg3, 0, 0.5)); }
        w.render(s);
        if (idx === 11) { cam.style.transformOrigin = '290px 720px'; cam.style.transform = 'scale(' + kit.lerp(1.28, 1.34, t / dur).toFixed(4) + ')'; }
        else { cam.style.transformOrigin = '600px 640px'; cam.style.transform = 'scale(' + kit.lerp(1, 1.035, t / dur).toFixed(4) + ')'; }
        fade(eyebrow, t, 0.2 + o); fade(title, t, 0.35 + o); fade(sub, t, 1 + o); fade(mz, t, 1.6 + o);
        lis.forEach((li, i) => fade(li, t, (idx === 11 ? 2 + i * (dur - 3) / 3 : 2.4 + i * 1.1)));
      },
    };
  },
};
return __W;
})();
ENGINES.tav = (function () {
// Tavola tecnica: la pianta di quattro plinti e delle travi che li collegano, disegnata a inchiostro su carta millimetrata.
const SG = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
var __W = {
  cfg: { center: '630px 560px', focus: '300px 320px', z: [1.45, 1.5] },
  world(kit) {
    const P = [[300, 320], [900, 320], [300, 800], [900, 800]];
    const B = [[400, 320, 800, 320], [400, 800, 800, 800], [300, 420, 300, 700], [900, 420, 900, 700]];
    const box = (cx, cy, h, cls, st) => '<rect class="' + cls + '" x="' + (cx - h) + '" y="' + (cy - h) + '" width="' + 2 * h + '" height="' + 2 * h + '" style="' + st + '"/>';
    const bb = (b, w, cls, st) => { const hz = b[1] === b[3]; const x = hz ? b[0] : b[0] - w / 2, y = hz ? b[1] - w / 2 : b[1], W2 = hz ? b[2] - b[0] : w, H2 = hz ? w : b[3] - b[1]; return '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="' + W2 + '" height="' + H2 + '" style="' + st + '"/>'; };
    let m = '<svg class="art" viewBox="0 0 1920 1080"><defs>' +
      '<pattern id="tv-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" style="fill:none;stroke:var(--gridline);stroke-width:1.5"/></pattern>' +
      '<pattern id="tv-hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V16" style="stroke:var(--accent);stroke-width:2;opacity:.4"/></pattern>' +
      '<pattern id="tv-earth" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" style="fill:var(--earthbg)"/><circle cx="5" cy="6" r="2.5" style="fill:var(--earth2)"/><circle cx="16" cy="15" r="2" style="fill:var(--earth2)"/></pattern>' +
      '<pattern id="tv-conc" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0V18" style="stroke:var(--second);stroke-width:1.5;opacity:.3"/></pattern></defs>';
    m += '<rect x="60" y="100" width="1140" height="900" style="fill:url(#tv-grid)"/><rect x="60" y="100" width="1140" height="900" style="fill:none;stroke:var(--accent);stroke-width:3"/>';
    m += '<g class="tv-cartiglio"><rect x="960" y="944" width="240" height="56" style="fill:none;stroke:var(--accent);stroke-width:2"/><path d="M960 972H1200M1040 944V1000" style="stroke:var(--accent);stroke-width:1.5"/></g>';
    m += '<g class="tv-dim" style="opacity:0"><path d="M300 150H900M300 138V162M900 138V162M1150 320V800M1138 320H1162M1138 800H1162" style="fill:none;stroke:var(--accent);stroke-width:2"/><path d="M292 158l16-16M892 158l16-16M1142 328l16-16M1142 808l16-16" style="stroke:var(--accent);stroke-width:3"/></g>';
    m += '<g class="tv-axH"><path d="M90 320H1170M90 800H1170" style="fill:none;stroke:var(--accent);stroke-width:2.5;stroke-dasharray:36 10 4 10"/></g><g class="tv-axV"><path d="M300 130V970M900 130V970" style="fill:none;stroke:var(--accent);stroke-width:2.5;stroke-dasharray:36 10 4 10"/></g>';
    P.forEach(([x, y]) => { m += '<g class="tv-pitg">' + box(x, y, 130, 'tv-pit', 'fill:url(#tv-hatch);stroke:var(--accent);stroke-width:3;stroke-dasharray:14 8') + '</g>'; });
    B.forEach((b) => { m += '<g class="tv-trg">' + bb(b, 90, 'tv-tr', 'fill:url(#tv-hatch);stroke:var(--accent);stroke-width:3;stroke-dasharray:14 8') + '</g>'; });
    P.forEach(([x, y]) => { m += box(x, y, 130, 'tv-fill', 'fill:url(#tv-earth);opacity:0'); });
    B.forEach((b) => { m += bb(b, 90, 'tv-tfill', 'fill:url(#tv-earth);opacity:0'); });
    P.forEach(([x, y]) => { m += box(x, y, 120, 'tv-mag', 'fill:var(--lean);opacity:0'); });
    B.forEach((b) => { m += bb(b, 74, 'tv-bmag', 'fill:var(--lean);opacity:0'); });
    P.forEach(([x, y]) => {
      m += '<g class="tv-arm">';
      for (let k = 0; k < 7; k++) { const d = -87 + k * 29; m += '<path class="tv-bar" d="M' + (x - 92) + ' ' + (y + d) + 'H' + (x + 92) + '" style="stroke:var(--second);stroke-width:4;opacity:0"/><path class="tv-bar" d="M' + (x + d) + ' ' + (y - 92) + 'V' + (y + 92) + '" style="stroke:var(--second);stroke-width:4;opacity:0"/>'; }
      m += '</g>';
    });
    B.forEach((b) => {
      const hz = b[1] === b[3];
      m += '<g class="tv-brebar" style="opacity:0">';
      [-22, 22].forEach((o) => { m += '<path class="tv-bline" pathLength="1" d="' + (hz ? 'M' + (b[0] - 40) + ' ' + (b[1] + o) + 'H' + (b[2] + 40) : 'M' + (b[0] + o) + ' ' + (b[1] - 40) + 'V' + (b[3] + 40)) + '" style="fill:none;stroke:var(--second);stroke-width:4;stroke-dasharray:1"/>'; });
      m += '<g class="tv-staffe" style="opacity:0">';
      for (let s = 20; s < (hz ? b[2] - b[0] : b[3] - b[1]); s += 30) m += '<path d="' + (hz ? 'M' + (b[0] + s) + ' ' + (b[1] - 26) + 'V' + (b[1] + 26) : 'M' + (b[0] - 26) + ' ' + (b[1] + s) + 'H' + (b[0] + 26)) + '" style="stroke:var(--second);stroke-width:2.5"/>';
      m += '</g></g>';
    });
    P.forEach(([x, y]) => { m += box(x, y, 100, 'tv-conc', 'fill:var(--conc)') + box(x, y, 100, 'tv-conc2', 'fill:url(#tv-conc);opacity:0'); });
    B.forEach((b) => { m += bb(b, 60, 'tv-bconc', 'fill:var(--conc)'); });
    P.forEach(([x, y]) => { m += '<g class="tv-ripr" style="opacity:0">' + [[-30, -30], [30, -30], [-30, 30], [30, 30]].map(([a, c]) => '<circle cx="' + (x + a) + '" cy="' + (y + c) + '" r="10" style="fill:var(--second)"/>').join('') + '</g>'; });
    P.forEach(([x, y]) => { m += '<g class="tv-atb" style="opacity:0">' + box(x, y, 80, 'tv-dima', 'fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:10 6') + [[-62, -62], [62, -62], [-62, 62], [62, 62]].map(([a, c]) => '<circle cx="' + (x + a) + '" cy="' + (y + c) + '" r="13" style="fill:var(--ground);stroke:var(--second);stroke-width:4"/>').join('') + '</g>'; });
    P.forEach(([x, y]) => { m += '<g class="tv-casg">' + box(x, y, 108, 'tv-cas', 'fill:none;stroke:var(--wood);stroke-width:10') + '</g>'; });
    B.forEach((b) => { const hz = b[1] === b[3]; m += '<path class="tv-bcas" d="' + (hz ? 'M' + b[0] + ' ' + (b[1] - 36) + 'H' + b[2] + 'M' + b[0] + ' ' + (b[1] + 36) + 'H' + b[2] : 'M' + (b[0] - 36) + ' ' + b[1] + 'V' + b[3] + 'M' + (b[0] + 36) + ' ' + b[1] + 'V' + b[3]) + '" style="fill:none;stroke:var(--wood);stroke-width:8;opacity:0"/>'; });
    m += '<g class="tv-pic" style="opacity:0">';
    P.forEach(([x, y]) => { [[-130, -130], [130, -130], [-130, 130], [130, 130]].forEach(([a, c]) => { m += '<circle cx="' + (x + a) + '" cy="' + (y + c) + '" r="7" style="fill:var(--main)"/>'; }); });
    m += '</g><g class="tv-mod" style="opacity:0">';
    [[90, 320, 1], [1170, 320, 1], [90, 800, 1], [1170, 800, 1], [300, 130, 0], [900, 130, 0], [300, 970, 0], [900, 970, 0]].forEach(([x, y, h]) => { m += '<path d="' + (h ? 'M' + x + ' ' + (y - 22) + 'V' + (y + 22) : 'M' + (x - 22) + ' ' + y + 'H' + (x + 22)) + '" style="stroke:var(--wood);stroke-width:8;stroke-linecap:round"/>'; });
    m += '</g><circle class="tv-hl" r="60" style="fill:none;stroke:var(--main);stroke-width:8;opacity:0"/></svg>';
    let E = {};
    return {
      markup: m,
      bind(root) { const qa = (s) => [...root.querySelectorAll(s)]; E = { dim: qa('.tv-dim')[0], axH: qa('.tv-axH')[0], axV: qa('.tv-axV')[0], pitg: qa('.tv-pitg'), trg: qa('.tv-trg'), fill: qa('.tv-fill'), tfill: qa('.tv-tfill'), mag: qa('.tv-mag'), bmag: qa('.tv-bmag'), bar: qa('.tv-bar'), brebar: qa('.tv-brebar'), bline: qa('.tv-bline'), staffe: qa('.tv-staffe'), conc: qa('.tv-conc'), conc2: qa('.tv-conc2'), bconc: qa('.tv-bconc'), ripr: qa('.tv-ripr'), casg: qa('.tv-casg'), bcas: qa('.tv-bcas'), pic: qa('.tv-pic')[0], mod: qa('.tv-mod')[0], hl: qa('.tv-hl')[0], atb: qa('.tv-atb') }; },
      render(s) {
        const e = kit.eio;
        const ax = SG(s.pic, 0, 0.5), ay = SG(s.pic, 0.15, 0.65);
        E.axH.setAttribute('transform', 'translate(90 0) scale(' + Math.max(0.001, ax).toFixed(4) + ' 1) translate(-90 0)');
        E.axV.setAttribute('transform', 'translate(0 130) scale(1 ' + Math.max(0.001, ay).toFixed(4) + ') translate(0 -130)');
        E.dim.style.opacity = SG(s.pic, 0.6, 0.8);
        E.pic.style.opacity = SG(s.pic, 0.5, 0.65) * (1 - SG(s.sca, 0, 0.15));
        E.mod.style.opacity = SG(s.pic, 0.4, 0.55) * (1 - SG(s.rin, 0.5, 1));
        P.forEach(([x, y], i) => {
          const k = e(SG(s.sca, i * 0.12, 0.6 + i * 0.12));
          E.pitg[i].setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + Math.max(0.001, k).toFixed(4) + ') translate(' + (-x) + ' ' + (-y) + ')');
          E.pitg[i].style.opacity = k > 0 ? 1 : 0;
          E.fill[i].style.opacity = SG(s.rin, i * 0.1, 0.5 + i * 0.1);
          E.mag[i].style.opacity = SG(s.mag, i * 0.15, 0.4 + i * 0.15);
          const cy = y + 100 - 200 * s.get; E.conc[i].setAttribute('y', cy.toFixed(1)); E.conc[i].setAttribute('height', (200 * s.get).toFixed(1));
          E.conc2[i].style.opacity = s.dis;
          E.ripr[i].style.opacity = SG(s.arm, 0.75, 0.9);
          E.atb[i].style.opacity = SG(s.atb || 0, i * 0.15, 0.4 + i * 0.15);
          const ce = e(s.cas), sc = 1.3 - 0.3 * ce + 0.25 * e(s.dis);
          E.casg[i].setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + sc.toFixed(4) + ') translate(' + (-x) + ' ' + (-y) + ')');
          E.casg[i].style.opacity = ce * (1 - SG(s.dis, 0.3, 1));
        });
        const nb = E.bar.length;
        E.bar.forEach((b, j) => { const a = (j % 14) / 14 * 0.6; b.style.opacity = SG(s.arm, a, a + 0.12); });
        const ta = SG(s.tra, 0, 0.2), tb = SG(s.tra, 0.2, 0.3), tc = SG(s.tra, 0.3, 0.5), td = SG(s.tra, 0.55, 0.68), te = SG(s.tra, 0.7, 0.9);
        B.forEach((b, i) => {
          const hz = b[1] === b[3], ox = hz ? b[0] : b[0], oy = hz ? b[1] : b[1];
          E.trg[i].setAttribute('transform', 'translate(' + ox + ' ' + oy + ') scale(' + (hz ? Math.max(0.001, ta) : 1).toFixed(4) + ' ' + (hz ? 1 : Math.max(0.001, ta)).toFixed(4) + ') translate(' + (-ox) + ' ' + (-oy) + ')');
          E.trg[i].style.opacity = ta > 0 ? 1 : 0;
          E.tfill[i].style.opacity = SG(s.rin, 0.3, 0.8);
          E.bmag[i].style.opacity = tb;
          E.brebar[i].style.opacity = SG(s.tra, 0.3, 0.32);
          E.staffe[i].style.opacity = SG(s.tra, 0.45, 0.55);
          const L = hz ? b[2] - b[0] : b[3] - b[1];
          if (hz) { E.bconc[i].setAttribute('width', (L * te).toFixed(1)); } else { E.bconc[i].setAttribute('height', (L * te).toFixed(1)); }
          E.bcas[i].style.opacity = td * (1 - SG(s.tra, 0.9, 1));
        });
        E.bline.forEach((l) => { l.style.strokeDashoffset = 1 - tc; });
        const spots = [[206, 320, 44], [408, 320, 50], [300, 320, 120]];
        if (s.hl > 0) { const p = spots[s.hl - 1]; E.hl.setAttribute('cx', p[0]); E.hl.setAttribute('cy', p[1]); E.hl.setAttribute('r', (p[2] * kit.breathe(s.t, 0.05, 1.6)).toFixed(1)); }
        E.hl.style.opacity = s.hl > 0 ? s.hlo : 0;
      },
    };
  },
  view(kit, idx, html) {
    const w = W.world(kit), C = W.cfg;
    kit.stage.append(kit.h('<div class="ground"><div class="cam">' + w.markup + '</div><div class="scrim"></div>' + html + '</div>'));
    w.bind(kit.stage);
    const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
    const cam = q('.cam'), eyebrow = q('.eyebrow'), title = q('.line'), sub = q('.sub'), lis = qa('.ctl li'), mz = q('.mz');
    const KEYS = ['pic', 'sca', 'mag', 'arm', 'cas', 'get', 'dis', 'tra', 'par', 'rin', 'crit'];
    const dur = kit.dur, o = idx === 0 ? -0.8 : 0;
    const fade = (el, t, a) => { if (!el) return; const v = kit.eo(SG(t, a, a + 0.6)); el.style.opacity = v; el.style.transform = 'translateX(' + ((1 - v) * 30).toFixed(1) + 'px)'; };
    return {
      q,
      render(t) {
        const p = kit.eio(SG(t, 1.2, dur - 3));
        const s = { t };
        KEYS.forEach((k, i) => { s[k] = i + 1 < idx ? 1 : (i + 1 === idx ? p : 0); });
        if (idx === 0) { KEYS.forEach((k) => { s[k] = 1; }); s.rin = 0; s.par = 0; s.crit = 0; }
        if (idx === 9) s.rin = 0;
        if (idx === 11) Object.assign(s, { pic: 1, sca: 1, mag: 1, arm: 1, cas: 1, get: 0.55, dis: 0, tra: 0, rin: 0 });
        if (idx === 12) { KEYS.forEach((k, i) => { s[k] = i < 4 ? 1 : 0; }); } s.atb = idx === 12 ? p : (idx >= 5 || idx === 0 ? 1 : 0);
        s.hl = 0; s.hlo = 0;
        if (idx === 11) { const seg3 = (dur - 3) / 3, k = Math.floor((t - 2) / seg3); s.hl = t < 2 ? 0 : Math.min(3, k + 1); s.hlo = kit.eo(SG(t - 2 - (s.hl - 1) * seg3, 0, 0.5)); }
        w.render(s);
        if (idx === 11) { cam.style.transformOrigin = C.focus; cam.style.transform = 'scale(' + kit.lerp(C.z[0], C.z[1], t / dur).toFixed(4) + ')'; }
        else { cam.style.transformOrigin = C.center; cam.style.transform = 'scale(' + kit.lerp(1, 1.035, t / dur).toFixed(4) + ')'; }
        fade(eyebrow, t, 0.2 + o); fade(title, t, 0.35 + o); fade(sub, t, 1 + o); fade(mz, t, 1.6 + o);
        lis.forEach((li, i) => fade(li, t, (idx === 11 ? 2 + i * (dur - 3) / 3 : 2.4 + i * 1.1)));
      },
    };
  },
};
return __W;
})();
ENGINES.iso = (function () {
// Plastico isometrico: un blocco di terreno in cui si costruiscono quattro plinti e le travi che li collegano.
const SG = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const K = 0.74, OX = 570, OY = 300;
const iso = (x, y, z) => [OX + (x - y) * 0.866 * K, OY + (x + y) * 0.5 * K - z * K];
const P2 = (x, y, z) => { const q = iso(x, y, z); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
const poly = (pts) => 'M' + pts.map((p) => P2(p[0], p[1], p[2])).join(' L') + ' Z';
const seg2 = (a, b) => 'M' + P2(a[0], a[1], a[2]) + ' L' + P2(b[0], b[1], b[2]) + ' ';
const boxF = (x0, x1, y0, y1, z0, z1) => ({ top: poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), fx: poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]), fy: poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]) });
const hole = (x0, x1, y0, y1, d) => ({ floor: poly([[x0, y0, -d], [x1, y0, -d], [x1, y1, -d], [x0, y1, -d]]), wa: poly([[x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d]]), wb: poly([[x0, y0, 0], [x0, y1, 0], [x0, y1, -d], [x0, y0, -d]]) });
var __W = {
  cfg: { center: '620px 540px', focus: '570px 345px', z: [1.45, 1.5] },
  world(kit) {
    const IT = [
      { k: 'p', c: [0, 0] }, { k: 'b', o: 'y', a: 100, b: 380, c: 0 }, { k: 'b', o: 'x', a: 100, b: 500, c: 0 }, { k: 'p', c: [0, 480] },
      { k: 'p', c: [600, 0] }, { k: 'b', o: 'x', a: 100, b: 500, c: 480 }, { k: 'b', o: 'y', a: 100, b: 380, c: 600 }, { k: 'p', c: [600, 480] }];
    IT.forEach((it) => {
      if (it.k === 'p') { const [cx, cy] = it.c; it.bd = [cx - 130, cx + 130, cy - 130, cy + 130]; }
      else it.bd = it.o === 'x' ? [it.a, it.b, it.c - 45, it.c + 45] : [it.c - 45, it.c + 45, it.a, it.b];
    });
    const S = boxF(-200, 800, -200, 680, -230, 0);
    let m = '<svg class="art" viewBox="0 0 1920 1080"><defs>';
    IT.forEach((it, n) => { const [x0, x1, y0, y1] = it.bd, D = iso(x0, y1, 0), C = iso(x1, y1, 0), B = iso(x1, y0, 0); m += '<clipPath id="ix-c' + n + '"><polygon points="' + [D, C, B, [B[0], -2000], [D[0], -2000]].map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '"/></clipPath>'; });
    m += '</defs><g class="ix-slab"><path d="' + S.fy + '" style="fill:var(--earthL)"/><path d="' + S.fx + '" style="fill:var(--earthR)"/><path d="' + S.top + '" style="fill:var(--earthT)"/>';
    const r = kit.rng(5);
    for (let i = 0; i < 46; i++) { const q = iso(-180 + r() * 960, -180 + r() * 840, 0); m += '<circle cx="' + q[0].toFixed(0) + '" cy="' + q[1].toFixed(0) + '" r="' + (2 + r() * 3).toFixed(1) + '" style="fill:var(--earthR);opacity:.7"/>'; }
    [-150, -80].forEach((z) => { m += '<path d="' + seg2([800, -200, z], [800, 680, z]) + seg2([800, 680, z], [-200, 680, z]) + '" style="fill:none;stroke:var(--hole);stroke-width:2;opacity:.35"/>'; });
    m += '</g><path class="ix-heap" style="fill:var(--earthL)"/>';
    IT.forEach((it, n) => {
      m += '<g class="ix-item" clip-path="url(#ix-c' + n + ')"><g class="ix-hole" style="opacity:0"><path class="ix-floor" style="fill:var(--hole)"/><path class="ix-wa" style="fill:var(--holeW)"/><path class="ix-wb" style="fill:var(--hole)"/></g>' +
        '<g class="ix-mag" style="opacity:0"><path class="ix-mx" style="fill:var(--concL)"/><path class="ix-my" style="fill:var(--lean)"/><path class="ix-mt" style="fill:var(--concR)"/></g>';
      if (it.k === 'p') m += '<path class="ix-cage" style="fill:none;stroke:var(--second);stroke-width:3.5;opacity:0"/><path class="ix-hook" style="fill:none;stroke:var(--second);stroke-width:3;opacity:0"/><path class="ix-atb" style="fill:none;stroke:var(--muted);stroke-width:9;stroke-linecap:round;opacity:0"/><path class="ix-dima" style="fill:none;stroke:var(--accent);stroke-width:4;opacity:0"/>';
      else m += '<path class="ix-bl" pathLength="1" style="fill:none;stroke:var(--second);stroke-width:4;stroke-dasharray:1;opacity:0"/><path class="ix-bl" pathLength="1" style="fill:none;stroke:var(--second);stroke-width:4;stroke-dasharray:1;opacity:0"/><path class="ix-st" style="fill:none;stroke:var(--second);stroke-width:2.5;opacity:0"/>';
      m += '<g class="ix-conc" style="opacity:0"><path class="ix-cx" style="fill:var(--concR)"/><path class="ix-cy" style="fill:var(--concL)"/><path class="ix-ct" style="fill:var(--conc)"/><path class="ix-ct2" style="fill:var(--ground);opacity:0"/></g>';
      if (it.k === 'p') m += '<path class="ix-rip" style="fill:none;stroke:var(--second);stroke-width:5;stroke-linecap:round;opacity:0"/>';
      m += '<g class="ix-cas" style="opacity:0"><path class="ix-kx" style="fill:var(--wood);opacity:.92"/><path class="ix-ky" style="fill:var(--woodL);opacity:.92"/></g>';
      if (it.k === 'p') m += '<path class="ix-pump" style="fill:none;stroke:var(--muted);stroke-width:18;stroke-linecap:round;opacity:0"/>';
      m += '</g>';
    });
    IT.forEach((it) => { const [x0, x1, y0, y1] = it.bd; m += '<g class="ix-after" style="opacity:0"><path d="' + poly([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]]) + '" style="fill:var(--earthT)"/>'; if (it.k === 'p') { const [cx, cy] = it.c; m += '<path d="' + boxF(cx - 100, cx + 100, cy - 100, cy + 100, -1, 0).top + '" style="fill:var(--conc)"/><path d="' + [[-30, -30], [30, -30], [-30, 30], [30, 30]].map(([a, b]) => seg2([cx + a, cy + b, 0], [cx + a, cy + b, 120])).join('') + '" style="fill:none;stroke:var(--second);stroke-width:5;stroke-linecap:round"/>'; } else { m += '<path d="' + (it.o === 'x' ? boxF(it.a, it.b, it.c - 30, it.c + 30, -1, 0).top : boxF(it.c - 30, it.c + 30, it.a, it.b, -1, 0).top) + '" style="fill:var(--conc)"/>'; } m += '</g>'; });
    m += '<path class="ix-ax" pathLength="1" d="' + seg2([-190, 0, 8], [790, 0, 8]) + '" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1"/><path class="ix-ax" pathLength="1" d="' + seg2([-190, 480, 8], [790, 480, 8]) + '" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1"/><path class="ix-ax" pathLength="1" d="' + seg2([0, -190, 8], [0, 670, 8]) + '" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1"/><path class="ix-ax" pathLength="1" d="' + seg2([600, -190, 8], [600, 670, 8]) + '" style="fill:none;stroke:var(--accent);stroke-width:3;stroke-dasharray:1"/>';
    let pk = '', mo = '';
    IT.filter((it) => it.k === 'p').forEach((it) => { const [x0, x1, y0, y1] = it.bd; [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(([x, y]) => { pk += seg2([x, y, 0], [x, y, 32]); }); });
    [[-190, 0], [790, 0], [-190, 480], [790, 480], [0, -190], [0, 670], [600, -190], [600, 670]].forEach(([x, y]) => { const hz = Math.abs(x) > 600 || x === -190; const dx = hz ? 0 : 22, dy = hz ? 22 : 0; mo += seg2([x - dx, y - dy, 0], [x - dx, y - dy, 40]) + seg2([x + dx, y + dy, 0], [x + dx, y + dy, 40]) + seg2([x - dx, y - dy, 34], [x + dx, y + dy, 34]); });
    m += '<path class="ix-pk" d="' + pk + '" style="fill:none;stroke:var(--main);stroke-width:6;stroke-linecap:round;opacity:0"/><path class="ix-mo" d="' + mo + '" style="fill:none;stroke:var(--wood);stroke-width:6;stroke-linecap:round;opacity:0"/>';
    m += '<circle class="ix-hl" r="60" style="fill:none;stroke:var(--main);stroke-width:8;opacity:0"/></svg>';
    let E = {};
    return {
      markup: m,
      bind(root) {
        const qa = (s) => [...root.querySelectorAll(s)];
        const items = qa('.ix-item');
        E = { heap: qa('.ix-heap')[0], ax: qa('.ix-ax'), pk: qa('.ix-pk')[0], mo: qa('.ix-mo')[0], after: qa('.ix-after'), hl: qa('.ix-hl')[0] };
        IT.forEach((it, n) => { const g = items[n], q = (s) => g.querySelector(s); it.E = { hole: q('.ix-hole'), floor: q('.ix-floor'), wa: q('.ix-wa'), wb: q('.ix-wb'), mag: q('.ix-mag'), mx: q('.ix-mx'), my: q('.ix-my'), mt: q('.ix-mt'), cage: q('.ix-cage'), hook: q('.ix-hook'), bl: [...g.querySelectorAll('.ix-bl')], st: q('.ix-st'), conc: q('.ix-conc'), cx: q('.ix-cx'), cy: q('.ix-cy'), ct: q('.ix-ct'), ct2: q('.ix-ct2'), rip: q('.ix-rip'), cas: q('.ix-cas'), kx: q('.ix-kx'), ky: q('.ix-ky'), pump: q('.ix-pump'), atb: q('.ix-atb'), dima: q('.ix-dima') }; });
      },
      render(s) {
        const e = kit.eio;
        E.ax.forEach((a, i) => { a.style.strokeDashoffset = 1 - SG(s.pic, i * 0.1, 0.4 + i * 0.1); });
        E.pk.style.opacity = SG(s.pic, 0.5, 0.65) * (1 - SG(s.sca, 0, 0.15));
        E.mo.style.opacity = SG(s.pic, 0.4, 0.55) * (1 - SG(s.rin, 0.5, 1));
        E.ax.forEach((a) => { a.style.opacity = 1 - SG(s.sca, 0.6, 1) * 0.6; });
        const hh = Math.max(0.01, s.sca * 0.8 + SG(s.tra, 0, 0.2) * 0.25) * (1 - s.rin), hc = iso(300, -160, 0);
        E.heap.setAttribute('d', 'M' + (hc[0] - 80).toFixed(1) + ' ' + hc[1].toFixed(1) + ' Q' + hc[0].toFixed(1) + ' ' + (hc[1] - 260 * hh).toFixed(1) + ' ' + (hc[0] + 80).toFixed(1) + ' ' + hc[1].toFixed(1) + ' Z');
        const ta = SG(s.tra, 0, 0.2), tb = SG(s.tra, 0.2, 0.3), tc = SG(s.tra, 0.3, 0.5), td = SG(s.tra, 0.55, 0.68), te = SG(s.tra, 0.7, 0.9);
        IT.forEach((it, n) => {
          const X = it.E, [x0, x1, y0, y1] = it.bd, P = it.k === 'p';
          const dep = P ? 170 * s.sca : 120 * ta, h = hole(x0, x1, y0, y1, Math.max(0.1, dep));
          X.floor.setAttribute('d', h.floor); X.wa.setAttribute('d', h.wa); X.wb.setAttribute('d', h.wb);
          X.hole.style.opacity = SG(P ? s.sca : ta, 0, 0.03);
          const mv = P ? s.mag : tb, mb = P ? [x0 + 10, x1 - 10, y0 + 10, y1 - 10] : [x0 + 5, x1 - 5, y0 + 5, y1 - 5], mz = P ? -170 : -120;
          const mf = boxF(mb[0], mb[1], mb[2], mb[3], mz, mz + Math.max(0.1, (P ? 20 : 12) * mv));
          X.mx.setAttribute('d', mf.fx); X.my.setAttribute('d', mf.fy); X.mt.setAttribute('d', mf.top); X.mag.style.opacity = mv > 0 ? 1 : 0;
          X.ct2.style.opacity = 0;
          if (P) {
            const [cx, cy] = it.c, off = (1 - e(s.arm)) * 420, zb = -140 + off, zt = -30 + off, a = cx - 90, b = cx + 90, c = cy - 90, d = cy + 90;
            let p = '';
            [zb, zt].forEach((z) => { p += seg2([a, c, z], [b, c, z]) + seg2([b, c, z], [b, d, z]) + seg2([b, d, z], [a, d, z]) + seg2([a, d, z], [a, c, z]); });
            [[a, c], [b, c], [b, d], [a, d]].forEach(([x, y]) => { p += seg2([x, y, zb], [x, y, zt]); });
            for (let k = 1; k < 4; k++) { p += seg2([a + 45 * k, c, zb], [a + 45 * k, d, zb]) + seg2([a, c + 45 * k, zb], [b, c + 45 * k, zb]); }
            [[-30, -30], [30, -30], [-30, 30], [30, 30]].forEach(([u, v]) => { p += seg2([cx + u, cy + v, zb], [cx + u, cy + v, 120 + off]); });
            X.cage.setAttribute('d', p); X.cage.style.opacity = s.arm > 0 && s.get <= 0 ? 1 : (s.get > 0 ? 1 : 0);
            const hp = iso(cx, cy, 120 + off); X.hook.setAttribute('d', 'M' + hp[0].toFixed(1) + ' -60 V' + hp[1].toFixed(1)); X.hook.style.opacity = SG(s.arm, 0, 0.04) * (1 - SG(s.arm, 0.9, 1));
            const ao = (1 - e(s.atb || 0)) * 300; let ap = ''; [[-62, -62], [62, -62], [-62, 62], [62, 62]].forEach(([u, v]) => { ap += seg2([cx + u, cy + v, -120 + ao], [cx + u, cy + v, ao]); });
            X.atb.setAttribute('d', ap); X.atb.style.opacity = s.atb > 0 ? 1 : 0; X.dima.setAttribute('d', boxF(cx - 80, cx + 80, cy - 80, cy + 80, ao, ao + 0.1).top); X.dima.style.opacity = s.atb > 0 ? 1 - SG(s.get, 0.8, 1) : 0;
            const ztc = -150 + 150 * s.get, cf = boxF(cx - 100, cx + 100, cy - 100, cy + 100, -150, Math.max(-149.9, ztc));
            X.cx.setAttribute('d', cf.fx); X.cy.setAttribute('d', cf.fy); X.ct.setAttribute('d', cf.top); X.conc.style.opacity = s.get > 0 ? 1 : 0;
            X.ct2.setAttribute('d', cf.top); X.ct2.style.opacity = 0.5 * s.dis;
            let rp = ''; [[-30, -30], [30, -30], [-30, 30], [30, 30]].forEach(([u, v]) => { rp += seg2([cx + u, cy + v, Math.max(-140, ztc)], [cx + u, cy + v, 120]); });
            X.rip.setAttribute('d', rp); X.rip.style.opacity = s.get > 0 ? 1 : 0;
            const zk = -160 + 175 * e(s.cas), kf = boxF(cx - 108, cx + 108, cy - 108, cy + 108, -160, Math.max(-159.9, zk));
            X.kx.setAttribute('d', kf.fx); X.ky.setAttribute('d', kf.fy); X.cas.style.opacity = SG(s.cas, 0, 0.05) * (1 - SG(s.dis, 0.3, 1));
            const pp = iso(cx, cy, 40); X.pump.setAttribute('d', 'M' + (pp[0] + 360).toFixed(1) + ' -60 Q' + (pp[0] + 260).toFixed(1) + ' ' + (pp[1] - 200).toFixed(1) + ' ' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1)); X.pump.style.opacity = SG(s.get, 0, 0.05) * (1 - SG(s.get, 0.92, 1));
          } else {
            const hz = it.o === 'x', L = it.b - it.a;
            const ln = (z) => hz ? seg2([it.a - 40, it.c, z], [it.b + 40, it.c, z]) : seg2([it.c, it.a - 40, z], [it.c, it.b + 40, z]);
            X.bl[0].setAttribute('d', ln(-75)); X.bl[1].setAttribute('d', ln(-25));
            X.bl.forEach((l) => { l.style.opacity = SG(s.tra, 0.3, 0.32); l.style.strokeDashoffset = 1 - tc; });
            let st = ''; for (let u = it.a + 20; u < it.b; u += 40) { st += hz ? seg2([u, it.c - 25, -85], [u, it.c - 25, -15]) + seg2([u, it.c + 25, -85], [u, it.c + 25, -15]) : seg2([it.c - 25, u, -85], [it.c - 25, u, -15]) + seg2([it.c + 25, u, -85], [it.c + 25, u, -15]); }
            X.st.setAttribute('d', st); X.st.style.opacity = SG(s.tra, 0.45, 0.55);
            const LL = Math.max(0.1, L * te), cf = hz ? boxF(it.a, it.a + LL, it.c - 30, it.c + 30, -100, 0) : boxF(it.c - 30, it.c + 30, it.a, it.a + LL, -100, 0);
            X.cx.setAttribute('d', cf.fx); X.cy.setAttribute('d', cf.fy); X.ct.setAttribute('d', cf.top); X.conc.style.opacity = te > 0 ? 1 : 0;
            const kf = hz ? boxF(it.a, it.b, it.c - 34, it.c + 34, -100, 5) : boxF(it.c - 34, it.c + 34, it.a, it.b, -100, 5);
            X.kx.setAttribute('d', hz ? 'M0 0' : kf.fx); X.ky.setAttribute('d', hz ? kf.fy : 'M0 0'); X.cas.style.opacity = td * (1 - SG(s.tra, 0.9, 1));
          }
          E.after[n].style.opacity = SG(s.rin, 0.1 + n * 0.08, 0.4 + n * 0.08);
        });
        const spots = [[iso(-100, 100, -150), 46], [iso(108, 0, -60), 50], [iso(0, 0, -40), 100]];
        if (s.hl > 0) { const p = spots[s.hl - 1]; E.hl.setAttribute('cx', p[0][0].toFixed(1)); E.hl.setAttribute('cy', p[0][1].toFixed(1)); E.hl.setAttribute('r', (p[1] * kit.breathe(s.t, 0.05, 1.6)).toFixed(1)); }
        E.hl.style.opacity = s.hl > 0 ? s.hlo : 0;
      },
    };
  },
  view(kit, idx, html) {
    const w = W.world(kit), C = W.cfg;
    kit.stage.append(kit.h('<div class="ground"><div class="cam">' + w.markup + '</div><div class="scrim"></div>' + html + '</div>'));
    w.bind(kit.stage);
    const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
    const cam = q('.cam'), eyebrow = q('.eyebrow'), title = q('.line'), sub = q('.sub'), lis = qa('.ctl li'), mz = q('.mz');
    const KEYS = ['pic', 'sca', 'mag', 'arm', 'cas', 'get', 'dis', 'tra', 'par', 'rin', 'crit'];
    const dur = kit.dur, o = idx === 0 ? -0.8 : 0;
    const fade = (el, t, a) => { if (!el) return; const v = kit.eo(SG(t, a, a + 0.6)); el.style.opacity = v; el.style.transform = 'translateX(' + ((1 - v) * 30).toFixed(1) + 'px)'; };
    return {
      q,
      render(t) {
        const p = kit.eio(SG(t, 1.2, dur - 3));
        const s = { t };
        KEYS.forEach((k, i) => { s[k] = i + 1 < idx ? 1 : (i + 1 === idx ? p : 0); });
        if (idx === 0) { KEYS.forEach((k) => { s[k] = 1; }); s.rin = 0; s.par = 0; s.crit = 0; }
        if (idx === 9) s.rin = 0;
        if (idx === 11) Object.assign(s, { pic: 1, sca: 1, mag: 1, arm: 1, cas: 1, get: 0.55, dis: 0, tra: 0, rin: 0 });
        if (idx === 12) { KEYS.forEach((k, i) => { s[k] = i < 4 ? 1 : 0; }); } s.atb = idx === 12 ? p : (idx >= 5 || idx === 0 ? 1 : 0);
        s.hl = 0; s.hlo = 0;
        if (idx === 11) { const seg3 = (dur - 3) / 3, k = Math.floor((t - 2) / seg3); s.hl = t < 2 ? 0 : Math.min(3, k + 1); s.hlo = kit.eo(SG(t - 2 - (s.hl - 1) * seg3, 0, 0.5)); }
        w.render(s);
        if (idx === 11) { cam.style.transformOrigin = C.focus; cam.style.transform = 'scale(' + kit.lerp(C.z[0], C.z[1], t / dur).toFixed(4) + ')'; }
        else { cam.style.transformOrigin = C.center; cam.style.transform = 'scale(' + kit.lerp(1, 1.035, t / dur).toFixed(4) + ')'; }
        fade(eyebrow, t, 0.2 + o); fade(title, t, 0.35 + o); fade(sub, t, 1 + o); fade(mz, t, 1.6 + o);
        lis.forEach((li, i) => fade(li, t, (idx === 11 ? 2 + i * (dur - 3) / 3 : 2.4 + i * 1.1)));
      },
    };
  },
};
return __W;
})();
const PV_VARS = {
  sez: '--ground:#F7F6F3; --main:#FF8A26; --second:#2C2C2C; --accent:#2F6FA3; --earth:color-mix(in srgb, color-mix(in srgb, var(--main) 35%, var(--second)) 38%, var(--ground)); --earth2:color-mix(in srgb, color-mix(in srgb, var(--main) 35%, var(--second)) 58%, var(--ground)); --air:color-mix(in srgb, var(--accent) 7%, var(--ground)); --lean:color-mix(in srgb, var(--second) 48%, var(--ground)); --conc:color-mix(in srgb, var(--second) 30%, var(--ground)); --conc2:color-mix(in srgb, var(--second) 18%, var(--ground)); --wood:color-mix(in srgb, var(--main) 55%, var(--second)); --muted:color-mix(in srgb, var(--second) 78%, var(--ground));',
  tav: '--ground:#F7F6F3; --main:#FF8A26; --second:#2C2C2C; --accent:#2F6FA3; --gridline:color-mix(in srgb, var(--accent) 14%, var(--ground)); --earth2:color-mix(in srgb, color-mix(in srgb, var(--main) 35%, var(--second)) 55%, var(--ground)); --earthbg:color-mix(in srgb, color-mix(in srgb, var(--main) 35%, var(--second)) 16%, var(--ground)); --lean:color-mix(in srgb, var(--second) 16%, var(--ground)); --conc:color-mix(in srgb, var(--second) 34%, var(--ground)); --wood:color-mix(in srgb, var(--main) 55%, var(--second)); --muted:color-mix(in srgb, var(--second) 78%, var(--ground));',
  iso: '--ground:#F7F6F3; --main:#FF8A26; --second:#2C2C2C; --accent:#2F6FA3; --soil:color-mix(in srgb, var(--main) 35%, var(--second)); --earthT:color-mix(in srgb, var(--soil) 24%, var(--ground)); --earthL:color-mix(in srgb, var(--soil) 52%, var(--ground)); --earthR:color-mix(in srgb, var(--soil) 38%, var(--ground)); --hole:color-mix(in srgb, var(--soil) 66%, var(--ground)); --holeW:color-mix(in srgb, var(--soil) 56%, var(--ground)); --lean:color-mix(in srgb, var(--second) 40%, var(--ground)); --conc:color-mix(in srgb, var(--second) 16%, var(--ground)); --concL:color-mix(in srgb, var(--second) 40%, var(--ground)); --concR:color-mix(in srgb, var(--second) 28%, var(--ground)); --wood:color-mix(in srgb, var(--main) 70%, var(--second)); --woodL:color-mix(in srgb, var(--main) 52%, var(--second)); --muted:color-mix(in srgb, var(--second) 78%, var(--ground));',
};
const PV_CAM = { sez: [600, 640, 290, 720, 1.28, 1.34], tav: [630, 560, 300, 320, 1.45, 1.5], iso: [620, 540, 570, 345, 1.45, 1.5] };
// The film's chapters: start, length, and the words shown beside the drawing.
const PV_CH = [
  { c: 'Titolo', dur: 5, eb: '', ti: 'FONDAZIONI: PLINTI E TRAVI', sub: 'Dal tracciamento al rinterro, fase per fase', k: [] },
  { c: 'Tracciamento', dur: 15, eb: 'Fase 1 · Plinti', ti: 'Tracciamento', sub: 'Il topografo segna a terra gli assi dei plinti con picchetti e fili tesi tra le modine, poi fissa la quota di riferimento.', k: ['Assi e quote come da tavola delle fondazioni', 'Distanze tra i plinti e diagonali'] },
  { c: 'Scavo', dur: 15, eb: 'Fase 2 · Plinti', ti: 'Scavo', sub: 'L’escavatore scava a sezione obbligata fino alla quota di imposta. L’ultimo tratto si rifinisce a mano o con benna liscia.', k: ['Pareti stabili: scarpa o sbadacchiature', 'Fondo pulito, piano e in quota', 'Terreno conforme alla relazione geotecnica'] },
  { c: 'Magrone', dur: 15, eb: 'Fase 3 · Plinti', ti: 'Magrone', sub: 'Sul fondo si getta circa 10 cm di calcestruzzo magro, livellato con la staggia: un piano pulito e in quota per l’armatura.', k: ['Spessore', 'Planarità', 'Quota del piano finito'] },
  { c: 'Armatura', dur: 15, eb: 'Fase 4 · Plinti', ti: 'Armatura', sub: 'Si posano i distanziatori sul magrone, poi la gru cala la gabbia d’armatura con i ferri di ripresa per il pilastro.', k: ['Diametri, numero e passo dei ferri', 'Copriferro garantito su tutte le facce', 'Posizione e lunghezza delle riprese'] },
  { c: 'Posa armatubo', dur: 15, eb: 'Fase 4b · Plinti', ti: 'Posa armatubo', sub: 'Tra armatura e casseratura si posano gli armatubo: tubi corrugati verticali, centrati con la dima sugli assi del pilastro e fissati alla gabbia.', k: ['Posizione e interasse dei tubi come da dima e tavola', 'Verticalità e quota della testa dei tubi', 'Tubi tappati e ben fissati: non si spostano nel getto'], sidx: 12 },
  { c: 'Casseratura', dur: 15, eb: 'Fase 5 · Plinti', ti: 'Casseratura', sub: 'Si montano i pannelli ai lati della gabbia, fissati con puntelli e tiranti. Le facce interne si trattano con disarmante.', k: ['Verticalità e dimensioni interne', 'Stabilità del cassero', 'Giunti a tenuta: niente perdite di boiacca'] },
  { c: 'Getto', dur: 15, eb: 'Fase 6 · Plinti', ti: 'Getto', sub: 'Con la pompa si getta il calcestruzzo a strati, vibrando ogni strato con l’ago vibrante in punti diversi.', k: ['Bolla di consegna conforme, cubetti prelevati', 'Nessuna caduta da altezze eccessive', 'Vibrazione senza toccare i ferri, superficie in quota'] },
  { c: 'Maturazione e disarmo', dur: 15, eb: 'Fase 7 · Plinti', ti: 'Maturazione e disarmo', sub: 'Il getto matura mantenuto umido, soprattutto se fa caldo. Tiranti e casseri si tolgono solo dopo il tempo previsto.', k: ['Tempo minimo di disarmo rispettato', 'Superfici senza nidi di ghiaia', 'Casseri puliti e accatastati per il riuso'] },
  { c: 'Travi', dur: 15, eb: 'Fase 8 · Travi di collegamento', ti: 'Travi', sub: 'Stesso ciclo dei plinti, lungo la linea tra due plinti: scavo, magrone, armatura, casseri, getto, maturazione e disarmo.', k: ['Gabbia collegata ai plinti: sovrapposizioni e ancoraggi', 'Presidia il nodo trave-plinto', 'Sponde allineate e in quota'] },
  { c: 'In parallelo', dur: 13, eb: 'Fase 9 · Organizzazione', ti: 'Lavorazioni in parallelo', sub: 'Mentre si fanno casseri e getto dei plinti, si scava già per le travi. I ferraioli passano dai plinti alle travi.', k: ['La maturazione dei getti non si comprime: in quei giorni si lavora altrove'] },
  { c: 'Rinterro', dur: 15, eb: 'Fase 10 · Chiusura', ti: 'Rinterro', sub: 'A fondazioni disarmate e controllate si riempie lo scavo a strati, compattando ogni strato; l’ultimo con la piastra vibrante.', k: ['Materiale idoneo', 'Spessore degli strati e compattazione', 'Nessun urto sulle riprese dei pilastri'] },
  { c: 'Punti critici', dur: 15, eb: 'Da presidiare sempre', ti: 'Punti critici', sub: '', k: ['Copriferro garantito dai distanziatori su tutte le facce', 'Casseri stabili e a tenuta, prima e durante il getto', 'Disarmo solo dopo la maturazione prevista'] },
];
(function () { var a = 0, n = 0; PV_CH.forEach(function (c) { c.start = a; if (c.sidx) c.idx = c.sidx; else { c.idx = n; n++; } a += c.dur; }); })();
const PV_END = PV_CH[PV_CH.length - 1].start + PV_CH[PV_CH.length - 1].dur;

// ---- Player: disegna la scena nel riquadro e la fa avanzare capitolo per capitolo ----
const SG = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const EIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const EO = (x) => 1 - Math.pow(1 - x, 3);
const KIT = {
  rng(s) { let x = s * 7 + 1; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; },
  eio: EIO, eo: EO,
  breathe: (t, a, p) => 1 + a * Math.sin(t * 2 * Math.PI / p),
};
const KEYS = ["pic", "sca", "mag", "arm", "cas", "get", "dis", "tra", "par", "rin", "crit"];

function stato(idx, t, dur) {
  const p = EIO(SG(t, 1.2, dur - 3)), s = { t };
  KEYS.forEach((k, i) => { s[k] = i + 1 < idx ? 1 : i + 1 === idx ? p : 0; });
  if (idx === 0) { KEYS.forEach((k) => { s[k] = 1; }); s.rin = 0; s.par = 0; s.crit = 0; }
  if (idx === 9) s.rin = 0;
  if (idx === 11) Object.assign(s, { pic: 1, sca: 1, mag: 1, arm: 1, cas: 1, get: 0.55, dis: 0, tra: 0, rin: 0 });
  if (idx === 12) KEYS.forEach((k, i) => { s[k] = i < 4 ? 1 : 0; });
  s.atb = idx === 12 ? p : idx >= 5 || idx === 0 ? 1 : 0;
  s.hl = 0; s.hlo = 0;
  if (idx === 11) { const seg3 = (dur - 3) / 3, k = Math.floor((t - 2) / seg3); s.hl = t < 2 ? 0 : Math.min(3, k + 1); s.hlo = EO(SG(t - 2 - (s.hl - 1) * seg3, 0, 0.5)); }
  return s;
}
const capitoloA = (T) => { for (let i = PV_CH.length - 1; i >= 0; i--) if (T >= PV_CH[i].start - 1e-6) return PV_CH[i]; return PV_CH[0]; };
const orologio = (sec) => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); };
const escT = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// el contiene .pv-stage, .pv-cam, .pv-eb, .pv-ti, .pv-sub, .pv-ctl, .pv-seg, .pv-name, .pv-play, .pv-time, .pv-prog > div, .pv-full
function monta(el, opts = {}) {
  const q = (s) => el.querySelector(s);
  const stage = q(".pv-stage"), cam = q(".pv-cam");
  let w = null, camCfg = null, t = 0, segA = 0, segB = PV_END, playing = false, raf = null, ultimo = null, nomeVista = "";
  const onCap = opts.onCapitolo || (() => {});
  let vel = Number(localStorage.getItem("vel-video")) || 1;
  const segnaVel = () => el.querySelectorAll("[data-vel]").forEach((b) => b.classList.toggle("on", Number(b.dataset.vel) === vel));
  el.querySelectorAll("[data-vel]").forEach((b) => (b.onclick = () => { vel = Number(b.dataset.vel); localStorage.setItem("vel-video", String(vel)); segnaVel(); }));
  segnaVel();

  function vista(key, nome) {
    w = ENGINES[key].world(KIT);
    cam.innerHTML = w.markup;
    w.bind(cam);
    stage.style.cssText = PV_VARS[key];
    camCfg = PV_CAM[key];
    nomeVista = nome || "";
    q(".pv-name").textContent = nomeVista;
    ultimo = null;
    frame();
  }
  function frame() {
    const ch = capitoloA(Math.min(t, PV_END - 0.001)), lt = t - ch.start;
    w.render(stato(ch.idx, lt, ch.dur));
    const c = camCfg;
    let ox, oy, z;
    if (ch.idx === 11) { ox = c[2]; oy = c[3]; z = c[4] + (c[5] - c[4]) * lt / ch.dur; } else { ox = c[0]; oy = c[1]; z = 1 + 0.035 * lt / ch.dur; }
    cam.style.transformOrigin = `${(ox / 19.2).toFixed(3)}% ${(oy / 10.8).toFixed(3)}%`;
    cam.style.transform = `scale(${z.toFixed(4)})`;
    if (ch !== ultimo) {
      ultimo = ch;
      q(".pv-eb").textContent = ch.idx === 0 ? nomeVista : ch.eb;
      q(".pv-ti").textContent = ch.ti;
      q(".pv-sub").textContent = ch.sub;
      q(".pv-sub").hidden = !ch.sub;
      q(".pv-ctl").innerHTML = ch.k.map((x) => `<p><span></span>${escT(x)}</p>`).join("");
      onCap(ch);
    }
    const o = ch.idx === 0 ? -0.8 : 0, fo = (a) => EO(SG(lt, a, a + 0.6)).toFixed(3);
    q(".pv-eb").style.opacity = fo(0.2 + o);
    q(".pv-ti").style.opacity = fo(0.35 + o);
    q(".pv-sub").style.opacity = fo(1 + o);
    [...q(".pv-ctl").children].forEach((p, i) => { p.style.opacity = fo(ch.idx === 11 ? 2 + i * (ch.dur - 3) / 3 : 2.4 + i * 1.1); });
    const intero = segA === 0 && segB >= PV_END;
    q(".pv-seg").textContent = intero ? "Video integrale" : "Solo la fase: " + capitoloA(segA + 0.01).c;
    q(".pv-full").hidden = intero;
    q(".pv-time").textContent = orologio(t - segA) + " / " + orologio(segB - segA);
    q(".pv-prog > div").style.width = (100 * SG(t, segA, segB)).toFixed(2) + "%";
    q(".pv-play").classList.toggle("on", playing);
    q(".pv-play").setAttribute("aria-label", playing ? "Pausa" : "Riproduci");
  }
  function ferma() { if (raf) cancelAnimationFrame(raf); raf = null; playing = false; }
  function avvia() {
    if (raf) return;
    playing = true;
    let last = performance.now();
    const tick = (now) => {
      if (!el.isConnected) { ferma(); return; }
      t += Math.min(0.1, (now - last) / 1000) * vel; last = now;
      if (t >= segB) { t = segB; ferma(); frame(); return; }
      frame();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    frame();
  }
  function tratto(a, b, partenza, play = true) { ferma(); segA = a; segB = b; t = partenza ?? a; frame(); if (play) avvia(); }
  function playPausa() { if (playing) { ferma(); frame(); return; } if (t >= segB - 0.05) t = segA; avvia(); }
  q(".pv-play").onclick = playPausa;
  // clic o trascinamento sulla barra: si va avanti o indietro nel tratto in riproduzione
  const barra = q(".pv-prog");
  const salta = (ev) => {
    const r = barra.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    t = Math.min(segB - 0.01, segA + f * (segB - segA));
    ultimo = null;
    frame();
  };
  barra.setAttribute("role", "slider");
  barra.setAttribute("aria-label", "Avanzamento del video");
  barra.tabIndex = 0;
  barra.onpointerdown = (ev) => { barra.setPointerCapture(ev.pointerId); salta(ev); barra.onpointermove = salta; };
  barra.onpointerup = barra.onpointercancel = () => { barra.onpointermove = null; };
  barra.onkeydown = (ev) => {
    const d = ev.key === "ArrowRight" ? 5 : ev.key === "ArrowLeft" ? -5 : 0;
    if (!d) return;
    ev.preventDefault();
    t = Math.min(segB - 0.01, Math.max(segA, t + d)); ultimo = null; frame();
  };
  q(".pv-full").onclick = () => tratto(0, PV_END);
  if (opts.vista) vista(opts.vista, opts.nome);
  return { vista, tratto, playPausa, ferma, capitolo: () => capitoloA(Math.min(t, PV_END - 0.001)) };
}

window.VIDEO_FONDAZIONI = { PV_CH, PV_END, monta, orologio };
})();
