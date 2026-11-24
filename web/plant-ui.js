/* =====================================================================
   CENTRALE TABELBALA — Interface de conduite (synoptique)
   Code original — usage libre et gratuit.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const Plant = window.CTPlant;
  const plant = new Plant(window.CT_PLANTS);
  const P = { sel: null, running: true, speed: 1, hits: [], view: { s: 1, ox: 0, oy: 0 }, trendWin: 300, tab: 'journal', blink: 0, cur: 'tab1', scen: null };
  const LV = { 30: '#f5a524', 11: '#c77dff', 5.5: '#4cc9f0', 0.4: '#3ddc84' };
  const DEAD = '#3b4a5b';
  const ST_COL = { arret: '#2a3644', lancement: '#a07a12', montee: '#a07a12', pret: '#2563a8', couple: '#1f7a45', decharge: '#167a7a', refroid: '#3d4c5c', declenche: '#b3261e' };
  const fk = (x) => (Math.abs(x) >= 1000 ? (x / 1000).toFixed(2).replace('.', ',') + ' MW' : Math.round(x) + ' kW');
  const nf = (x, d) => x.toFixed(d).replace('.', ',');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ----------------------------- Chargement ------------------------- */
  function load(id, scen) {
    P.cur = id; P.scen = scen || null; P.sel = null;
    plant.load(id, scen);
    plant.onLog = (type, msg) => { if (type === 'decl' || type === 'alarme') ptoast(msg, type); };
    P.speed = scen && scen.init.vitesse ? scen.init.vitesse : 1;
    $('pSpeed').value = String(P.speed); $('pCentrale').value = id;
    $('pSaison').value = plant.saison; $('pMeteo').value = plant.meteo;
    setModeUI();
    showCard(); side(true); renderLog(true); $('pside').scrollTop = 0;
    if (!P.running) toggleRun();
  }
  function setModeUI() {
    document.querySelectorAll('#pMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === plant.mode));
  }

  /* ----------------------------- Toasts ----------------------------- */
  let lastToast = 0;
  function ptoast(msg, type) {
    const now = performance.now(); if (now - lastToast < 250) return; lastToast = now;
    const d = document.createElement('div'); d.className = 'toast' + (type === 'alarme' ? ' warn' : type === 'info' ? ' info' : ''); d.textContent = msg;
    const box = $('ptoasts'); box.appendChild(d); while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => d.remove(), 5200);
  }

  /* ---------------------------- Synoptique -------------------------- */
  const syn = $('syn'), ctx = syn.getContext('2d');
  let DPR = 1;
  function resize() {
    DPR = window.devicePixelRatio || 1;
    [syn, $('trend')].forEach((c) => { const r = c.getBoundingClientRect(); c.width = Math.max(1, r.width * DPR); c.height = Math.max(1, r.height * DPR); });
  }
  function fitView() {
    const c = plant.c, W = syn.width, H = syn.height - (document.body.classList.contains('mobile') ? 40 * DPR : 0);
    const uz = P.uz || 1, s = Math.min(W / c.W, H / c.Hh) * uz;
    P.view = { s, ox: (W - c.W * s) / 2 + (P.upx || 0), oy: (H - c.Hh * s) / 2 + (P.upy || 0) };
  }
  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function text(t, x, y, o) {
    o = o || {}; const fs = Math.round((o.s || 12) * 1.22); ctx.font = (o.b ? 'bold ' : '') + fs + 'px Segoe UI, Arial';
    ctx.textAlign = o.a || 'left'; ctx.textBaseline = o.bl || 'middle';
    if (o.bg) { const w = ctx.measureText(t).width, x0 = o.a === 'center' ? x - w / 2 : o.a === 'right' ? x - w : x; ctx.fillStyle = o.bg; ctx.fillRect(x0 - 3, y - fs / 2 - 2, w + 6, fs + 4); }
    ctx.fillStyle = o.c || '#c9d6e3'; ctx.fillText(t, x, y);
  }
  function hit(type, ref, x, y, w, h) { P.hits.push({ type, ref, x, y, w, h }); }
  function busColor(b) { return b.live ? (LV[b.kV] || '#f5a524') : DEAD; }
  function breaker(x, y, closed, tripped, type, ref) {
    const s = 8; const blink = (P.blink % 1) < 0.5;
    ctx.lineWidth = 2;
    if (tripped) { ctx.fillStyle = blink ? '#ffb020' : '#7a4a00'; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); ctx.strokeStyle = '#ffb020'; ctx.strokeRect(x - s, y - s, 2 * s, 2 * s); }
    else if (closed) { ctx.fillStyle = '#e0453a'; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); ctx.strokeStyle = '#ff8a80'; ctx.strokeRect(x - s, y - s, 2 * s, 2 * s); }
    else { ctx.fillStyle = '#0b121b'; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); ctx.strokeStyle = '#3ddc84'; ctx.strokeRect(x - s, y - s, 2 * s, 2 * s); }
    if (type) hit(type, ref, x - 12, y - 12, 24, 24);
  }
  function trafo(x, y, col1, col2) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = col1; ctx.beginPath(); ctx.arc(x, y - 7, 11, 0, 7); ctx.stroke();
    ctx.strokeStyle = col2; ctx.beginPath(); ctx.arc(x, y + 7, 11, 0, 7); ctx.stroke();
  }
  function selRing(x, y, w, h) { ctx.strokeStyle = 'rgba(245,165,36,.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); }

  function drawSyn() {
    const c = plant.c, W = syn.width, H = syn.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0a1119'; ctx.fillRect(0, 0, W, H);
    fitView();
    const v = P.view; ctx.setTransform(v.s, 0, 0, v.s, v.ox, v.oy);
    P.hits = [];
    const bm = plant.busMap;
    // titre
    // légende
    const lx = c.W - 330; let ly = 22;
    ctx.fillStyle = '#e0453a'; ctx.fillRect(lx, ly - 6, 12, 12); text('fermé', lx + 18, ly, { s: 11 });
    ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 2; ctx.strokeRect(lx + 70, ly - 6, 12, 12); text('ouvert', lx + 88, ly, { s: 11 });
    ctx.fillStyle = '#ffb020'; ctx.fillRect(lx + 145, ly - 6, 12, 12); text('déclenché', lx + 163, ly, { s: 11 });
    ly = 42; [[30, '30 kV'], [11, '11 kV'], [5.5, '5,5 kV'], [0.4, '400 V']].forEach(([k, t], i) => { ctx.strokeStyle = LV[k]; ctx.lineWidth = 4; line(lx + i * 75, ly, lx + i * 75 + 18, ly); text(t, lx + i * 75 + 24, ly, { s: 11 }); });

    // branches
    c.branches.forEach((br) => {
      const a = bm[br.a], b = bm[br.b];
      const live = br.closed && a.live;
      if (br.h) {
        ctx.strokeStyle = br.closed && (a.live || b.live) ? busColor(a.live ? a : b) : DEAD; ctx.lineWidth = 4;
        line(br.h.x1, br.h.y, br.h.x2, br.h.y);
        const mx = (br.h.x1 + br.h.x2) / 2;
        breaker(mx, br.h.y, br.closed, !!br.trip, 'branch', br);
        if (Math.abs(br.P) > 5) text(fk(Math.abs(br.P)), mx, br.h.y + 22, { s: 10, a: 'center', c: '#9fb3c8' });
        if (P.sel === br) selRing(mx - 16, br.h.y - 16, 32, 32);
      } else if (br.v) {
        const x = br.v.x, y1 = br.v.y1, y2 = br.v.y2;
        if (br.type === 'tr') {
          const ym = (y1 + y2) / 2 + 10;
          const colH = br.closed && a.live ? busColor(a) : DEAD, colL = b.live ? busColor(b) : DEAD;
          ctx.lineWidth = 3; ctx.strokeStyle = colH; line(x, y1, x, ym - 18); ctx.strokeStyle = colL; line(x, ym + 18, x, y2);
          trafo(x, ym, colH, colL);
          breaker(x, y1 + 38, br.closed, !!br.trip, 'branch', br);
          text(br.nom, x + 18, ym - 12, { s: 11, b: true });
          text(nf(br.Sn / 1000, 1) + ' MVA', x + 18, ym + 2, { s: 10, c: '#7d91a6' });
          if (br.closed && a.live) text(fk(br.S) + ' · ' + Math.round(br.load * 100) + ' %', x + 18, ym + 16, { s: 10, c: br.load > 1 ? '#ff5d5d' : '#9fb3c8' });
          hit('branch', br, x - 16, ym - 22, 60, 44);
          if (P.sel === br) selRing(x - 18, ym - 26, 100, 52);
        } else {
          ctx.lineWidth = 3; ctx.strokeStyle = live ? busColor(a) : DEAD; line(x, y1, x, y2);
          const ym = (y1 + y2) / 2;
          breaker(x, ym, br.closed, !!br.trip, 'branch', br);
          text(br.nom, x + 14, ym - 8, { s: 10, c: '#9fb3c8' });
          if (br.closed && a.live) text(Math.round(br.I) + ' A', x + 14, ym + 8, { s: 10, c: br.I > (br.prot ? br.prot.Is : 1e9) ? '#ff5d5d' : '#7d91a6' });
          if (P.sel === br) selRing(x - 16, ym - 16, 32, 32);
        }
      }
    });
    // départs
    c.feeders.forEach((f) => {
      const b = bm[f.bus]; const live = f.closed && b.live;
      const col = live ? busColor(b) : DEAD;
      ctx.lineWidth = 3; ctx.strokeStyle = col;
      if (f.aux) {
        const y2 = b.y + 95; line(f.x, b.y, f.x, y2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.x - 6, y2 - 8); ctx.lineTo(f.x + 6, y2 - 8); ctx.lineTo(f.x, y2 + 2); ctx.fill();
        breaker(f.x, b.y + 40, f.closed, !!f.trip, 'feeder', f);
        text(f.nom, f.x, y2 + 14, { s: 10, a: 'center', c: '#9fb3c8' });
        text(fk(f.P), f.x, y2 + 27, { s: 10, a: 'center', c: '#7d91a6' });
      } else {
        const y2 = 82; line(f.x, b.y, f.x, y2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.x - 7, y2 + 10); ctx.lineTo(f.x + 7, y2 + 10); ctx.lineTo(f.x, y2 - 2); ctx.fill();
        breaker(f.x, b.y - 42, f.closed, !!f.trip, 'feeder', f);
        text(f.nom, f.x, y2 - 30, { s: 12, b: true, a: 'center', c: '#fff' });
        let st = live ? fk(f.P) + ' · ' + Math.round(f.I) + ' A' : (f.trip ? 'DÉCLENCHÉ ' + f.trip : f.reason === 'délestage' ? 'DÉLESTÉ' : f.reason === 'black-out' ? 'HORS TENSION' : !f.closed ? 'OUVERT' : 'HORS TENSION');
        text(st, f.x, y2 - 14, { s: 11, a: 'center', c: live ? '#9fb3c8' : (f.trip || f.reason === 'délestage' ? '#ffb020' : '#7d91a6') });
        if (f.fault) text('⚡ COURT-CIRCUIT', f.x, y2 + 26, { s: 11, b: true, a: 'center', c: '#ff5d5d' });
        hit('feeder', f, f.x - 55, y2 - 40, 110, 40);
      }
      if (P.sel === f) selRing(f.x - 58, (f.aux ? b.y + 28 : 40), 116, f.aux ? 110 : (b.y - 42 + 14 - 40));
    });
    // PV
    const pv = c.pv;
    if (pv) {
      const b = bm[pv.bus]; const live = pv.closed && b.live;
      ctx.lineWidth = 3; ctx.strokeStyle = live ? busColor(b) : DEAD; line(pv.x, b.y, pv.x, pv.y - 22);
      breaker(pv.x, b.y + 45, pv.closed, false, 'pv', pv);
      const x = pv.x, y = pv.y;
      ctx.fillStyle = pv.st === 'marche' && pv.P > 1 ? '#1b3a5c' : '#16222f'; ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - 30, y + 20); ctx.lineTo(x - 18, y - 20); ctx.lineTo(x + 34, y - 20); ctx.lineTo(x + 22, y + 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let k = 1; k < 4; k++) { const t = k / 4; line(x - 30 + 12 * t * 0 + (12) * t, y + 20 - 40 * t, x + 22 + 12 * t, y + 20 - 40 * t); }
      for (let k = 1; k < 4; k++) { const t = k / 4; line(x - 30 + 52 * t, y + 20, x - 18 + 52 * t, y - 20); }
      const sun = Math.min(1, pv.avail / pv.Pc / 0.9);
      ctx.fillStyle = 'rgba(255,214,10,' + (0.25 + 0.75 * sun) + ')'; ctx.beginPath(); ctx.arc(x + 40, y - 34, 9, 0, 7); ctx.fill();
      if (pv.cloud < 0.8) { ctx.fillStyle = 'rgba(180,190,200,.85)'; ctx.beginPath(); ctx.arc(x + 34, y - 28, 8, 0, 7); ctx.arc(x + 44, y - 26, 7, 0, 7); ctx.arc(x + 39, y - 32, 7, 0, 7); ctx.fill(); }
      text('Centrale PV', x, y + 36, { s: 12, b: true, a: 'center', c: '#fff' });
      text(nf(pv.Pc / 1000, 1) + ' MWc', x, y + 51, { s: 10, a: 'center', c: '#7d91a6' });
      const pt = pv.telemesure ? (pv.st === 'marche' ? fk(pv.P) : 'découplé') : 'P = ? (non mesurée)';
      text(pt, x, y + 66, { s: 11, a: 'center', c: pv.telemesure ? '#ffd60a' : '#ffb020' });
      if (pv.limit < 100) text('limitation ' + Math.round(pv.limit) + ' %', x, y + 80, { s: 10, a: 'center', c: '#ffb020' });
      hit('pv', pv, x - 40, y - 40, 90, 120);
      if (P.sel === pv) selRing(x - 44, y - 46, 98, 134);
    }
    // groupes
    c.gens.forEach((g) => {
      const b = bm[g.bus];
      const top = b.y, y = g.y;
      const colBus = b.live ? busColor(b) : DEAD;
      const colGen = g.cb && b.live ? (LV[g.kV] || '#3ddc84') : (g.V > 0.5 ? (LV[g.kV] || '#3ddc84') : DEAD);
      ctx.lineWidth = 3;
      if (g.tp) {
        const ytp = top + (y - top) * 0.42;
        ctx.strokeStyle = g.cb ? colBus : DEAD; line(g.x, top, g.x, ytp - 18);
        trafo(g.x, ytp, g.cb ? colBus : DEAD, colGen);
        ctx.strokeStyle = colGen; line(g.x, ytp + 18, g.x, y - 24);
        breaker(g.x, y - 46, g.cb, g.st === 'declenche', 'gen', g);
      } else {
        ctx.strokeStyle = g.cb ? colBus : DEAD; line(g.x, top, g.x, top + 30);
        ctx.strokeStyle = colGen; line(g.x, top + 30, g.x, y - 24);
        breaker(g.x, top + 36, g.cb, g.st === 'declenche', 'gen', g);
      }
      // machine
      const blink = (P.blink % 1) < 0.5;
      let fill = ST_COL[g.st] || '#2a3644';
      if (g.st === 'declenche' && blink) fill = '#5a1410';
      if (!g.avail) fill = '#1a2129';
      ctx.fillStyle = fill; ctx.strokeStyle = g.cb ? '#9dffc8' : '#9fb3c8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(g.x, y, 23, 0, 7); ctx.fill(); ctx.stroke();
      text('G', g.x, y - 5, { s: 14, b: true, a: 'center', c: '#fff' });
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let k = 0; k <= 12; k++) { const xx = g.x - 7 + k * 14 / 12, yy = y + 9 - 3 * Math.sin(k / 12 * 2 * Math.PI); k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
      if (g.damaged || !g.avail) { ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2.5; line(g.x - 16, y - 16, g.x + 16, y + 16); line(g.x - 16, y + 16, g.x + 16, y - 16); }
      text(g.id, g.x, y + 34, { s: 12, b: true, a: 'center', c: '#fff' });
      text(g.marque + ' ' + g.modele.split('–')[0].replace(g.marque, '').replace(/\(.*\)/, '').trim(), g.x, y + 48, { s: 10, a: 'center', c: '#7d91a6' });
      if (g.cb) {
        const pct = g.Pe / plant.pmax(g);
        text(fk(g.Pe), g.x, y + 62, { s: 11, a: 'center', c: g.Pe < 0 ? '#ff5d5d' : '#9dffc8' });
        const bw = 52; ctx.fillStyle = '#1b2632'; ctx.fillRect(g.x - bw / 2, y + 70, bw, 6);
        ctx.fillStyle = pct > 1 ? '#ff5d5d' : pct < plant.minTech ? '#ffb020' : '#3ddc84'; ctx.fillRect(g.x - bw / 2, y + 70, bw * Math.max(0, Math.min(1, pct)), 6);
      } else {
        const lab = !g.avail ? 'Indisponible' : g.damaged ? 'À inspecter' : Plant.STATE_LABEL[g.st];
        text(lab, g.x, y + 62, { s: 10, a: 'center', c: g.st === 'declenche' ? '#ff8a80' : g.st === 'pret' ? '#8fc3ff' : '#7d91a6' });
      }
      hit('gen', g, g.x - 28, y - 28, 56, 106);
      if (P.sel === g) selRing(g.x - 32, y - 30, 64, 110);
    });
    // jeux de barres (par-dessus)
    c.buses.forEach((b) => {
      ctx.strokeStyle = busColor(b); ctx.lineWidth = 7; ctx.lineCap = 'round'; line(b.x1, b.y, b.x2, b.y); ctx.lineCap = 'butt';
      const lbl = b.nom + (b.live ? '  ' + nf(b.V * b.kV, b.kV < 1 ? 0 : 1).replace(/,0$/, '') + (b.kV < 1 ? '' : '') : '  hors tension');
      const vtxt = b.live ? (b.kV < 1 ? Math.round(b.V * 400) + ' V' : nf(b.V * b.kV, 1) + ' kV') + ' · ' + nf(b.f, 2) + ' Hz' : 'hors tension';
      text(b.nom, b.x1 + 4, b.y - 15, { s: 11, b: true, c: b.live ? '#dbe6f2' : '#7d91a6', bg: '#0a1119' });
      text(vtxt, b.x1 + 4, b.y + 16, { s: 10, c: b.live ? '#9fb3c8' : '#5d6f82', bg: '#0a1119' });
      hit('bus', b, b.x1, b.y - 8, b.x2 - b.x1, 16);
      if (P.sel === b) selRing(b.x1 - 4, b.y - 10, b.x2 - b.x1 + 8, 20);
      void lbl;
    });
  }

  // déplacement / zoom tactile (un doigt : déplacer ; deux doigts : zoomer)
  const ptrs = new Map(); let gest = null, moved = false;
  syn.style.touchAction = 'none';
  syn.addEventListener('pointerdown', (e) => {
    const r = syn.getBoundingClientRect(); ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    try { syn.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    moved = false;
    if (ptrs.size === 1) gest = { mode: 'pan', x0: e.clientX - r.left, y0: e.clientY - r.top, px: P.upx || 0, py: P.upy || 0 };
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, uz0: P.uz || 1, px: P.upx || 0, py: P.upy || 0, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; moved = true; }
  });
  syn.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !gest) return;
    const r = syn.getBoundingClientRect(); ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    if (gest.mode === 'pan' && ptrs.size === 1) {
      const p = ptrs.get(e.pointerId), dx = p.x - gest.x0, dy = p.y - gest.y0;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved && (P.uz || 1) > 1.001) { P.upx = gest.px + dx * DPR; P.upy = gest.py + dy * DPR; }
    } else if (gest.mode === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const uz = Math.max(1, Math.min(5, gest.uz0 * Math.hypot(a.x - b.x, a.y - b.y) / gest.d0));
      const k = uz / gest.uz0, cx = syn.width / 2, cy = syn.height / 2, mx = gest.mx * DPR, my = gest.my * DPR;
      P.uz = uz; P.upx = (gest.px + cx - mx) * k - cx + mx; P.upy = (gest.py + cy - my) * k - cy + my;
      if (uz <= 1.001) { P.upx = 0; P.upy = 0; }
    }
  });
  const pend = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) gest = null; else if (gest && gest.mode === 'pinch') gest = null; };
  syn.addEventListener('pointerup', pend); syn.addEventListener('pointercancel', pend);
  syn.addEventListener('click', (e) => {
    if (moved) { moved = false; return; }
    const r = syn.getBoundingClientRect(); const v = P.view;
    const x = ((e.clientX - r.left) * DPR - v.ox) / v.s, y = ((e.clientY - r.top) * DPR - v.oy) / v.s;
    const order = ['gen', 'feeder', 'pv', 'branch', 'bus'];
    let found = null;
    for (const t of order) { found = P.hits.find((h) => h.type === t && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h); if (found) break; }
    P.sel = found ? found.ref : null; P.selType = found ? found.type : null; side(true);
    if (document.body.classList.contains('mobile')) document.body.classList.toggle('side-open', !!P.sel);
  });
  syn.addEventListener('mousemove', (e) => {
    const r = syn.getBoundingClientRect(); const v = P.view;
    const x = ((e.clientX - r.left) * DPR - v.ox) / v.s, y = ((e.clientY - r.top) * DPR - v.oy) / v.s;
    syn.style.cursor = P.hits.some((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ? 'pointer' : 'default';
  });

  /* ------------------------------ KPI ------------------------------- */
  function kpis() {
    const s = plant.summary(), pv = plant.c.pv;
    const fcol = !s.live ? '#ff5d5d' : Math.abs(s.f - 50) <= 0.2 ? '#3ddc84' : Math.abs(s.f - 50) <= 1 ? '#ffb020' : '#ff5d5d';
    const set = (id, v, col) => { const el = $(id); el.textContent = v; if (col) el.style.color = col; };
    set('kClock', plant.clock(), null);
    $('kClockSub').textContent = (plant.saison === 'hiver' ? 'Hiver' : 'Été') + ' · ×' + P.speed + (P.running ? '' : ' · PAUSE');
    set('kF', s.live ? nf(s.f, 2) + ' Hz' : '— Hz', fcol);
    set('kV', s.live ? nf(s.V * 30, 1) + ' kV' : '—', s.live && Math.abs(s.V - 1) < 0.05 ? '#dbe6f2' : '#ffb020');
    set('kC', fk(s.Pc)); set('kG', fk(s.Pg));
    if (pv) set('kPV', pv.telemesure ? fk(s.Ppv) : '? (non mesurée)', pv.telemesure ? '#ffd60a' : '#ffb020'); else set('kPV', 'sans PV', '#7d91a6');
    set('kR', fk(s.res), s.res >= s.need ? '#3ddc84' : '#ff5d5d'); $('kRSub').textContent = 'requise ' + fk(s.need);
    set('kN', s.nCoupled + ' / ' + s.nAvail, null); $('kNSub').textContent = 'en ligne ' + fk(s.devOnline);
  }

  /* --------------------------- Panneau droit ------------------------ */
  let sideBuilt = null;
  function side(force) {
    const box = $('pdetail');
    if (!force && sideBuilt === P.sel) { liveSide(); return; }
    sideBuilt = P.sel;
    const s = P.sel, t = P.selType;
    if (!s) { box.innerHTML = overviewHtml(); bindOverview(); liveSide(); return; }
    if (t === 'gen') box.innerHTML = genHtml(s);
    else if (t === 'feeder') box.innerHTML = feederHtml(s);
    else if (t === 'pv') box.innerHTML = pvHtml(s);
    else if (t === 'branch') box.innerHTML = branchHtml(s);
    else box.innerHTML = '<h3>' + esc(s.nom) + '</h3><div class="sub">Jeu de barres ' + nf(s.kV, s.kV < 1 ? 1 : 1) + ' kV</div><div class="box"><div id="pl"></div></div>';
    bindSide(s, t); liveSide();
  }
  function btn(id, label, cls) { return '<button class="btn ' + (cls || '') + '" id="' + id + '">' + label + '</button>'; }
  function overviewHtml() {
    const c = plant.c;
    return '<h3>' + esc(c.nom) + '</h3><div class="sub">Cliquez sur un groupe, un départ, un disjoncteur ou la centrale PV pour le commander.</div>' +
      '<div class="box"><h4>Groupes</h4><table class="gt" id="gt"></table></div>' +
      '<div class="box"><h4>Paramètres d\'exploitation</h4>' +
      field('oRes', 'Réserve tournante minimale', plant.reserveMin, 'kW') +
      (c.pv ? field('oCouv', 'Couverture de la production PV', Math.round(plant.couvPV * 100), '%') : '') +
      field('oMin', 'Minimum technique des groupes', Math.round(plant.minTech * 100), '%') +
      field('oNuit', 'Charge creux de nuit (été)', c.charge.nuit, 'kW') + field('oPte', 'Charge de pointe (été)', c.charge.pointe, 'kW') +
      '<div class="field"><label for="oDev">Limiter à la puissance développable</label><div><input type="checkbox" id="oDev" ' + (plant.limiterDev ? 'checked' : '') + '></div></div>' +
      '<div style="color:var(--mute);font-size:11px">L\'hiver, la charge est réduite à 60 %. Les puissances développables proviennent de la fiche technique (parc au 31/12/2025).</div></div>';
  }
  function field(id, label, val, unit) { return '<div class="field"><label>' + label + '</label><div class="u"><input type="text" id="' + id + '" value="' + val + '"><em>' + unit + '</em></div></div>'; }
  function bindOverview() {
    const num = (id, f) => { const el = $(id); if (el) el.onchange = () => { const v = parseFloat(el.value.replace(',', '.')); if (Number.isFinite(v)) f(v); }; };
    num('oRes', (v) => { plant.reserveMin = v; }); num('oCouv', (v) => { plant.couvPV = v / 100; }); num('oMin', (v) => { plant.minTech = v / 100; });
    num('oNuit', (v) => { plant.c.charge.nuit = v; }); num('oPte', (v) => { plant.c.charge.pointe = v; });
    $('oDev').onchange = (e) => { plant.limiterDev = e.target.checked; };
    $('gt').onclick = (e) => { const tr = e.target.closest('tr'); if (tr && tr.dataset.id) { P.sel = plant.gen(tr.dataset.id); P.selType = 'gen'; side(true); } };
  }
  function genHtml(g) {
    return '<h3>' + g.id + ' — ' + esc(g.marque) + '</h3><div class="sub">' + esc(g.modele) + ' · ' + esc(g.serie) + '<br>' + nf(g.Sn / 1000, 3) + ' MVA · ' + nf(g.kV, 1) + ' kV · ' + g.rpm + ' tr/min' + (g.tp ? ' · ' + esc(g.tp.nom) + ' ' + nf(g.tp.Sn / 1000, 2) + ' MVA (' + esc(g.tp.ratio) + ')' : '') + '</div>' +
      (g.note ? '<div class="note">' + esc(g.note) + '</div>' : '') +
      '<div class="box"><h4>État et mesures</h4><div id="pl"></div></div>' +
      '<div class="box"><h4>Commandes</h4><div class="row">' + btn('gStart', 'Démarrer', 'primary') + btn('gStop', 'Arrêter') + btn('gCpl', 'Coupler') + btn('gDec', 'Découpler') + '</div>' +
      '<div class="row">' + btn('gAck', 'Acquitter') + btn('gUrg', 'Arrêt d\'urgence', 'danger') + '</div>' +
      '<div class="row rg"><span>Vitesse / charge</span>' + btn('gSm', '−') + btn('gSp', '+') + '<span>Tension</span>' + btn('gVm', '−') + btn('gVp', '+') + '</div></div>' +
      '<div class="box" id="syncBox"><h4>Synchronisation</h4><canvas id="sync" width="300" height="190"></canvas><div class="row">' + btn('gForce', 'Coupler sans synchro-check', 'danger') + '</div></div>' +
      '<div class="box"><h4>Caractéristiques</h4>' +
      '<div class="meas"><span>Puissance nominale</span><b>' + fk(g.Pn) + '</b></div>' +
      field('gDev', 'Puissance développable', g.Pdev, 'kW') +
      '<div class="field"><label for="gAv">Groupe disponible</label><div><input type="checkbox" id="gAv" ' + (g.avail ? 'checked' : '') + '></div></div></div>';
  }
  function feederHtml(f) {
    const pr = f.prot;
    return '<h3>' + esc(f.nom) + '</h3><div class="sub">' + esc(plant.busMap[f.bus].nom) + (f.tc ? ' · TC ' + esc(f.tc) : '') + '</div>' +
      '<div class="box"><h4>État et mesures</h4><div id="pl"></div></div>' +
      '<div class="box"><h4>Commandes</h4><div class="row">' + btn('fC', 'Fermer', 'primary') + btn('fO', 'Ouvrir') + btn('fAck', 'Acquitter') + '</div></div>' +
      (pr ? '<div class="box"><h4>Protection ampèremétrique</h4>' + field('pIs', 'I> seuil', pr.Is, 'A') + field('pTs', 'I> temporisation', pr.ts, 's') + field('pIss', 'I>> seuil', pr.Iss, 'A') + field('pTss', 'I>> temporisation', pr.tss, 's') + '</div>' : '') +
      (!f.aux ? '<div class="box"><h4>Délestage fréquencemétrique</h4><div class="field"><label>Seuil</label><select id="fSt">' + [[0, 'Non délesté'], [1, '1er seuil — 49,0 Hz'], [2, '2e seuil — 48,6 Hz'], [3, '3e seuil — 48,2 Hz']].map(([k, t]) => '<option value="' + k + '" ' + (f.stage === k ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></div><div class="field"><label>Part de la charge</label><div class="u"><input type="text" id="fPart" value="' + Math.round(f.part * 100) + '"><em>%</em></div></div></div>' +
        '<div class="box"><h4>Incidents</h4><div class="row">' + btn('fCC', 'Court-circuit en ligne', 'danger') + btn('fSur', f.surcharge > 1 ? 'Fin de surcharge' : 'Surcharge +60 %', 'danger') + '</div>' +
        '<div class="field"><label for="fFail">Défaillance disjoncteur</label><div><input type="checkbox" id="fFail" ' + (f.cbFail ? 'checked' : '') + '></div></div></div>' : '');
  }
  function pvHtml(pv) {
    return '<h3>Centrale PV</h3><div class="sub">' + nf(pv.Pc / 1000, 1) + ' MWc · raccordée au ' + esc(plant.busMap[pv.bus].nom) + '</div>' +
      '<div class="box"><h4>État et mesures</h4><div id="pl"></div></div>' +
      '<div class="box"><h4>Limitation de puissance (bridage)</h4><input type="range" id="pvL" min="0" max="100" value="' + Math.round(pv.limit) + '" style="width:100%"><div id="pvLt" style="text-align:right"></div><div style="color:var(--mute);font-size:11px">En mode AUTO, la gestion de centrale ajuste la limitation pour maintenir les groupes au-dessus du minimum technique.</div></div>' +
      '<div class="box"><h4>Commandes</h4><div class="row">' + btn('pvC', 'Fermer', 'primary') + btn('pvO', 'Ouvrir') + btn('pvN', 'Passage nuageux') + '</div>' +
      '<div class="field"><label for="pvT">Télémesure PV disponible</label><div><input type="checkbox" id="pvT" ' + (pv.telemesure ? 'checked' : '') + '></div></div></div>';
  }
  function branchHtml(br) {
    const pr = br.prot;
    return '<h3>' + esc(br.nom) + '</h3><div class="sub">' + (br.type === 'tr' ? 'Transformateur ' + nf(br.Sn / 1000, 1) + ' MVA · ' + esc(br.ratio) : 'Disjoncteur 30 kV') + (br.tc ? ' · TC ' + esc(br.tc) : '') + '</div>' +
      '<div class="box"><h4>État et mesures</h4><div id="pl"></div></div>' +
      '<div class="box"><h4>Commandes</h4><div class="row">' + btn('bC', 'Fermer', 'primary') + btn('bO', 'Ouvrir') + btn('bAck', 'Acquitter') + '</div></div>' +
      (pr ? '<div class="box"><h4>Protection ampèremétrique</h4>' + field('pIs', 'I> seuil', pr.Is, 'A') + field('pTs', 'I> temporisation', pr.ts, 's') + field('pIss', 'I>> seuil', pr.Iss, 'A') + field('pTss', 'I>> temporisation', pr.tss, 's') + '</div>' : '');
  }
  function say(msg) { if (msg) ptoast(msg, 'alarme'); side(true); }
  function bindSide(s, t) {
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    const protBind = (pr) => {
      if (!pr) return;
      [['pIs', 'Is'], ['pTs', 'ts'], ['pIss', 'Iss'], ['pTss', 'tss']].forEach(([id, k]) => { const el = $(id); if (el) el.onchange = () => { const v = parseFloat(el.value.replace(',', '.')); if (Number.isFinite(v)) pr[k] = v; }; });
    };
    if (t === 'gen') {
      const g = s;
      on('gStart', () => say(plant.start(g))); on('gStop', () => say(plant.stop(g)));
      on('gCpl', () => say(plant.couple(g))); on('gDec', () => { plant.decouple(g); say(); });
      on('gAck', () => { plant.acquit(g); say(); }); on('gUrg', () => { plant.emergency(g); say(); });
      on('gForce', () => { if (confirm('Coupler sans contrôle de synchronisme ? Un faux couplage peut endommager le groupe.')) say(plant.couple(g, true)); });
      const rep = (id, f) => { const b = $(id); if (!b) return; let tm = null; b.onpointerdown = (ev) => { ev.preventDefault(); f(); clearInterval(tm); tm = setInterval(f, 120); }; const st = () => clearInterval(tm); b.onpointerup = st; b.onpointerleave = st; b.onpointercancel = st; };
      rep('gSp', () => { g.manual = true; plant.speed(g, 1); }); rep('gSm', () => { g.manual = true; plant.speed(g, -1); });
      rep('gVp', () => plant.volt(g, 1)); rep('gVm', () => plant.volt(g, -1));
      $('gDev').onchange = (e) => { const v = parseFloat(e.target.value.replace(',', '.')); if (v > 0) g.Pdev = v; };
      $('gAv').onchange = (e) => { g.avail = e.target.checked; if (!g.avail && g.st === 'couple') plant.stop(g); };
    } else if (t === 'feeder') {
      const f = s;
      on('fC', () => say(plant.setFeeder(f, true))); on('fO', () => say(plant.setFeeder(f, false))); on('fAck', () => { plant.acquitFeeder(f); say(); });
      on('fCC', () => { if (f.closed) { f.fault = true; f.failLogged = false; plant.addLog('decl', f.nom + ' : COURT-CIRCUIT en ligne'); } say(f.closed ? '' : 'Le départ est ouvert.'); });
      on('fSur', () => { f.surcharge = f.surcharge > 1 ? 1 : 1.6; plant.addLog('info', f.nom + ' : ' + (f.surcharge > 1 ? 'surcharge simulée +60 %' : 'fin de surcharge')); say(); });
      const fl = $('fFail'); if (fl) fl.onchange = (e) => { f.cbFail = e.target.checked; f.failLogged = false; };
      const st = $('fSt'); if (st) st.onchange = (e) => { f.stage = +e.target.value; };
      const pt = $('fPart'); if (pt) pt.onchange = (e) => { const v = parseFloat(e.target.value.replace(',', '.')); if (v >= 0) f.part = v / 100; };
      protBind(f.prot);
    } else if (t === 'pv') {
      const pv = s;
      $('pvL').oninput = (e) => { pv.limit = +e.target.value; };
      on('pvC', () => { pv.closed = true; plant.addLog('action', 'PV : fermeture du disjoncteur'); say(); });
      on('pvO', () => { pv.closed = false; plant.addLog('action', 'PV : ouverture du disjoncteur'); say(); });
      on('pvN', () => { plant.nuage(0.15, 120); say(); });
      $('pvT').onchange = (e) => { pv.telemesure = e.target.checked; plant.addLog('action', 'PV : télémesure ' + (pv.telemesure ? 'rétablie' : 'indisponible')); };
    } else if (t === 'branch') {
      const br = s;
      on('bC', () => say(plant.setBranch(br, true))); on('bO', () => say(plant.setBranch(br, false))); on('bAck', () => { plant.acquitBranch(br); say(); });
      protBind(br.prot);
    }
  }
  function badge(cls, t) { return '<span class="state ' + cls + '">' + t + '</span>'; }
  function liveSide() {
    const s = P.sel, t = P.selType, box = $('pl');
    if (!s) {
      const gt = $('gt'); if (!gt) return;
      gt.innerHTML = '<tr><th>Groupe</th><th>État</th><th>P</th><th>%</th></tr>' + plant.c.gens.map((g) => {
        const pct = g.cb ? Math.round(g.Pe / plant.pmax(g) * 100) + ' %' : '';
        const cls = g.st === 'couple' ? 'on' : g.st === 'declenche' ? 'bad' : 'off';
        return '<tr data-id="' + g.id + '"><td><b>' + g.id + '</b> <span class="m">' + esc(g.marque) + '</span></td><td>' + badge(cls, !g.avail ? 'Indispo.' : g.damaged ? 'À inspecter' : Plant.STATE_LABEL[g.st]) + '</td><td>' + (g.cb ? fk(g.Pe) : '') + '</td><td>' + pct + '</td></tr>';
      }).join('');
      return;
    }
    if (!box) return;
    let h = '';
    const row = (a, b, c) => '<span>' + a + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + b + '</b>';
    if (t === 'gen') {
      const g = s, i = plant.islOf[g.bus];
      const cls = g.st === 'couple' ? 'on' : g.st === 'declenche' ? 'bad' : 'off';
      h += '<div style="margin-bottom:6px">' + badge(cls, Plant.STATE_LABEL[g.st]) + (g.reason ? ' <span style="color:#ff8a80;font-size:12px">' + esc(g.reason) + '</span>' : '') + (g.damaged ? ' ' + badge('bad', 'À inspecter') : '') + '</div><div class="meas">';
      const S = Math.hypot(g.Pe, g.Qe);
      h += row('Puissance active', g.cb ? fk(g.Pe) + ' (' + Math.round(g.Pe / plant.pmax(g) * 100) + ' %)' : '—', g.Pe < 0 ? '#ff5d5d' : null);
      h += row('Puissance réactive', g.cb ? Math.round(g.Qe) + ' kvar' : '—');
      h += row('Facteur de puissance', g.cb && S > 1 ? nf(Math.abs(g.Pe) / S, 2) : '—');
      h += row('Courant', g.cb ? Math.round(g.I) + ' A' : '—');
      h += row('Tension', nf(g.V * g.kV, g.kV < 1 ? 3 : 2) + ' kV');
      h += row('Fréquence', nf(g.s * 50, 2) + ' Hz');
      h += row('Vitesse', Math.round(g.s * g.rpm) + ' tr/min');
      h += row('Consigne vitesse', nf(g.sref * 50, 2) + ' Hz');
      h += '</div>';
      // synchronisation
      const sb = $('syncBox');
      if (sb) {
        const show = !g.cb && g.s > 0.5 && i && i.live;
        sb.style.display = show ? 'block' : 'none';
        if (show) drawSync(g);
      }
    } else if (t === 'feeder') {
      const f = s, i = plant.islOf[f.bus];
      const live = f.closed && i.live;
      h += '<div style="margin-bottom:6px">' + (f.trip ? badge('bad', 'Déclenché ' + f.trip) : f.reason === 'délestage' ? badge('bad', 'Délesté') : live ? badge('on', 'En service') : f.closed ? badge('off', 'Hors tension') : badge('off', 'Ouvert')) + (f.fault ? ' ' + badge('bad', 'Court-circuit') : '') + '</div><div class="meas">';
      h += row('Puissance', fk(f.P)) + row('Réactif', Math.round(f.Q) + ' kvar') + row('Courant', Math.round(f.I) + ' A', f.prot && f.I > f.prot.Is ? '#ff5d5d' : null);
      if (f.cold > 1.02) h += row('Appel à froid', '×' + nf(f.cold, 2), '#ffb020');
      h += '</div>';
    } else if (t === 'pv') {
      const pv = s;
      h += '<div style="margin-bottom:6px">' + (pv.st === 'marche' ? badge('on', 'Onduleurs couplés') : badge('off', 'Onduleurs découplés' + (pv.recT > 0 ? ' — reconnexion ' + Math.max(0, Math.round(60 - pv.recT)) + ' s' : ''))) + '</div><div class="meas">';
      h += row('Puissance injectée', pv.telemesure ? fk(pv.P) : '? (non mesurée)', pv.telemesure ? '#ffd60a' : '#ffb020');
      h += row('Puissance disponible', fk(pv.avail)) + row('Ensoleillement', Math.round(pv.avail / pv.Pc / 0.9 * 100) + ' %') + row('Limitation', Math.round(pv.limit) + ' %');
      h += '</div>';
      const lt = $('pvLt'); if (lt) lt.textContent = Math.round(pv.limit) + ' % — ' + fk(pv.Pc * pv.limit / 100);
      const sl = $('pvL'); if (sl && document.activeElement !== sl) sl.value = Math.round(pv.limit);
    } else if (t === 'branch') {
      const br = s;
      h += '<div style="margin-bottom:6px">' + (br.trip ? badge('bad', 'Déclenché ' + br.trip) : br.closed ? badge('on', 'Fermé') : badge('off', 'Ouvert')) + '</div><div class="meas">';
      h += row('Transit actif', fk(br.P)) + row('Transit réactif', Math.round(br.Q) + ' kvar') + row('Courant', Math.round(br.I) + ' A');
      if (br.type === 'tr') h += row('Charge', Math.round(br.load * 100) + ' %', br.load > 1 ? '#ff5d5d' : null);
      h += '</div>';
    } else if (t === 'bus') {
      h += '<div class="meas">' + row('État', s.live ? 'Sous tension' : 'Hors tension') + row('Tension', s.live ? nf(s.V * s.kV, 2) + ' kV' : '—') + row('Fréquence', s.live ? nf(s.f, 2) + ' Hz' : '—') + '</div>';
    }
    box.innerHTML = h;
  }

  function drawSync(g) {
    const cv = $('sync'); if (!cv) return; const c = cv.getContext('2d');
    const s = plant.synchro(g); const W = cv.width, H = cv.height, cx = 95, cy = 95, r = 80;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#0d1620'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    c.strokeStyle = '#2f465e'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(61,220,132,.35)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, -Math.PI / 2 - 12 * Math.PI / 180, -Math.PI / 2 + 12 * Math.PI / 180); c.closePath(); c.fill();
    c.fillStyle = '#7d91a6'; c.font = '11px Segoe UI'; c.textAlign = 'center'; c.fillText('LENT', cx - 52, cy + 4); c.fillText('RAPIDE', cx + 50, cy + 4);
    const a = (s.dth || 0) * Math.PI / 180 - Math.PI / 2;
    const ok = Math.abs(s.df) < 0.25 && Math.abs(s.dth) < 12 && Math.abs(s.dV) < 0.06;
    c.strokeStyle = ok ? '#3ddc84' : '#f5a524'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10)); c.stroke();
    c.fillStyle = '#dbe6f2'; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
    c.textAlign = 'left'; c.font = '12px Segoe UI'; c.fillStyle = '#c9d6e3';
    const L = [['Δf', nf(s.df, 2) + ' Hz', Math.abs(s.df) < 0.25], ['Δφ', Math.round(s.dth) + '°', Math.abs(s.dth) < 12], ['ΔU', Math.round(s.dV * 100) + ' %', Math.abs(s.dV) < 0.06], ['f barre', nf(s.fb, 2) + ' Hz', true], ['f groupe', nf(g.s * 50, 2) + ' Hz', true]];
    L.forEach(([k, v, good], n) => { c.fillStyle = '#7d91a6'; c.fillText(k, 192, 40 + n * 24); c.fillStyle = good ? '#3ddc84' : '#ffb020'; c.fillText(v, 240, 40 + n * 24); });
    c.fillStyle = ok ? '#3ddc84' : '#7d91a6'; c.font = 'bold 12px Segoe UI'; c.fillText(ok ? 'CONDITIONS RÉUNIES' : 'Synchro-check : attente', 175, 172);
  }

  /* ---------------------------- Tendances --------------------------- */
  function drawTrend() {
    const cv = $('trend'), c = cv.getContext('2d'), W = cv.width, H = cv.height; if (W < 10) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a1119'; c.fillRect(0, 0, W, H);
    const pad = { l: 56 * DPR, r: 50 * DPR, t: 22 * DPR, b: 20 * DPR };
    const win = P.trendWin, src = win > 7200 ? plant.trend.coarse : plant.trend.fine;
    const now = plant.tod, t0 = now - win;
    const pts = src.filter((p) => p.t >= t0);
    const pmax = Math.max(1000, ...pts.map((p) => Math.max(p.Pc, p.Pg, p.Ppv))) * 1.1;
    const X = (t) => pad.l + (t - t0) / win * (W - pad.l - pad.r);
    const Yp = (v) => H - pad.b - v / pmax * (H - pad.t - pad.b);
    const Yf = (f) => H - pad.b - (Math.max(47, Math.min(52, f)) - 47) / 5 * (H - pad.t - pad.b);
    c.strokeStyle = '#17222e'; c.lineWidth = 1;
    for (let k = 0; k <= 5; k++) { const y = pad.t + k * (H - pad.t - pad.b) / 5; c.beginPath(); c.moveTo(pad.l, y); c.lineTo(W - pad.r, y); c.stroke(); }
    c.font = (10 * DPR) + 'px Segoe UI'; c.fillStyle = '#7d91a6'; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let k = 0; k <= 5; k++) { const v = pmax * (1 - k / 5); c.fillText(fk(v), pad.l - 6 * DPR, pad.t + k * (H - pad.t - pad.b) / 5); }
    c.textAlign = 'left';
    for (let k = 0; k <= 5; k++) { c.fillText(nf(52 - k, 0) + ' Hz', W - pad.r + 6 * DPR, pad.t + k * (H - pad.t - pad.b) / 5); }
    c.strokeStyle = 'rgba(61,220,132,.25)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(pad.l, Yf(50)); c.lineTo(W - pad.r, Yf(50)); c.stroke(); c.setLineDash([]);
    const series = [['Pc', '#dbe6f2', Yp, 'Consommation'], ['Pg', '#3ddc84', Yp, 'Groupes'], ['f', '#ff6b5b', Yf, 'Fréquence']];
    if (plant.c.pv) series.splice(2, 0, ['Ppv', '#ffd60a', Yp, plant.c.pv.telemesure ? 'PV' : 'PV (non mesuré)']);
    series.forEach(([k, col, Y]) => {
      if (k === 'Ppv' && !plant.c.pv.telemesure) return;
      c.strokeStyle = col; c.lineWidth = 1.6 * DPR; c.beginPath();
      pts.forEach((p, n) => { const x = X(p.t), y = k === 'f' && p.f === 0 ? Yf(47) : Y(p[k]); n ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    });
    let lx = pad.l; c.textBaseline = 'middle';
    series.forEach(([, col, , lab]) => { c.fillStyle = col; c.fillRect(lx, 9 * DPR, 14 * DPR, 3 * DPR); c.fillStyle = '#c9d6e3'; c.fillText(lab, lx + 18 * DPR, 11 * DPR); lx += c.measureText(lab).width + 36 * DPR; });
    c.fillStyle = '#7d91a6'; c.textAlign = 'right'; c.fillText(plant.clock(t0) + ' → ' + plant.clock(now), W - pad.r, 11 * DPR);
  }

  /* --------------------------- Journal / bilan ---------------------- */
  let logLen = -1;
  function renderLog(force) {
    const box = $('plog');
    if (P.tab === 'bilan') { box.innerHTML = bilanHtml(); return; }
    if (!force && plant.log.length === logLen && plant.log[0] === box._top) return;
    logLen = plant.log.length; box._top = plant.log[0];
    box.innerHTML = '<table class="lt">' + plant.log.slice(0, 200).map((l) => '<tr class="' + l.type + '"><td>' + l.h + '</td><td>' + esc(l.msg) + '</td></tr>').join('') + '</table>';
  }
  function bilanHtml() {
    const B = plant.bilan;
    const r = (a, b) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>';
    return '<table class="bt">' +
      r('Fréquence minimale / maximale', B.fmin < 99 ? nf(B.fmin, 2) + ' / ' + nf(B.fmax, 2) + ' Hz' : '—') +
      r('Délestages', B.delest) + r('Déclenchements de groupes', B.decl) + r('Black-outs', B.blackouts + (B.boT ? ' (' + Math.round(B.boT) + ' s hors tension)' : '')) +
      r('Couplages réalisés / faux couplages', B.couplages + ' / ' + B.faux) +
      r('Énergie consommée', nf(B.Eload, 0) + ' kWh') + r('Énergie produite par les groupes', nf(B.Eg, 0) + ' kWh') +
      (plant.c.pv ? r('Énergie produite par le PV', nf(B.Epv, 0) + ' kWh') + r('Énergie PV écrêtée (bridage)', nf(B.Ecurt, 0) + ' kWh') + r('Taux de couverture PV', B.Eload > 0 ? Math.round(B.Epv / B.Eload * 100) + ' %' : '—') : '') +
      r('Gasoil estimé (0,27 L/kWh)', nf(B.Eg * 0.27, 0) + ' L') + '</table>';
  }

  /* ------------------------------ Carte ----------------------------- */
  function showCard() {
    const c = $('pcons');
    if (!P.scen) { c.innerHTML = ''; c.style.display = 'none'; return; }
    c.innerHTML = '<details open><summary>Consignes — ' + esc(P.scen.titre) + '</summary><ol>' + P.scen.consignes.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol></details>';
    c.style.display = 'block';
  }

  /* --------------------------- Barre d'outils ----------------------- */
  function toggleRun() { P.running = !P.running; const b = $('pRun'); b.textContent = P.running ? '⏸ Pause' : '▶ Démarrer'; b.classList.toggle('pause', !P.running); }
  function buildToolbar() {
    const sc = $('pScen');
    window.CT_PLANT_SCEN.forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = (s.centrale === 'tab1' ? 'Tab 1 — ' : 'Tab 2 — ') + s.titre; sc.appendChild(o); });
    sc.onchange = () => { const s = window.CT_PLANT_SCEN.find((x) => x.id === sc.value); sc.value = ''; if (s) load(s.centrale, s); };
    $('pCentrale').onchange = (e) => load(e.target.value, null);
    $('pRun').onclick = toggleRun;
    $('pReset').onclick = () => load(P.cur, P.scen);
    $('pSpeed').onchange = (e) => { P.speed = +e.target.value; };
    $('pSaison').onchange = (e) => { plant.saison = e.target.value; plant.addLog('action', 'Saison : ' + (plant.saison === 'hiver' ? 'hiver' : 'été')); };
    $('pMeteo').onchange = (e) => { plant.meteo = e.target.value; if (plant.c.pv) plant.c.pv.nextCloud = 30; };
    document.querySelectorAll('#pMode button').forEach((b) => { b.onclick = () => { plant.setMode(b.dataset.m); plant.c.gens.forEach((g) => { g.manual = false; }); setModeUI(); }; });
    document.querySelectorAll('#pTabs button').forEach((b) => { b.onclick = () => { P.tab = b.dataset.t; document.querySelectorAll('#pTabs button').forEach((x) => x.classList.toggle('on', x === b)); renderLog(true); }; });
    $('pWin').onchange = (e) => { P.trendWin = +e.target.value; };
  }

  /* ----------------------------- Boucle ----------------------------- */
  let last = performance.now(), lastUi = 0;
  function frame(now) {
    const active = document.body.classList.contains('plant');
    const real = Math.min(0.1, (now - last) / 1000); last = now;
    if (active) {
      if (P.running) {
        P.acc = Math.min((P.acc || 0) + real * P.speed, 60);
        const t0 = performance.now(); let k = 0;
        while (P.acc >= plant.dt) { plant.step(); P.acc -= plant.dt; if ((++k & 63) === 0 && performance.now() - t0 > 14) { P.acc = 0; break; } }
      }
      P.blink += real * 2;
      drawSyn();
      if (now - lastUi > 200) { lastUi = now; kpis(); side(false); drawTrend(); renderLog(false); }
    }
    requestAnimationFrame(frame);
  }

  /* --------------------------- Onglets -------------------------------*/
  function setView(v) {
    document.body.classList.toggle('plant', v === 'plant');
    $('tabPlant').classList.toggle('on', v === 'plant'); $('tabSch').classList.toggle('on', v !== 'plant');
    setTimeout(() => { resize(); window.dispatchEvent(new Event('resize')); }, 0);
    try { localStorage.setItem('ctab.view', v); } catch (e) { /* */ }
  }
  $('tabPlant').onclick = () => setView('plant');
  $('tabSch').onclick = () => setView('sch');
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (e) => {
    if (!document.body.classList.contains('plant')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === ' ') { e.preventDefault(); toggleRun(); }
    if (e.key === 'Escape') { P.sel = null; side(true); }
  });

  buildToolbar();
  let v0 = 'plant'; try { v0 = localStorage.getItem('ctab.view') || 'plant'; } catch (e) { /* */ }
  setView(v0);
  load('tab1', null);
  requestAnimationFrame(frame);
  window.__PLANT = { plant, P, load, setView, resize, zoom: (k) => { P.uz = Math.max(1, Math.min(5, (P.uz || 1) * k)); if (P.uz <= 1.001) { P.upx = 0; P.upy = 0; } }, fit: () => { P.uz = 1; P.upx = 0; P.upy = 0; }, deselect: () => { P.sel = null; side(true); } };
})();
