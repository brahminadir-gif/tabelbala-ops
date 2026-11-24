/* =====================================================================
   CENTRALE TABELBALA — Interface (éditeur, mesures, oscilloscope)
   Code original — usage libre et gratuit.
   ===================================================================== */
(function () {
  'use strict';
  const { DEFS, CATS, LED_COLOR, terminals, key, Simulator, fmt, parseSI, prop } = window.CT;
  const GRID = 16;
  const $ = (id) => document.getElementById(id);

  /* ------------------------------ État ------------------------------ */
  const S = {
    els: [], sel: null, tool: 'select', nextId: 1,
    view: { ox: 120, oy: 120, z: 1.25 },
    running: true, speed: 1, titre: 'Schéma sans titre',
    vscale: 1, nodeMean: new Float64Array(1), nodeSq: new Float64Array(1),
    undo: [], redo: [], realRatio: 1
  };
  const sim = new Simulator({ dt: 50e-6 });

  const THEME_DARK = { bg: '#0b121b', grid: '#1b2938', stroke: '#d6e1ec', lead: '#7f93a8', text: '#c9d6e3', mute: '#7d91a6', sel: 'rgba(245,165,36,.28)', handle: '#f5a524', on: '#3ddc84', bad: '#ff5d5d', boxBg: '#0f2a1c', boxFg: '#9dffc8', dangle: '#ff5d5d', live: true };
  const THEME_PRINT = { bg: '#ffffff', grid: null, stroke: '#111', lead: '#111', text: '#111', mute: '#444', sel: null, handle: null, on: '#111', bad: '#c00', boxBg: '#fff', boxFg: '#000', dangle: null, live: false };

  /* --------------------------- Utilitaires -------------------------- */
  function newEl(type, x1, y1, x2, y2, name, props) {
    const d = DEFS[type];
    const el = { id: S.nextId++, type, x1, y1, x2, y2, name: name || '', props: {}, fault: null };
    d.props.forEach((p) => { el.props[p.k] = p.def; });
    Object.assign(el.props, props || {});
    if (!el.name && type !== 'wire' && type !== 'ground') el.name = defaultName(type);
    return el;
  }
  function defaultName(type) {
    const d = DEFS[type];
    if (d.linked) { const c = [...S.els].reverse().find((e) => e.type === 'coil'); return c ? c.name : 'KM1'; }
    const pre = type === 'coil' && false ? 'KM' : d.prefix;
    let n = 1; const re = new RegExp('^' + pre + '(\\d+)$', 'i');
    S.els.forEach((e) => { const m = (e.name || '').match(re); if (m) n = Math.max(n, +m[1] + 1); });
    return pre + n;
  }
  function serialize() {
    return {
      app: 'CENTRALE TABELBALA', version: 1, titre: S.titre,
      elements: S.els.map((e) => ({ type: e.type, x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, name: e.name, props: e.props, fault: e.fault || null })),
      scope: scope.traces.map((t) => [t.el.name, t.q]), fenetre: scope.win, card: S.card || null
    };
  }
  function deserialize(o, keepSim) {
    if (!o || !Array.isArray(o.elements)) throw new Error('Fichier non reconnu');
    S.nextId = 1; S.els = [];
    o.elements.forEach((e) => { if (!DEFS[e.type]) return; const el = newEl(e.type, e.x1, e.y1, e.x2, e.y2, e.name || '', e.props || {}); el.fault = e.fault || null; S.els.push(el); });
    S.titre = o.titre || 'Schéma sans titre';
    S.sel = null;
    rebuild(true);
    scope.traces = [];
    if (o.fenetre) setWindow(o.fenetre);
    (o.scope || []).forEach(([nm, q]) => { const el = S.els.find((e) => e.name === nm && e.type !== 'contactNO' && e.type !== 'contactNF'); if (el) addTrace(el, q); });
    S.card = o.card || null; showCard();
    renderTraces(); updatePanel(true); fit();
  }
  function snapshot() { return JSON.stringify(serialize()); }
  function commit() {
    S.undo.push(S.lastSnap || snapshot());
    if (S.undo.length > 60) S.undo.shift();
    S.redo = []; S.lastSnap = snapshot(); autosave();
  }
  function restore(json) { const o = JSON.parse(json); const run = S.running; deserializeKeepView(o); S.running = run; S.lastSnap = json; autosave(); }
  function deserializeKeepView(o) { const v = { ...S.view }; deserialize(o); S.view = v; }
  function undo() { if (!S.undo.length) return; S.redo.push(snapshot()); restore(S.undo.pop()); }
  function redo() { if (!S.redo.length) return; S.undo.push(snapshot()); restore(S.redo.pop()); }
  function autosave() { try { localStorage.setItem('ctab.autosave', snapshot()); } catch (e) { /* stockage indisponible */ } }

  function rebuild(reset) {
    sim.load ? null : null;
    sim.elements = S.els;
    sim.rebuild();
    if (reset) sim.reset();
    else sim.V = new Float64Array(sim.N);
    S.nodeMean = new Float64Array(sim.N); S.nodeSq = new Float64Array(sim.N);
    S.pointCount = new Map();
    S.els.forEach((e) => terminals(e).forEach((p) => { const k = key(p); S.pointCount.set(k, (S.pointCount.get(k) || 0) + 1); }));
    $('stCount').textContent = S.els.length + ' élément(s)';
  }

  function toast(msg, info) {
    const d = document.createElement('div'); d.className = 'toast' + (info ? ' info' : ''); d.textContent = msg;
    $('toasts').appendChild(d); setTimeout(() => d.remove(), 5200);
  }

  /* ---------------------------- Canvas ------------------------------ */
  const cv = $('cv'), ctx = cv.getContext('2d');
  let DPR = 1;
  function resize() {
    DPR = window.devicePixelRatio || 1;
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, r.width * DPR); cv.height = Math.max(1, r.height * DPR);
    const sr = scv.getBoundingClientRect();
    scv.width = Math.max(1, sr.width * DPR); scv.height = Math.max(1, sr.height * DPR);
  }
  const toWorld = (sx, sy) => ({ x: (sx - S.view.ox) / (S.view.z * GRID), y: (sy - S.view.oy) / (S.view.z * GRID) });
  const snap = (w) => ({ x: Math.round(w.x), y: Math.round(w.y) });

  /* Couleur d'un nœud selon son état électrique */
  function mix(c1, c2, t) {
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t, g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t, bl = (a & 255) * (1 - t) + (b & 255) * t;
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (bl | 0) + ')';
  }
  function nodeColor(n, th) {
    if (!th.live || n === undefined) return th.lead;
    const m = S.nodeMean[n] || 0, rms = Math.sqrt(Math.max(0, S.nodeSq[n] || 0));
    const sc = Math.max(S.vscale, 1e-6);
    if (rms < sc * 0.02 || rms < 1e-3) return th.lead;
    const tt = Math.min(1, 0.35 + 0.65 * rms / sc);
    if (Math.abs(m) > 0.7 * rms) return mix(th.lead, m > 0 ? '#ff6b5b' : '#4da3ff', tt);
    return mix(th.lead, '#ffa62b', tt);
  }

  /* ------------------------- Symboles (CEI) ------------------------- */
  const HALF = { resistor: 16, lamp: 13, capacitor: 5, inductor: 16, motor: 15, battery: 6, acsource: 14, generator: 16, switch: 14, pushNO: 14, pushNF: 14, coil: 12, contactNO: 14, contactNF: 14, breaker: 14, fuse: 14, fault: 12, diode: 9, led: 9, voltmeter: 14, ammeter: 14 };

  function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); if (fill) { c.fillStyle = fill; c.fill(); } c.stroke(); }

  function drawBody(c, el, th, closedFn) {
    const st = el.st || {};
    const live = th.live;
    c.strokeStyle = th.stroke; c.fillStyle = th.stroke; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
    switch (el.type) {
      case 'resistor': c.strokeRect(-16, -6, 32, 12); break;
      case 'lamp': {
        const b = live ? Math.max(0, Math.min(1, st.bright || 0)) : 0;
        if (b > 0.02) { c.save(); c.shadowColor = '#ffd60a'; c.shadowBlur = 20 * b; circle(c, 0, 0, 13, 'rgba(255,214,10,' + (0.2 + 0.7 * b) + ')'); c.restore(); }
        circle(c, 0, 0, 13); const k = 9.2; line(c, -k, -k, k, k); line(c, -k, k, k, -k); break;
      }
      case 'capacitor': c.lineWidth = 2.6; line(c, -5, -12, -5, 12); line(c, 5, -12, 5, 12); break;
      case 'inductor': c.beginPath(); for (let k = 0; k < 4; k++) c.arc(-12 + 8 * k, 0, 4, Math.PI, 0); c.stroke(); break;
      case 'motor': {
        const sp = live ? Math.min(1, st.speed || 0) : 0;
        circle(c, 0, 0, 15, sp > 0.05 ? 'rgba(61,220,132,' + (0.15 + 0.25 * sp) + ')' : null);
        c.save(); c.rotate(-c.getTransform ? 0 : 0); c.restore();
        c.fillStyle = th.stroke; c.font = 'bold 13px Segoe UI, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.save(); c.rotate(-S._ang); c.fillText('M', 0, -1); c.restore();
        if (live) { const a = st.angle || 0; c.fillStyle = th.on; c.beginPath(); c.arc(Math.cos(a) * 11, Math.sin(a) * 11, 2.2, 0, 7); c.fill(); }
        break;
      }
      case 'battery': line(c, 6, -13, 6, 13); c.lineWidth = 4.5; line(c, -6, -7, -6, 7); c.lineWidth = 1.6; line(c, 12, -16, 18, -16); line(c, 15, -19, 15, -13); break;
      case 'acsource': {
        circle(c, 0, 0, 14); c.beginPath();
        for (let k = 0; k <= 20; k++) { const x = -8 + k * 0.8; const y = -5 * Math.sin((k / 20) * 2 * Math.PI); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); break;
      }
      case 'generator': {
        const on = !!prop(el, 'marche');
        circle(c, 0, 0, 16, live && on ? 'rgba(61,220,132,.22)' : null);
        c.font = 'bold 13px Segoe UI, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = th.stroke;
        c.save(); c.rotate(-S._ang); c.fillText('G', 0, -3);
        c.beginPath(); for (let k = 0; k <= 12; k++) { const x = -6 + k; const y = 7 - 2.5 * Math.sin((k / 12) * 2 * Math.PI); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
        break;
      }
      case 'switch': case 'contactNO': case 'pushNO': case 'breaker': {
        const closed = closedFn(el);
        const col = live && closed ? th.on : th.stroke;
        const tripped = el.type === 'breaker' && st.tripped && !st.closed;
        c.strokeStyle = tripped && live ? th.bad : col;
        if (closed) line(c, -14, 0, 14, 0); else line(c, -14, 0, 11, -11);
        c.strokeStyle = th.stroke; circle(c, -14, 0, 1.8, th.stroke);
        if (el.type === 'breaker') { c.lineWidth = 1.8; line(c, 10, -4, 18, 4); line(c, 10, 4, 18, -4); }
        if (el.type === 'pushNO') { c.lineWidth = 1.4; c.setLineDash([3, 3]); line(c, 0, closed ? 0 : -5, 0, -16); c.setLineDash([]); line(c, -6, -16, 6, -16); line(c, -6, -16, -6, -19); line(c, 6, -16, 6, -19); }
        if (el.type === 'contactNO' || el.type === 'contactNF') { /* nom affiché à côté */ }
        break;
      }
      case 'contactNF': case 'pushNF': {
        const closed = closedFn(el);
        c.strokeStyle = live && closed ? th.on : th.stroke;
        line(c, 14, 0, 14, 6);
        if (closed) line(c, -14, 0, 16, 7); else line(c, -14, 0, 11, -11);
        c.strokeStyle = th.stroke; circle(c, -14, 0, 1.8, th.stroke);
        if (el.type === 'pushNF') { c.lineWidth = 1.4; c.setLineDash([3, 3]); line(c, 0, closed ? 3 : -5, 0, -16); c.setLineDash([]); line(c, -6, -16, 6, -16); line(c, -6, -16, -6, -19); line(c, 6, -16, 6, -19); }
        break;
      }
      case 'coil': {
        const en = live && st.energized;
        c.fillStyle = en ? 'rgba(245,165,36,.55)' : 'rgba(0,0,0,0)';
        c.fillRect(-12, -9, 24, 18); c.strokeRect(-12, -9, 24, 18);
        if (prop(el, 'tempo') > 0) { c.fillStyle = th.stroke; c.fillRect(-12, -9, 6, 18); }
        break;
      }
      case 'fuse': {
        const blown = live && st.blown;
        c.strokeStyle = blown ? th.bad : th.stroke;
        c.strokeRect(-14, -5, 28, 10);
        if (blown) { line(c, -14, 0, -4, 0); line(c, 4, 0, 14, 0); line(c, -3, -4, 3, 4); } else line(c, -14, 0, 14, 0);
        break;
      }
      case 'fault': {
        const a = live && st.active;
        c.strokeStyle = a ? th.bad : th.mute; if (!a) c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(-12, 0); c.lineTo(-3, -7); c.lineTo(3, 7); c.lineTo(12, 0); c.stroke(); c.setLineDash([]);
        c.beginPath(); c.moveTo(12, 0); c.lineTo(6, -1); c.lineTo(9, 5); c.closePath(); c.fillStyle = a ? th.bad : th.mute; c.fill();
        break;
      }
      case 'diode': case 'led': {
        let fill = null;
        if (el.type === 'led') {
          const col = LED_COLOR[prop(el, 'couleur')] || '#ff3b30';
          const b = live ? Math.max(0, Math.min(1, st.bright || 0)) : 0;
          fill = b > 0.03 ? col : null;
          if (b > 0.03) { c.save(); c.shadowColor = col; c.shadowBlur = 18 * b; circle(c, 0, 0, 10, col + '55'); c.restore(); }
          c.lineWidth = 1.4; c.strokeStyle = th.stroke;
          [[2, -10], [8, -10]].forEach(([x, y]) => { line(c, x - 2, y + 2, x + 4, y - 5); line(c, x + 4, y - 5, x + 1, y - 4.5); line(c, x + 4, y - 5, x + 3.6, y - 2); });
          c.lineWidth = 2;
        }
        c.beginPath(); c.moveTo(-8, -8); c.lineTo(-8, 8); c.lineTo(7, 0); c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        c.stroke(); line(c, 8, -8, 8, 8);
        break;
      }
      case 'voltmeter': case 'ammeter':
        circle(c, 0, 0, 14, live ? '#0d2016' : null);
        c.fillStyle = th.stroke; c.font = 'bold 13px Segoe UI, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.save(); c.rotate(-S._ang); c.fillText(el.type === 'voltmeter' ? 'V' : 'A', 0, 0); c.restore();
        break;
    }
  }

  function drawElement(c, el, th, opts) {
    const x1 = el.x1 * GRID, y1 = el.y1 * GRID, x2 = el.x2 * GRID, y2 = el.y2 * GRID;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const n = el.nodes || [];
    const closedFn = (e) => sim.isClosed ? safeClosed(e) : true;
    if (opts.selected && th.sel) { c.save(); c.strokeStyle = th.sel; c.lineWidth = 16; c.lineCap = 'round'; line(c, x1, y1, x2, y2); c.restore(); }
    if (el.type === 'wire') {
      c.strokeStyle = nodeColor(n[0], th); c.lineWidth = 2.4; c.lineCap = 'round'; line(c, x1, y1, x2, y2); return;
    }
    if (el.type === 'ground') {
      c.save(); c.translate(x1, y1); c.rotate(ang); S._ang = ang;
      const Lg = Math.max(L, 12);
      c.strokeStyle = nodeColor(n[0], th); c.lineWidth = 2.4; line(c, 0, 0, Lg - 8, 0);
      c.strokeStyle = th.stroke; c.lineWidth = 2; line(c, Lg - 8, -10, Lg - 8, 10); line(c, Lg - 4, -6.5, Lg - 4, 6.5); line(c, Lg, -3, Lg, 3);
      c.restore(); return;
    }
    if (el.type === 'npn') { drawNPN(c, el, th, x1, y1, L, ang); return; }
    const h = Math.min(HALF[el.type] || 14, L / 2);
    c.save(); c.translate(x1, y1); c.rotate(ang); S._ang = ang;
    c.lineWidth = 2.4; c.lineCap = 'round';
    c.strokeStyle = nodeColor(n[0], th); line(c, 0, 0, L / 2 - h, 0);
    c.strokeStyle = nodeColor(n[1], th); line(c, L / 2 + h, 0, L, 0);
    c.translate(L / 2, 0);
    drawBody(c, el, th, closedFn);
    if (el.fault && th.live) {
      c.strokeStyle = th.bad; c.lineWidth = 2;
      if (el.fault === 'cc') { c.setLineDash([4, 3]); c.beginPath(); c.moveTo(-h - 4, 0); c.lineTo(-h - 4, 18); c.lineTo(h + 4, 18); c.lineTo(h + 4, 0); c.stroke(); c.setLineDash([]); }
      else { line(c, -6, -12, 6, 12); line(c, -6, 12, 6, -12); }
    }
    c.restore();
  }
  function safeClosed(e) { try { return sim.isClosed(e); } catch (er) { return false; } }

  function drawNPN(c, el, th, x1, y1, L, ang) {
    const n = el.nodes || [];
    c.save(); c.translate(x1, y1); c.rotate(ang); S._ang = ang;
    const m = L / 2; c.lineWidth = 2.4; c.lineCap = 'round';
    c.strokeStyle = nodeColor(n[0], th); c.beginPath(); c.moveTo(0, 0); c.lineTo(m - 14, 0); c.lineTo(m - 5, 10); c.stroke();
    c.strokeStyle = nodeColor(n[2], th); c.beginPath(); c.moveTo(L, 0); c.lineTo(m + 14, 0); c.lineTo(m + 5, 10); c.stroke();
    c.strokeStyle = nodeColor(n[1], th); line(c, m, 32, m, 10);
    c.strokeStyle = th.stroke; c.lineWidth = 3; line(c, m - 9, 10, m + 9, 10);
    c.lineWidth = 1.8; circle(c, m, 5, 17);
    // flèche émetteur (sortante)
    const ax = m + 14, ay = 0, bx = m + 5, by = 10, a = Math.atan2(ay - by, ax - bx);
    c.fillStyle = th.stroke; c.beginPath(); c.moveTo(ax - 2 * Math.cos(a), ay - 2 * Math.sin(a));
    c.lineTo(ax - 9 * Math.cos(a) + 4 * Math.sin(a), ay - 9 * Math.sin(a) - 4 * Math.cos(a));
    c.lineTo(ax - 9 * Math.cos(a) - 4 * Math.sin(a), ay - 9 * Math.sin(a) + 4 * Math.cos(a)); c.closePath(); c.fill();
    c.restore();
  }

  function valueText(el) {
    const p = (k) => prop(el, k);
    switch (el.type) {
      case 'battery': return fmt(p('U'), 'V');
      case 'acsource': return fmt(p('U'), 'V') + ' ~ ' + fmt(p('f'), 'Hz');
      case 'generator': return fmt(p('U'), 'V') + ' ~ ' + (p('marche') ? 'marche' : 'arrêt');
      case 'resistor': return fmt(p('R'), 'Ω');
      case 'capacitor': return fmt(p('C'), 'F');
      case 'inductor': return fmt(p('L'), 'H');
      case 'lamp': return fmt(p('P'), 'W') + ' / ' + fmt(p('Un'), 'V');
      case 'motor': return fmt(p('P'), 'W') + ' cos φ ' + p('cosphi');
      case 'coil': return fmt(p('Un'), 'V') + (p('tempo') > 0 ? ' — T ' + fmt(p('tempo'), 's') : '');
      case 'breaker': return 'In ' + fmt(p('In'), 'A') + (el.st && el.st.tripped && !el.st.closed ? ' — DÉCLENCHÉ' : '');
      case 'fuse': return fmt(p('In'), 'A') + (el.st && el.st.blown ? ' — FONDU' : '');
      case 'led': return p('couleur');
      case 'npn': return 'β ' + p('beta');
      case 'fault': return el.st && el.st.active ? 'DÉFAUT' : 'défaut inactif';
    }
    return '';
  }
  function reading(el) {
    const m = sim.measure(el); const unit = el.type === 'voltmeter' ? 'V' : 'A';
    const mean = el.type === 'voltmeter' ? m.vMean : m.iMean, rms = el.type === 'voltmeter' ? m.vRms : m.iRms;
    const mode = prop(el, 'mode');
    const dc = mode === 'continu' || (mode === 'auto' && Math.abs(mean) >= 0.9 * rms);
    return dc ? fmt(mean, unit) : fmt(rms, unit) + ' ~';
  }

  function drawLabels(c, el, th) {
    if (el.type === 'wire' || el.type === 'ground') return;
    const x1 = el.x1 * GRID, y1 = el.y1 * GRID, x2 = el.x2 * GRID, y2 = el.y2 * GRID;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    let nx = dy / L, ny = -dx / L; // normale
    const vertical = Math.abs(dy) > Math.abs(dx);
    if (vertical && nx < 0) { nx = -nx; ny = -ny; }
    if (!vertical && ny > 0) { nx = -nx; ny = -ny; }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const off = el.type === 'npn' ? 24 : (['generator', 'motor', 'acsource', 'voltmeter', 'ammeter', 'battery'].includes(el.type) ? 24 : 18);
    let tx = mx + nx * off, ty = my + ny * off;
    if (el.type === 'npn') { const ts = terminals(el); const bx = ts[1][0] * GRID, by = ts[1][1] * GRID; tx = mx - (bx - mx) * 0.9; ty = my - (by - my) * 0.9; }
    c.font = 'bold 11px Segoe UI, Arial';
    c.textAlign = vertical ? 'left' : 'center'; c.textBaseline = vertical ? 'middle' : 'bottom';
    if (el.type === 'npn') { c.textAlign = 'left'; c.textBaseline = 'middle'; }
    c.fillStyle = th.text;
    const isInst = el.type === 'voltmeter' || el.type === 'ammeter';
    const vt = valueText(el);
    if (vertical || el.type === 'npn') {
      c.fillText(el.name, tx, ty - (vt || isInst ? 7 : 0));
      c.font = '11px Segoe UI, Arial'; c.fillStyle = th.mute;
      if (vt) c.fillText(vt, tx, ty + 7);
    } else {
      c.fillText(el.name + (vt ? '' : ''), tx, ty - (vt ? 12 : 0));
      if (vt) { c.font = '11px Segoe UI, Arial'; c.fillStyle = th.mute; c.fillText(vt, tx, ty); }
    }
    if (isInst && th.live) {
      const txt = th.live ? reading(el) : el.name;
      c.font = 'bold 12px Consolas, monospace';
      const w = c.measureText(txt).width + 10;
      let bx = vertical ? tx : tx - w / 2, by = vertical ? ty + 3 : ty - 3 - (vt ? 0 : 0);
      if (!vertical) by = my - ny * -26 - 9;
      if (!vertical) { bx = mx - w / 2; by = my + 20; }
      c.fillStyle = th.boxBg; c.strokeStyle = th.live ? '#2f6b47' : '#000'; c.lineWidth = 1;
      c.fillRect(bx, by, w, 18); c.strokeRect(bx, by, w, 18);
      c.fillStyle = th.boxFg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, bx + 5, by + 9.5);
    }
  }

  function render(c, W, H, view, th, forExport) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = th.bg; c.fillRect(0, 0, W, H);
    const z = view.z, step = GRID * z;
    if (th.grid && step > 6) {
      c.fillStyle = th.grid;
      const x0 = ((view.ox % step) + step) % step, y0 = ((view.oy % step) + step) % step;
      const r = Math.max(1, z * 1.1) * (forExport ? 1 : DPR) / (forExport ? 1 : DPR);
      for (let x = x0; x < W; x += step) for (let y = y0; y < H; y += step) c.fillRect(x - r / 2, y - r / 2, r, r);
    }
    c.setTransform(z, 0, 0, z, view.ox, view.oy);
    for (const el of S.els) if (el.type === 'wire') drawElement(c, el, th, { selected: S.sel === el && !forExport });
    for (const el of S.els) if (el.type !== 'wire') drawElement(c, el, th, { selected: S.sel === el && !forExport });
    // points de connexion
    if (S.pointCount) for (const [k, cnt] of S.pointCount) {
      const [x, y] = k.split(',').map(Number);
      if (cnt >= 3) { c.fillStyle = th.stroke; c.beginPath(); c.arc(x * GRID, y * GRID, 3.2, 0, 7); c.fill(); }
      else if (cnt === 1 && th.dangle) { c.strokeStyle = th.dangle; c.lineWidth = 1.6; c.beginPath(); c.arc(x * GRID, y * GRID, 3.4, 0, 7); c.stroke(); }
    }
    for (const el of S.els) drawLabels(c, el, th);
    if (S.sel && th.handle && !forExport) {
      c.fillStyle = th.handle;
      const pts = S.sel.type === 'ground' ? [[S.sel.x1, S.sel.y1], [S.sel.x2, S.sel.y2]] : [[S.sel.x1, S.sel.y1], [S.sel.x2, S.sel.y2]];
      pts.forEach(([x, y]) => { c.beginPath(); c.arc(x * GRID, y * GRID, 4.5, 0, 7); c.fill(); });
    }
    if (S.ghost && !forExport) { c.globalAlpha = 0.6; drawElement(c, S.ghost, th, {}); c.globalAlpha = 1; }
  }

  /* ---------------------------- Palette ----------------------------- */
  function buildPalette() {
    const pal = $('palette'); pal.innerHTML = '';
    const sel = document.createElement('div'); sel.className = 'pitem on'; sel.dataset.tool = 'select';
    sel.innerHTML = '<canvas width="56" height="28"></canvas><span><b>Sélection</b> (Échap)</span>'; pal.appendChild(sel);
    const sc = sel.querySelector('canvas').getContext('2d'); sc.fillStyle = '#d6e1ec'; sc.beginPath(); sc.moveTo(22, 5); sc.lineTo(22, 23); sc.lineTo(27, 18); sc.lineTo(31, 25); sc.lineTo(33, 24); sc.lineTo(29, 17); sc.lineTo(35, 17); sc.closePath(); sc.fill();
    CATS.forEach((cat) => {
      const h = document.createElement('h4'); h.textContent = cat; pal.appendChild(h);
      Object.entries(DEFS).filter(([, d]) => d.cat === cat).forEach(([type, d]) => {
        const it = document.createElement('div'); it.className = 'pitem'; it.dataset.tool = type; it.title = d.label + ' — cliquez puis glissez sur la grille';
        const cvs = document.createElement('canvas'); cvs.width = 56 * 2; cvs.height = 28 * 2; cvs.style.width = '56px'; cvs.style.height = '28px';
        const sp = document.createElement('span'); sp.textContent = d.label;
        it.appendChild(cvs); it.appendChild(sp); pal.appendChild(it);
        const c = cvs.getContext('2d'); c.scale(2, 2);
        const demo = newEl(type, 0, 0, type === 'npn' ? 0 : 4, type === 'npn' ? 4 : 0, ' ', {});
        S.nextId--; demo.st = {}; demo.nodes = [];
        const th = Object.assign({}, THEME_DARK, { live: false, lead: '#7f93a8' });
        if (type === 'npn') { c.translate(28, 2); c.scale(0.38, 0.38); c.translate(-30, 0); }
        else if (type === 'ground') { c.translate(16, 14); c.scale(0.55, 0.55); demo.x2 = 2; }
        else { c.translate(2, 14); c.scale(0.8, 0.8); }
        drawElement(c, demo, th, {});
      });
    });
    pal.addEventListener('click', (e) => { const it = e.target.closest('.pitem'); if (it) setTool(it.dataset.tool); });
  }
  function setTool(t) {
    S.tool = t;
    document.querySelectorAll('.pitem').forEach((p) => p.classList.toggle('on', p.dataset.tool === t));
    cv.style.cursor = t === 'select' ? 'default' : 'crosshair';
    $('hint').textContent = t === 'select' ? 'Clic : sélectionner / commander — glisser : déplacer — molette : zoom' : DEFS[t].label + ' : cliquez-glissez sur la grille pour poser — Échap pour terminer';
  }

  /* ----------------------------- Souris ----------------------------- */
  function distSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function hit(w) {
    let best = null, bd = 0.6;
    for (let i = S.els.length - 1; i >= 0; i--) {
      const e = S.els[i];
      let d = distSeg(w.x, w.y, e.x1, e.y1, e.x2, e.y2);
      if (e.type === 'npn') { const ts = terminals(e); d = Math.min(d, distSeg(w.x, w.y, (e.x1 + e.x2) / 2, (e.y1 + e.y2) / 2, ts[1][0], ts[1][1])); }
      const tol = (e.type === 'wire' ? 0.45 : 0.85) * (TOUCH ? 1.6 : 1);
      if (d < tol && (d < bd || (best && best.type === 'wire' && e.type !== 'wire'))) { if (!best || e.type !== 'wire' || best.type === 'wire') { best = e; bd = d; } }
    }
    return best;
  }
  let drag = null, TOUCH = false, pinch = null;
  const ptrs = new Map();
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    TOUCH = e.pointerType === 'touch';
    if (TOUCH) e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
    ptrs.set(e.pointerId, { x: sx, y: sy });
    if (ptrs.size === 2) {
      // deuxième doigt : zoom par pincement (annule l'action en cours)
      if (drag && drag.push) drag.push.st.pressed = false;
      if (drag && drag.mode === 'move' && drag.moved) { const o = drag.orig; drag.el.x1 = o[0]; drag.el.y1 = o[1]; drag.el.x2 = o[2]; drag.el.y2 = o[3]; rebuild(false); }
      drag = null; S.ghost = null;
      const [a, b] = [...ptrs.values()];
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: S.view.z, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w0: toWorld((a.x + b.x) / 2, (a.y + b.y) / 2) };
      return;
    }
    if (ptrs.size > 2) return;
    const w = toWorld(sx, sy), g = snap(w);
    if (e.button === 1 || e.button === 2) { drag = { mode: 'pan', sx, sy, ox: S.view.ox, oy: S.view.oy }; return; }
    if (S.tool !== 'select') {
      const el = newEl(S.tool, g.x, g.y, g.x, g.y); S.nextId--; el.st = {}; el.nodes = [];
      S.ghost = el; drag = { mode: 'create', g }; return;
    }
    // poignées
    if (S.sel) {
      for (const which of [1, 2]) {
        const px = S.sel['x' + which], py = S.sel['y' + which];
        if (Math.hypot(w.x - px, w.y - py) < (TOUCH ? 0.9 : 0.45) && S.sel.type !== 'npn') { drag = { mode: 'end', which, el: S.sel, moved: false }; return; }
      }
    }
    const h = hit(w);
    if (h) {
      S.sel = h; updatePanel();
      drag = { mode: 'move', el: h, g, orig: [h.x1, h.y1, h.x2, h.y2], moved: false };
      if (h.type === 'pushNO' || h.type === 'pushNF') { h.st.pressed = true; drag.push = h; }
    } else {
      S.sel = null; updatePanel();
      drag = { mode: 'pan', sx, sy, ox: S.view.ox, oy: S.view.oy };
    }
  });
  window.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: sx, y: sy });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const z = Math.max(0.35, Math.min(4, pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0));
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      S.view.z = z; S.view.ox = mx - pinch.w0.x * z * GRID; S.view.oy = my - pinch.w0.y * z * GRID;
      return;
    }
    const w = toWorld(sx, sy), g = snap(w);
    if (!drag) {
      if (S.tool === 'select' && e.target === cv) { const h = hit(w); cv.style.cursor = h ? (DEFS[h.type].interactive ? 'pointer' : 'move') : 'default'; }
      return;
    }
    if (drag.mode === 'pan') { S.view.ox = drag.ox + sx - drag.sx; S.view.oy = drag.oy + sy - drag.sy; return; }
    if (drag.mode === 'create') { setEnd(S.ghost, 2, g, drag.g); return; }
    if (drag.mode === 'move') {
      const ddx = g.x - drag.g.x, ddy = g.y - drag.g.y;
      if (ddx || ddy || drag.moved) {
        if (!drag.moved && drag.push) { drag.push.st.pressed = false; }
        drag.moved = true; const o = drag.orig;
        drag.el.x1 = o[0] + ddx; drag.el.y1 = o[1] + ddy; drag.el.x2 = o[2] + ddx; drag.el.y2 = o[3] + ddy;
        rebuild(false);
      }
      return;
    }
    if (drag.mode === 'end') {
      const other = drag.which === 1 ? { x: drag.el.x2, y: drag.el.y2 } : { x: drag.el.x1, y: drag.el.y1 };
      setEnd(drag.el, drag.which, g, other); drag.moved = true; rebuild(false);
    }
  });
  function setEnd(el, which, g, other) {
    let x = g.x, y = g.y;
    if (el.type !== 'wire') {
      if (Math.abs(x - other.x) >= Math.abs(y - other.y)) y = other.y; else x = other.x;
      if (el.type === 'npn') {
        const sgnx = Math.sign(x - other.x), sgny = Math.sign(y - other.y);
        if (sgnx) x = other.x + 4 * sgnx; else if (sgny) y = other.y + 4 * sgny;
      }
    }
    el['x' + which] = x; el['y' + which] = y;
  }
  const ptrEnd = (e) => {
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; return; }
    if (!drag) return;
    const d = drag; drag = null;
    if (d.mode === 'create') {
      const el = S.ghost; S.ghost = null;
      if (el.x1 === el.x2 && el.y1 === el.y2) {
        if (el.type === 'wire') return;
        if (el.type === 'npn') el.y2 = el.y1 + 4; else el.x2 = el.x1 + (el.type === 'ground' ? 2 : 4);
      }
      const len = Math.abs(el.x2 - el.x1) + Math.abs(el.y2 - el.y1);
      if (el.type !== 'wire' && el.type !== 'ground' && len < 2) { if (el.x1 === el.x2) el.y2 = el.y1 + 2 * (Math.sign(el.y2 - el.y1) || 1); else el.x2 = el.x1 + 2 * Math.sign(el.x2 - el.x1); }
      el.id = S.nextId++;
      if (!el.name && el.type !== 'wire' && el.type !== 'ground') el.name = defaultName(el.type);
      else if (el.type !== 'wire' && el.type !== 'ground') el.name = defaultName(el.type);
      S.els.push(el); delete el.st; rebuild(false);
      S.sel = el; updatePanel(); commit();
      return;
    }
    if (d.mode === 'move') {
      if (d.push) d.push.st.pressed = false;
      if (d.moved) { commit(); return; }
      toggle(d.el);
      return;
    }
    if (d.mode === 'end' && d.moved) commit();
  };
  window.addEventListener('pointerup', ptrEnd);
  window.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch = null; if (drag && drag.push) drag.push.st.pressed = false; drag = null; S.ghost = null; });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
    const w = toWorld(sx, sy);
    const z = Math.max(0.35, Math.min(4, S.view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    S.view.z = z; S.view.ox = sx - w.x * z * GRID; S.view.oy = sy - w.y * z * GRID;
  }, { passive: false });

  function toggle(el) {
    const st = el.st;
    switch (el.type) {
      case 'switch': el.props.ferme = !prop(el, 'ferme'); break;
      case 'generator': el.props.marche = !prop(el, 'marche'); toast(el.name + (el.props.marche ? ' : démarrage' : ' : arrêt'), true); break;
      case 'breaker':
        if (st.closed) { st.closed = false; st.tripped = ''; }
        else { st.closed = true; st.tripped = ''; st.th = 0; st.mag = 0; st.magT = 0; toast(el.name + ' réarmé', true); }
        break;
      case 'fuse': if (st.blown) { st.blown = false; st.th = 0; st.mag = 0; toast(el.name + ' : fusible remplacé', true); } break;
      case 'fault': st.active = !st.active; if (st.active) toast(el.name + ' : défaut appliqué'); break;
      default: return;
    }
    updatePanel(true); autosave();
  }

  /* ---------------------------- Clavier ----------------------------- */
  window.addEventListener('keydown', (e) => {
    if (document.body.classList.contains('plant')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') { if (e.key === 'Enter') e.target.blur(); return; }
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') { e.preventDefault(); undo(); } else if (k === 'y') { e.preventDefault(); redo(); }
      else if (k === 's') { e.preventDefault(); saveFile(); } else if (k === 'o') { e.preventDefault(); $('fileIn').click(); }
      else if (k === 'p') { e.preventDefault(); doPrint(); }
      return;
    }
    if (k === 'escape') { setTool('select'); S.ghost = null; drag = null; $('help').classList.remove('on'); }
    else if ((k === 'delete' || k === 'backspace') && S.sel) delSel();
    else if (k === 'r' && S.sel) rotateSel();
    else if (k === ' ') { e.preventDefault(); toggleRun(); }
    else if (k === 'f') fit();
    else if (k === 'w') setTool('wire');
  });
  function delSel() {
    const el = S.sel; if (!el) return;
    S.els = S.els.filter((e) => e !== el); S.sel = null;
    scope.traces = scope.traces.filter((t) => t.el !== el); renderTraces();
    rebuild(false); updatePanel(); commit();
  }
  function rotateSel() {
    const el = S.sel; const dx = el.x2 - el.x1, dy = el.y2 - el.y1;
    el.x2 = el.x1 - dy; el.y2 = el.y1 + dx; rebuild(false); commit();
  }

  /* ------------------------- Panneau droit -------------------------- */
  let panelEl = null;
  function updatePanel(force) {
    const p = $('props');
    if (!force && panelEl === S.sel && p.dataset.built) { return; }
    panelEl = S.sel; p.dataset.built = '1';
    if (!S.sel) { p.innerHTML = circuitPanel(); bindCircuitPanel(); return; }
    const el = S.sel, d = DEFS[el.type];
    let h = '<h3>' + d.label + (el.name ? ' — ' + esc(el.name) : '') + '</h3><div class="sub">' + d.cat + '</div>';
    if (el.type !== 'wire' && el.type !== 'ground') {
      h += '<div class="field"><label>' + (d.linked ? 'Bobine associée' : 'Repère') + '</label><input type="text" id="fName" value="' + esc(el.name) + '" ' + (d.linked ? 'list="coilList"' : '') + '></div>';
      if (d.linked) h += '<datalist id="coilList">' + S.els.filter((e) => e.type === 'coil').map((e) => '<option value="' + esc(e.name) + '">').join('') + '</datalist>';
    }
    d.props.forEach((pd) => {
      const v = el.props[pd.k];
      if (pd.kind === 'bool') h += '<div class="field"><label for="p_' + pd.k + '">' + pd.label + '</label><div><input type="checkbox" id="p_' + pd.k + '" ' + (v ? 'checked' : '') + '></div></div>';
      else if (pd.kind === 'select') h += '<div class="field"><label>' + pd.label + '</label><select id="p_' + pd.k + '">' + pd.options.map((o) => '<option ' + (o === v ? 'selected' : '') + '>' + o + '</option>').join('') + '</select></div>';
      else h += '<div class="field"><label>' + pd.label + '</label><div class="u"><input type="text" id="p_' + pd.k + '" value="' + esc(fmt(Number(v), '').trim()) + '"><em>' + pd.unit + '</em></div></div>';
    });
    if (el.type !== 'wire' && el.type !== 'ground') {
      h += '<div class="box"><h4>État et mesures</h4><div id="live"></div></div>';
      h += '<div class="box"><h4>Oscilloscope</h4><div class="row"><button class="btn" id="scV">+ Tension</button><button class="btn" id="scI">+ Courant</button></div></div>';
      if (el.type !== 'fault') h += '<div class="box"><h4>Injection de défaut</h4><div class="row"><button class="btn danger" id="fCC">Court-circuit</button><button class="btn danger" id="fOP">Coupure</button><button class="btn" id="fNo">Supprimer</button></div><div style="color:var(--mute);font-size:11px;margin-top:6px">État : ' + (el.fault === 'cc' ? '<b style="color:var(--danger)">court-circuit</b>' : el.fault === 'coupure' ? '<b style="color:var(--danger)">coupure</b>' : 'aucun défaut') + '</div></div>';
    }
    h += '<div class="row"><button class="btn" id="bRot">Pivoter (R)</button><button class="btn danger" id="bDel">Supprimer (Suppr)</button></div>';
    p.innerHTML = h;
    const fn = $('fName'); if (fn) fn.onchange = () => { el.name = fn.value.trim() || el.name; sim.updateCoilMap(); updatePanel(true); commit(); };
    d.props.forEach((pd) => {
      const inp = $('p_' + pd.k); if (!inp) return;
      inp.onchange = () => {
        if (pd.kind === 'bool') { el.props[pd.k] = inp.checked; if (el.type === 'breaker' && pd.k === 'ferme') { el.st.closed = inp.checked; el.st.tripped = ''; } }
        else if (pd.kind === 'select') el.props[pd.k] = inp.value;
        else { const v = parseSI(inp.value); if (Number.isFinite(v)) el.props[pd.k] = v; inp.value = fmt(Number(el.props[pd.k]), '').trim(); }
        commit();
      };
    });
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on('scV', () => addTrace(el, 'v')); on('scI', () => addTrace(el, 'i'));
    on('fCC', () => { el.fault = 'cc'; toast(el.name + ' : court-circuit appliqué'); updatePanel(true); commit(); });
    on('fOP', () => { el.fault = 'coupure'; toast(el.name + ' : coupure appliquée'); updatePanel(true); commit(); });
    on('fNo', () => { el.fault = null; updatePanel(true); commit(); });
    on('bRot', rotateSel); on('bDel', delSel);
    updateLive();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function stateHtml(el) {
    const st = el.st || {};
    const S2 = (cls, t) => '<span class="state ' + cls + '">' + t + '</span>';
    switch (el.type) {
      case 'switch': return prop(el, 'ferme') ? S2('on', 'Fermé') : S2('off', 'Ouvert');
      case 'pushNO': case 'pushNF': return st.pressed ? S2('on', 'Actionné') : S2('off', 'Repos');
      case 'contactNO': case 'contactNF': return safeClosed(el) ? S2('on', 'Fermé') : S2('off', 'Ouvert');
      case 'coil': return st.energized ? S2('on', 'Excitée') : (st.timer > 0 ? S2('off', 'Temporisation ' + st.timer.toFixed(1) + ' s') : S2('off', 'Repos'));
      case 'breaker': return st.closed ? S2('on', 'Fermé') : (st.tripped ? S2('bad', 'Déclenché (' + st.tripped + ')') : S2('off', 'Ouvert'));
      case 'fuse': return st.blown ? S2('bad', 'Fondu') : S2('on', 'Bon');
      case 'fault': return st.active ? S2('bad', 'Défaut actif') : S2('off', 'Inactif');
      case 'generator': return prop(el, 'marche') ? S2('on', 'En marche') : S2('off', 'À l\'arrêt');
      case 'motor': return (st.speed || 0) > 0.05 ? S2('on', 'En rotation') : S2('off', 'À l\'arrêt');
      case 'lamp': case 'led': return (st.bright || 0) > 0.05 ? S2('on', 'Allumée ' + Math.round(Math.min(1, st.bright) * 100) + ' %') : S2('off', 'Éteinte');
    }
    return '';
  }
  function updateLive() {
    const box = $('live');
    if (S.sel && box) {
      const el = S.sel, m = sim.measure(el);
      const dc = (mean, rms) => Math.abs(mean) >= 0.9 * rms;
      const vv = dc(m.vMean, m.vRms) ? fmt(m.vMean, 'V') : fmt(m.vRms, 'V') + ' eff.';
      const ii = dc(m.iMean, m.iRms) ? fmt(m.iMean, 'A') : fmt(m.iRms, 'A') + ' eff.';
      let h = '';
      const s = stateHtml(el); if (s) h += '<div style="margin-bottom:6px">' + s + '</div>';
      h += '<div class="meas"><span>Tension</span><b>' + vv + '</b><span>Courant</span><b>' + ii + '</b>';
      if (!['voltmeter', 'ammeter', 'switch', 'pushNO', 'pushNF', 'contactNO', 'contactNF', 'breaker', 'fuse'].includes(el.type))
        h += '<span>' + (['battery', 'acsource', 'generator'].includes(el.type) ? 'Puissance fournie' : 'Puissance') + '</span><b>' + fmt(m.p, 'W') + '</b>';
      if (['acsource', 'generator', 'motor'].includes(el.type) && m.vRms * m.iRms > 1e-6) h += '<span>Facteur de puissance</span><b>' + Math.min(1, Math.abs(m.p) / (m.vRms * m.iRms)).toFixed(3) + '</b>';
      if (el.type === 'npn') h += '<span>Courant de base</span><b>' + fmt(el.ib || 0, 'A') + '</b>';
      if (el.ifault) h += '<span>Courant de défaut</span><b style="color:var(--danger)">' + fmt(Math.abs(el.ifault), 'A') + '</b>';
      h += '</div>';
      box.innerHTML = h;
    }
    const mt = $('mtable');
    if (mt) {
      const inst = S.els.filter((e) => e.type === 'voltmeter' || e.type === 'ammeter');
      mt.innerHTML = inst.length ? inst.map((e) => '<tr><td>' + esc(e.name) + '</td><td>' + reading(e) + '</td></tr>').join('') : '<tr><td style="color:var(--mute)">Aucun appareil de mesure</td><td></td></tr>';
    }
  }
  function circuitPanel() {
    return '<h3>' + esc(S.titre) + '</h3><div class="sub">Aucun composant sélectionné</div>' +
      '<div class="field"><label>Titre du schéma</label><input type="text" id="fTitre" value="' + esc(S.titre) + '"></div>' +
      '<div class="box"><h4>Appareils de mesure</h4><table class="mt" id="mtable"></table></div>' +
      '<div class="box"><h4>Calcul</h4><div class="field" style="grid-template-columns:1fr 110px"><label>Pas de calcul</label><select id="fDt">' +
      [[10e-6, '10 µs'], [20e-6, '20 µs'], [50e-6, '50 µs'], [100e-6, '100 µs'], [200e-6, '200 µs'], [1e-3, '1 ms']].map(([v, t]) => '<option value="' + v + '" ' + (Math.abs(v - sim.dt) < 1e-9 ? 'selected' : '') + '>' + t + '</option>').join('') +
      '</select></div><div style="color:var(--mute);font-size:11px">Un pas plus petit est plus précis mais plus lent. 50 µs convient pour le 50 Hz.</div></div>' +
      '<div class="box"><h4>Prise en main</h4><div style="color:#c6d4e3;font-size:12px">1. Choisissez un composant à gauche.<br>2. Cliquez-glissez sur la grille pour le poser.<br>3. Reliez avec des fils (touche <kbd>W</kbd>).<br>4. Cliquez sur les interrupteurs pour commander.<br>5. Ouvrez les <b>Scénarios de formation</b> pour des exemples.</div></div>';
  }
  function bindCircuitPanel() {
    const t = $('fTitre'); if (t) t.onchange = () => { S.titre = t.value.trim() || 'Schéma sans titre'; commit(); };
    const d = $('fDt'); if (d) d.onchange = () => { sim.dt = +d.value; rebuild(true); setWindow(scope.win); toast('Pas de calcul : ' + d.selectedOptions[0].text, true); };
    updateLive();
  }

  /* -------------------------- Oscilloscope -------------------------- */
  const scv = $('scv'), sctx = scv.getContext('2d');
  const COLORS = ['#ffd166', '#06d6a0', '#ef476f', '#4cc9f0'];
  const scope = { win: 0.1, n: 1000, dec: 1, cnt: 0, head: 0, filled: 0, traces: [] };
  function setWindow(w) {
    scope.win = w; scope.dec = Math.max(1, Math.ceil(w / (1000 * sim.dt))); scope.n = Math.max(20, Math.round(w / (scope.dec * sim.dt)));
    scope.cnt = 0; scope.head = 0; scope.filled = 0;
    scope.traces.forEach((t) => { t.buf = new Float32Array(scope.n); });
    const sel = $('tbase'); const opt = [...sel.options].find((o) => Math.abs(+o.value - w) < 1e-9); if (opt) sel.value = opt.value;
  }
  function addTrace(el, q) {
    if (scope.traces.some((t) => t.el === el && t.q === q)) return;
    if (scope.traces.length >= 4) scope.traces.shift();
    const used = scope.traces.map((t) => t.color);
    scope.traces.push({ el, q, color: COLORS.find((c) => !used.includes(c)) || COLORS[0], buf: new Float32Array(scope.n) });
    scope.head = 0; scope.filled = 0; scope.traces.forEach((t) => t.buf.fill(0));
    $('scope').classList.remove('hidden'); resize(); renderTraces();
  }
  function renderTraces() {
    $('traces').innerHTML = scope.traces.map((t, i) => '<div class="tr"><i style="background:' + t.color + '"></i>' + esc(t.el.name) + ' — ' + (t.q === 'v' ? 'tension' : 'courant') + '<button data-i="' + i + '" title="Retirer">✕</button></div>').join('');
    $('traces').querySelectorAll('button').forEach((b) => { b.onclick = () => { scope.traces.splice(+b.dataset.i, 1); renderTraces(); }; });
  }
  function scopeSample() {
    if (!scope.traces.length) return;
    if (++scope.cnt < scope.dec) return;
    scope.cnt = 0;
    for (const t of scope.traces) t.buf[scope.head] = t.q === 'v' ? t.el.v : t.el.i;
    scope.head = (scope.head + 1) % scope.n; scope.filled = Math.min(scope.filled + 1, scope.n);
  }
  function drawScope() {
    const W = scv.width, H = scv.height; if (W < 4) return;
    const c = sctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#07100a'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#163021'; c.lineWidth = 1;
    for (let i = 0; i <= 10; i++) line(c, (i * W) / 10, 0, (i * W) / 10, H);
    for (let i = 0; i <= 8; i++) line(c, 0, (i * H) / 8, W, (i * H) / 8);
    c.strokeStyle = '#2a5a3c'; line(c, 0, H / 2, W, H / 2);
    const n = scope.n, f = scope.filled;
    c.font = (11 * DPR) + 'px Segoe UI, Arial'; c.textBaseline = 'top';
    scope.traces.forEach((t, ti) => {
      let mx = 0; for (let k = 0; k < f; k++) mx = Math.max(mx, Math.abs(t.buf[(scope.head - f + k + n) % n]));
      const sc = niceScale(Math.max(mx, t.q === 'v' ? 0.05 : 1e-4));
      c.strokeStyle = t.color; c.lineWidth = 1.6 * DPR; c.beginPath();
      for (let k = 0; k < f; k++) {
        const v = t.buf[(scope.head - f + k + n) % n];
        const x = ((n - f + k) / (n - 1)) * W, y = H / 2 - (v / (sc * 4)) * (H / 2);
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
      c.fillStyle = t.color;
      c.fillText(t.el.name + ' ' + (t.q === 'v' ? 'U' : 'I') + ' : ' + fmt(sc, t.q === 'v' ? 'V' : 'A') + '/div', 8 * DPR, (6 + ti * 15) * DPR);
    });
    c.fillStyle = '#6fae86'; c.textAlign = 'right';
    c.fillText(fmt(scope.n * scope.dec * sim.dt / 10, 's') + '/div', W - 8 * DPR, 6 * DPR); c.textAlign = 'left';
    if (!scope.traces.length) { c.fillStyle = '#4f7a5f'; c.textAlign = 'center'; c.fillText('Aucune voie — sélectionnez un composant puis « + Tension » ou « + Courant »', W / 2, H / 2 - 20 * DPR); c.textAlign = 'left'; }
  }
  function niceScale(mx) {
    const raw = mx / 3.6; const p = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p; return 10 * p;
  }
  $('tbase').onchange = (e) => setWindow(+e.target.value);
  $('bScope').onclick = () => { $('scope').classList.toggle('hidden'); resize(); };

  /* -------------------------- Boucle principale --------------------- */
  let last = performance.now(), lastPanel = 0;
  const prevState = new Map();
  function frame(now) {
    const real = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.body.classList.contains('plant')) { requestAnimationFrame(frame); return; }
    if (S.running && sim.N > 1) {
      const target = real * S.speed;
      const steps = Math.round(target / sim.dt);
      const t0 = performance.now(); let k = 0;
      const a = Math.min(1, sim.dt / 0.04);
      for (; k < steps; k++) {
        sim.step(); scopeSample();
        const V = sim.V; for (let i = 1; i < V.length; i++) { S.nodeMean[i] += (V[i] - S.nodeMean[i]) * a; S.nodeSq[i] += (V[i] * V[i] - S.nodeSq[i]) * a; }
        if ((k & 31) === 31 && performance.now() - t0 > 14) { k++; break; }
      }
      S.realRatio = steps ? k / steps : 1;
      let mx = 0; for (let i = 1; i < S.nodeSq.length; i++) mx = Math.max(mx, Math.sqrt(S.nodeSq[i]));
      S.vscale = Math.max(mx, S.vscale * 0.995);
      watchEvents();
    }
    render(ctx, cv.width, cv.height, { ox: S.view.ox * DPR, oy: S.view.oy * DPR, z: S.view.z * DPR }, THEME_DARK, false);
    drawScope();
    if (now - lastPanel > 200) {
      lastPanel = now; updateLive();
      $('stTime').textContent = 't = ' + fmt(sim.t, 's');
      $('stRun').textContent = S.running ? ('En marche — ' + (S.speed === 1 ? 'temps réel' : 'ralenti ×' + String(S.speed).replace('.', ',')) + (S.realRatio < 0.95 ? ' (calcul limité à ' + Math.round(S.realRatio * 100) + ' %)' : '')) : 'En pause';
      $('warn').textContent = sim.warning || '';
    }
    requestAnimationFrame(frame);
  }
  function watchEvents() {
    for (const el of S.els) {
      if (el.type === 'breaker') { const tr = el.st.tripped && !el.st.closed; if (tr && !prevState.get(el)) toast(el.name + ' : déclenchement ' + el.st.tripped); prevState.set(el, tr); }
      else if (el.type === 'fuse') { const b = el.st.blown; if (b && !prevState.get(el)) toast(el.name + ' : fusible fondu'); prevState.set(el, b); }
    }
  }
  function toggleRun() { S.running = !S.running; const b = $('bRun'); b.textContent = S.running ? '⏸ Pause' : '▶ Démarrer'; b.classList.toggle('pause', !S.running); }

  /* ---------------------- Fichiers / impression --------------------- */
  function download(name, blob) {
    if (window.AndroidBridge) {
      const rd = new FileReader();
      rd.onload = () => { const b64 = String(rd.result).split(',')[1] || ''; window.AndroidBridge.saveFile(name, blob.type || 'application/octet-stream', b64); };
      rd.readAsDataURL(blob); return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  function fileBase() { return (S.titre || 'schema').replace(/[^\w\-àâäéèêëîïôöùûüç ]+/gi, '').trim().replace(/\s+/g, '_') || 'schema'; }
  function saveFile() { download(fileBase() + '.ctab.json', new Blob([JSON.stringify(serialize(), null, 1)], { type: 'application/json' })); toast('Schéma enregistré', true); }
  function bbox() {
    if (!S.els.length) return { x0: 0, y0: 0, x1: 20, y1: 12 };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    S.els.forEach((e) => terminals(e).concat([[e.x2, e.y2]]).forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
    return { x0: x0 - 3, y0: y0 - 3, x1: x1 + 9, y1: y1 + 3 };
  }
  function exportCanvas(maxW) {
    const b = bbox(); const wU = (b.x1 - b.x0) * GRID, hU = (b.y1 - b.y0) * GRID;
    const z = Math.min(3, maxW / wU); const W = Math.round(wU * z), H = Math.round(hU * z);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    render(c.getContext('2d'), W, H, { ox: -b.x0 * GRID * z, oy: -b.y0 * GRID * z, z }, THEME_PRINT, true);
    return c;
  }
  function exportPng() { exportCanvas(2400).toBlob((bl) => download(fileBase() + '.png', bl)); }
  function doPrint() {
    const img = exportCanvas(2200).toDataURL('image/png');
    const inst = S.els.filter((e) => !['wire', 'ground'].includes(e.type));
    const rows = inst.map((e) => '<tr><td>' + esc(e.name) + '</td><td>' + DEFS[e.type].label + '</td><td>' + esc(valueText(e) || '') + '</td></tr>').join('');
    $('printArea').innerHTML = '<div class="hd"><div><b>CENTRALE TABELBALA</b><br>Simulateur de circuits électriques</div><div style="text-align:center"><b style="font-size:14px">' + esc(S.titre) + '</b></div><div style="text-align:right">Date : ' + new Date().toLocaleDateString('fr-FR') + '<br>Folio 1/1</div></div>' +
      '<img src="' + img + '"><table><tr><th>Repère</th><th>Désignation</th><th>Caractéristiques</th></tr>' + rows + '</table>';
    setTimeout(() => (window.AndroidBridge ? window.AndroidBridge.print() : window.print()), 150);
  }
  $('bSave').onclick = saveFile;
  $('bOpen').onclick = () => $('fileIn').click();
  $('fileIn').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { try { deserialize(JSON.parse(rd.result)); S.undo = []; S.redo = []; S.lastSnap = snapshot(); autosave(); toast('Schéma ouvert : ' + f.name, true); } catch (er) { toast('Impossible d\'ouvrir ce fichier : ' + er.message); } };
    rd.readAsText(f); e.target.value = '';
  };
  $('bPng').onclick = exportPng;
  $('bPrint').onclick = doPrint;
  $('bNew').onclick = () => {
    if (S.els.length && !confirm('Effacer le schéma actuel et commencer un nouveau schéma ?')) return;
    commit(); deserialize({ elements: [], titre: 'Schéma sans titre' }); S.card = null; showCard(); S.lastSnap = snapshot(); autosave();
  };
  $('bUndo').onclick = undo; $('bRedo').onclick = redo; $('bFit').onclick = fit;
  $('bRun').onclick = toggleRun;
  $('bReset').onclick = () => { sim.reset(); S.nodeMean.fill(0); S.nodeSq.fill(0); S.vscale = 1; setWindow(scope.win); prevState.clear(); S.els.forEach((e) => { if (e.type === 'fault') e.st.active = false; }); updatePanel(true); toast('Simulation réinitialisée', true); };
  $('speed').onchange = (e) => { S.speed = +e.target.value; };
  $('bHelp').onclick = () => $('help').classList.add('on');
  $('help').onclick = (e) => { if (e.target.id === 'help') $('help').classList.remove('on'); };

  function fit() {
    const r = cv.getBoundingClientRect(); const b = bbox();
    const card = $('card'); const top = (S.card && card.style.display !== 'none') ? card.offsetHeight + 24 : 0;
    const wU = (b.x1 - b.x0) * GRID, hU = (b.y1 - b.y0) * GRID;
    const z = Math.max(0.35, Math.min(2.2, Math.min((r.width - 40) / wU, (r.height - top - 30) / hU)));
    S.view.z = z; S.view.ox = (r.width - wU * z) / 2 - b.x0 * GRID * z; S.view.oy = top + (r.height - top - hU * z) / 2 - b.y0 * GRID * z;
  }

  /* --------------------------- Scénarios ---------------------------- */
  function buildScenarios() {
    const s = $('scen');
    window.CT_SCENARIOS.forEach((sc) => { const o = document.createElement('option'); o.value = sc.id; o.textContent = sc.titre; s.appendChild(o); });
    s.onchange = () => { const sc = window.CT_SCENARIOS.find((x) => x.id === s.value); s.value = ''; if (sc) loadScenario(sc); };
  }
  function loadScenario(sc) {
    if (S.els.length) commit();
    const o = { titre: sc.titre.replace(/^\d+\.\s*/, ''), elements: sc.elements.map(([type, x1, y1, x2, y2, name, props]) => ({ type, x1, y1, x2, y2, name, props })), scope: sc.scope, fenetre: sc.fenetre, card: { titre: sc.titre, consignes: sc.consignes } };
    deserialize(o);
    S.speed = sc.vitesse || 1; $('speed').value = String(S.speed);
    if (!S.running) toggleRun();
    S.lastSnap = snapshot(); autosave(); fit();
  }
  function showCard() {
    const c = $('card');
    if (!S.card) { c.style.display = 'none'; return; }
    c.innerHTML = '<button class="x" title="Masquer">✕</button><h3>' + esc(S.card.titre) + '</h3><ol>' + S.card.consignes.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>';
    c.style.display = 'block';
    c.querySelector('.x').onclick = () => { c.style.display = 'none'; };
  }

  /* ------------------------------ Démarrage ------------------------- */
  window.addEventListener('resize', () => { resize(); });
  buildPalette(); buildScenarios(); setTool('select');
  resize();
  let restored = false;
  try { const a = localStorage.getItem('ctab.autosave'); if (a) { const o = JSON.parse(a); if (o.elements && o.elements.length) { deserialize(o); restored = true; } } } catch (e) { /* ignorer */ }
  if (!restored) loadScenario(window.CT_SCENARIOS[0]);
  S.lastSnap = snapshot();
  setWindow(scope.win);
  updatePanel(true);
  requestAnimationFrame(frame);
  window.__CTAB = { S, sim, scope, loadScenario, toggle, fit, serialize, zoom: (k) => { const r = cv.getBoundingClientRect(); const cx = r.width / 2, cy = r.height / 2; const w = toWorld(cx, cy); S.view.z = Math.max(0.35, Math.min(4, S.view.z * k)); S.view.ox = cx - w.x * S.view.z * GRID; S.view.oy = cy - w.y * S.view.z * GRID; }, setTool };
})();
