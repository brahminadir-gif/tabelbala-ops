/* =====================================================================
   CENTRALE TABELBALA — Moteur de simulation de circuits électriques
   Analyse nodale (MNA) en régime temporel, méthode d'Euler implicite,
   Newton-Raphson pour les composants non linéaires.
   Code original — usage libre et gratuit.
   ===================================================================== */
(function (global) {
  'use strict';

  const GMIN = 1e-9;      // conductance minimale vers la masse (stabilité)
  const RON = 1e-3;       // résistance d'un contact fermé (Ω)
  const VT = 0.025852;    // tension thermique à 27 °C

  /* ------------------------------------------------------------------
     Définition des composants (partagée avec l'interface)
     ------------------------------------------------------------------ */
  const P = (k, label, def, unit, extra) => Object.assign({ k, label, def, unit: unit || '', kind: 'num' }, extra || {});
  const DEFS = {
    wire:      { label: 'Fil', cat: 'Câblage', prefix: 'W', props: [] },
    ground:    { label: 'Terre / masse', cat: 'Câblage', prefix: 'T', props: [], oneTerminal: true },

    battery:   { label: 'Source continue (CC)', cat: 'Sources', prefix: 'U', props: [P('U', 'Tension', 24, 'V'), P('Rint', 'Résistance interne', 0.01, 'Ω')] },
    acsource:  { label: 'Source alternative (réseau)', cat: 'Sources', prefix: 'U', props: [P('U', 'Tension efficace', 230, 'V'), P('f', 'Fréquence', 50, 'Hz'), P('phase', 'Déphasage', 0, '°'), P('Rint', 'Résistance interne', 0.01, 'Ω')] },
    generator: { label: 'Groupe électrogène', cat: 'Sources', prefix: 'GE', props: [P('U', 'Tension efficace', 230, 'V'), P('f', 'Fréquence', 50, 'Hz'), P('Rint', 'Impédance interne', 0.05, 'Ω'), P('marche', 'En marche', true, '', { kind: 'bool' })], interactive: true },

    resistor:  { label: 'Résistance', cat: 'Passifs', prefix: 'R', props: [P('R', 'Résistance', 100, 'Ω')] },
    capacitor: { label: 'Condensateur', cat: 'Passifs', prefix: 'C', props: [P('C', 'Capacité', 100e-6, 'F'), P('v0', 'Tension initiale', 0, 'V')] },
    inductor:  { label: 'Inductance', cat: 'Passifs', prefix: 'L', props: [P('L', 'Inductance', 0.1, 'H')] },

    lamp:      { label: 'Lampe', cat: 'Récepteurs', prefix: 'H', props: [P('Un', 'Tension nominale', 230, 'V'), P('P', 'Puissance', 60, 'W')] },
    motor:     { label: 'Moteur', cat: 'Récepteurs', prefix: 'M', props: [P('Un', 'Tension nominale', 230, 'V'), P('P', 'Puissance', 1500, 'W'), P('cosphi', 'Facteur de puissance', 0.8, ''), P('f', 'Fréquence nominale', 50, 'Hz')] },

    switch:    { label: 'Interrupteur', cat: 'Commande', prefix: 'S', props: [P('ferme', 'Fermé', false, '', { kind: 'bool' })], interactive: true },
    pushNO:    { label: 'Bouton-poussoir NO (marche)', cat: 'Commande', prefix: 'S', props: [], interactive: true },
    pushNF:    { label: 'Bouton-poussoir NF (arrêt)', cat: 'Commande', prefix: 'S', props: [], interactive: true },
    coil:      { label: 'Bobine relais / contacteur', cat: 'Commande', prefix: 'KM', props: [P('Un', 'Tension nominale', 24, 'V'), P('R', 'Résistance bobine', 240, 'Ω'), P('tempo', 'Temporisation travail', 0, 's')], named: true },
    contactNO: { label: 'Contact NO (à fermeture)', cat: 'Commande', prefix: 'KM', props: [], named: true, linked: true },
    contactNF: { label: 'Contact NF (à ouverture)', cat: 'Commande', prefix: 'KM', props: [], named: true, linked: true },

    breaker:   { label: 'Disjoncteur', cat: 'Protection', prefix: 'Q', props: [P('In', 'Calibre In', 16, 'A'), P('Im', 'Seuil magnétique (× In)', 10, ''), P('tm', 'Retard magnétique', 0, 's'), P('ferme', 'Fermé au départ', true, '', { kind: 'bool' })], interactive: true },
    fuse:      { label: 'Fusible', cat: 'Protection', prefix: 'F', props: [P('In', 'Calibre', 10, 'A')], interactive: true },

    diode:     { label: 'Diode', cat: 'Électronique', prefix: 'D', props: [] },
    led:       { label: 'LED', cat: 'Électronique', prefix: 'D', props: [P('couleur', 'Couleur', 'rouge', '', { kind: 'select', options: ['rouge', 'vert', 'jaune', 'bleu'] })] },
    npn:       { label: 'Transistor NPN', cat: 'Électronique', prefix: 'Q', props: [P('beta', 'Gain β', 100, '')], three: true },

    voltmeter: { label: 'Voltmètre', cat: 'Mesure', prefix: 'V', props: [P('mode', 'Mode', 'auto', '', { kind: 'select', options: ['auto', 'continu', 'alternatif'] })] },
    ammeter:   { label: 'Ampèremètre', cat: 'Mesure', prefix: 'A', props: [P('mode', 'Mode', 'auto', '', { kind: 'select', options: ['auto', 'continu', 'alternatif'] })] },

    fault:     { label: 'Point de défaut (court-circuit)', cat: 'Défauts', prefix: 'DF', props: [P('Rd', 'Résistance de défaut', 0.01, 'Ω')], interactive: true }
  };
  const CATS = ['Câblage', 'Sources', 'Passifs', 'Récepteurs', 'Commande', 'Protection', 'Électronique', 'Mesure', 'Défauts'];

  const LED_VF = { rouge: 1.8, vert: 2.1, jaune: 2.0, bleu: 3.0 };
  const LED_COLOR = { rouge: '#ff3b30', vert: '#34c759', jaune: '#ffd60a', bleu: '#3a8dff' };

  /* ------------------------------------------------------------------
     Géométrie : bornes d'un élément (coordonnées en unités de grille)
     ------------------------------------------------------------------ */
  function terminals(el) {
    if (el.type === 'ground') return [[el.x1, el.y1]];
    if (el.type === 'npn') {
      const dx = el.x2 - el.x1, dy = el.y2 - el.y1;
      const len = Math.hypot(dx, dy) || 1;
      const mx = (el.x1 + el.x2) / 2, my = (el.y1 + el.y2) / 2;
      const bx = Math.round(mx + (-dy / len) * 2), by = Math.round(my + (dx / len) * 2);
      return [[el.x1, el.y1], [bx, by], [el.x2, el.y2]]; // C, B, E
    }
    return [[el.x1, el.y1], [el.x2, el.y2]];
  }
  const key = (p) => p[0] + ',' + p[1];

  /* ------------------------------------------------------------------
     Fenêtre glissante (valeur moyenne / efficace)
     ------------------------------------------------------------------ */
  class Win {
    constructor(n) { this.n = Math.max(1, n); this.a = new Float64Array(this.n); this.i = 0; this.c = 0; this.s = 0; this.q = 0; }
    push(x) {
      const o = this.a[this.i];
      if (this.c === this.n) { this.s -= o; this.q -= o * o; } else this.c++;
      this.a[this.i] = x; this.s += x; this.q += x * x;
      this.i = (this.i + 1) % this.n;
    }
    mean() { return this.c ? this.s / this.c : 0; }
    rms() { return this.c ? Math.sqrt(Math.max(0, this.q / this.c)) : 0; }
  }

  function pnjlim(vnew, vold, vt, vcrit, flag) {
    if (vnew > vcrit && Math.abs(vnew - vold) > 2 * vt) {
      if (vold > 0) {
        const arg = 1 + (vnew - vold) / vt;
        vnew = arg > 0 ? vold + vt * Math.log(arg) : vcrit;
      } else {
        vnew = vt * Math.log(vnew / vt);
      }
      flag.lim = true;
    }
    return vnew;
  }

  function num(v, d) { const x = Number(v); return Number.isFinite(x) ? x : d; }
  function prop(el, k) {
    const d = DEFS[el.type].props.find((p) => p.k === k);
    const v = el.props ? el.props[k] : undefined;
    if (d && d.kind === 'num') return num(v, d.def);
    return v === undefined ? (d ? d.def : undefined) : v;
  }

  /* ------------------------------------------------------------------
     Simulateur
     ------------------------------------------------------------------ */
  class Simulator {
    constructor(opts) {
      opts = opts || {};
      this.dt = opts.dt || 50e-6;
      this.window = opts.window || 0.02; // fenêtre de mesure (une période à 50 Hz)
      this.elements = [];
      this.t = 0;
      this.warning = '';
    }

    load(elements) {
      this.elements = elements;
      this.rebuild();
      this.reset();
    }

    /* Construction des nœuds à partir des fils et de la masse */
    rebuild() {
      const parent = new Map();
      const find = (k) => { let r = k; while (parent.get(r) !== r) r = parent.get(r); let c = k; while (parent.get(c) !== r) { const n = parent.get(c); parent.set(c, r); c = n; } return r; };
      const add = (k) => { if (!parent.has(k)) parent.set(k, k); };
      const union = (a, b) => { add(a); add(b); const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
      add('GND');
      for (const el of this.elements) {
        const ts = terminals(el);
        ts.forEach((p) => add(key(p)));
        if (el.type === 'wire') union(key(ts[0]), key(ts[1]));
        if (el.type === 'ground') union(key(ts[0]), 'GND');
      }
      const idx = new Map();
      idx.set(find('GND'), 0);
      let n = 1;
      for (const k of parent.keys()) { const r = find(k); if (!idx.has(r)) idx.set(r, n++); }
      this.N = n;
      this.nodeOfKey = new Map();
      for (const k of parent.keys()) this.nodeOfKey.set(k, idx.get(find(k)));
      this.hasGround = this.elements.some((e) => e.type === 'ground');

      this.active = [];
      this.nonlinear = false;
      for (const el of this.elements) {
        el.nodes = terminals(el).map((p) => this.nodeOfKey.get(key(p)));
        if (el.type === 'wire' || el.type === 'ground') continue;
        this.active.push(el);
        if (el.type === 'diode' || el.type === 'led' || el.type === 'npn') this.nonlinear = true;
      }

      // Composantes isolées (circuit de commande séparé, etc.) : référence propre
      const adj = Array.from({ length: n }, () => []);
      for (const el of this.active) for (let a = 0; a < el.nodes.length; a++) for (let b = a + 1; b < el.nodes.length; b++) { adj[el.nodes[a]].push(el.nodes[b]); adj[el.nodes[b]].push(el.nodes[a]); }
      const seen = new Uint8Array(n);
      this.ties = [];
      const dfs = (s) => { const st = [s]; seen[s] = 1; while (st.length) { const u = st.pop(); for (const w of adj[u]) if (!seen[w]) { seen[w] = 1; st.push(w); } } };
      dfs(0);
      for (let i = 1; i < n; i++) if (!seen[i]) { this.ties.push(i); dfs(i); }

      const m = n - 1;
      this.G = Array.from({ length: m }, () => new Float64Array(m));
      this.b = new Float64Array(m);
      this.V = new Float64Array(n);
      this.winN = Math.max(1, Math.round(this.window / this.dt));
      for (const el of this.elements) this.ensureState(el, false);
      this.updateCoilMap();
    }

    ensureState(el, force) {
      if (!el.st || force || !el.st.wv || el.st.wv.n !== this.winN) {
        const old = el.st || {};
        el.st = {
          wv: new Win(this.winN), wi: new Win(this.winN), wp: new Win(this.winN),
          vprev: prop(el, 'v0') || 0, iprev: 0,
          vd: 0, vbe: 0, vbc: 0,
          v2: 0, timer: 0, energized: false,
          closed: el.type === 'breaker' ? !!prop(el, 'ferme') : true,
          tripped: '', th: 0, mag: 0, magT: 0,
          blown: false, pressed: false, active: false,
          bright: 0, speed: 0, angle: 0
        };
        if (!force) {
          // conserver l'état manuel (interrupteurs, défauts) lors des modifications
          ['pressed', 'active', 'closed', 'tripped', 'blown'].forEach((k) => { if (old[k] !== undefined) el.st[k] = old[k]; });
        }
      }
      el.v = el.v || 0; el.i = el.i || 0;
    }

    reset() {
      this.t = 0;
      this.V = new Float64Array(this.N);
      for (const el of this.elements) {
        this.ensureState(el, true);
        el.v = 0; el.i = 0;
      }
      this.updateCoilMap();
      this.warning = '';
    }

    updateCoilMap() {
      this.coil = new Map();
      for (const el of this.elements) if (el.type === 'coil') {
        const nm = (el.name || '').trim().toUpperCase();
        this.coil.set(nm, (this.coil.get(nm) || false) || !!(el.st && el.st.energized));
      }
    }

    contactClosed(el) {
      const nm = (el.name || '').trim().toUpperCase();
      const e = !!this.coil.get(nm);
      return el.type === 'contactNO' ? e : !e;
    }

    isClosed(el) {
      switch (el.type) {
        case 'switch': return !!prop(el, 'ferme');
        case 'pushNO': return !!el.st.pressed;
        case 'pushNF': return !el.st.pressed;
        case 'contactNO': case 'contactNF': return this.contactClosed(el);
        case 'breaker': return !!el.st.closed;
        case 'fuse': return !el.st.blown;
        case 'fault': return !!el.st.active;
      }
      return true;
    }

    /* ---- Primitives d'empilement ---- */
    g(a, b, gv) {
      const G = this.G;
      if (a > 0) G[a - 1][a - 1] += gv;
      if (b > 0) G[b - 1][b - 1] += gv;
      if (a > 0 && b > 0) { G[a - 1][b - 1] -= gv; G[b - 1][a - 1] -= gv; }
    }
    // courant I circulant de a vers b à travers l'élément
    cs(a, b, I) { if (a > 0) this.b[a - 1] -= I; if (b > 0) this.b[b - 1] += I; }
    // source de tension (borne + en p) avec résistance interne (Norton)
    vsrc(p, m, U, R) { const gv = 1 / Math.max(R, 1e-6); this.g(p, m, gv); this.cs(m, p, U * gv); }

    srcValue(el, t) {
      if (el.type === 'battery') return prop(el, 'U');
      const U = prop(el, 'U'), f = prop(el, 'f'), ph = (prop(el, 'phase') || 0) * Math.PI / 180;
      return U * Math.SQRT2 * Math.sin(2 * Math.PI * f * t + ph);
    }

    motorRL(el) {
      const Un = prop(el, 'Un'), Pn = Math.max(prop(el, 'P'), 1e-3), cp = Math.min(Math.max(prop(el, 'cosphi'), 0.05), 1), f = Math.max(prop(el, 'f'), 1);
      const S = Pn / cp, Z = Un * Un / S;
      const R = Z * cp, X = Z * Math.sqrt(Math.max(0, 1 - cp * cp));
      return { R: Math.max(R, 1e-3), L: X / (2 * Math.PI * f) };
    }

    diodeParams(el) {
      if (el.type === 'led') {
        const vf = LED_VF[prop(el, 'couleur')] || 1.8, nvt = 2 * VT;
        return { Is: 0.02 / Math.exp(vf / nvt), nvt };
      }
      return { Is: 1e-14, nvt: VT };
    }

    stamp(el, t, V, flag) {
      const [a, b] = el.nodes;
      const dt = this.dt;
      if (el.fault === 'coupure') return;
      if (el.fault === 'cc' && el.nodes.length === 2) this.g(a, b, 1 / 1e-3);
      switch (el.type) {
        case 'resistor': this.g(a, b, 1 / Math.max(prop(el, 'R'), 1e-6)); break;
        case 'lamp': { const Un = prop(el, 'Un'), Pn = Math.max(prop(el, 'P'), 1e-3); this.g(a, b, Pn / (Un * Un)); break; }
        case 'voltmeter': this.g(a, b, 1e-7); break;
        case 'ammeter': this.g(a, b, 1 / RON); break;
        case 'coil': this.g(a, b, 1 / Math.max(prop(el, 'R'), 1e-3)); break;
        case 'capacitor': { const gc = Math.max(prop(el, 'C'), 1e-15) / dt; this.g(a, b, gc); this.cs(a, b, -gc * el.st.vprev); break; }
        case 'inductor': { const gl = dt / Math.max(prop(el, 'L'), 1e-9); this.g(a, b, gl); this.cs(a, b, el.st.iprev); break; }
        case 'motor': {
          const { R, L } = this.motorRL(el); const Gm = 1 / (R + L / dt);
          this.g(a, b, Gm); this.cs(a, b, Gm * (L / dt) * el.st.iprev); break;
        }
        case 'battery': case 'acsource': this.vsrc(b, a, this.srcValue(el, t), prop(el, 'Rint')); break;
        case 'generator': if (prop(el, 'marche')) this.vsrc(b, a, this.srcValue(el, t), prop(el, 'Rint')); break;
        case 'switch': case 'pushNO': case 'pushNF': case 'contactNO': case 'contactNF': case 'breaker': case 'fuse':
          if (this.isClosed(el)) this.g(a, b, 1 / RON); break;
        case 'fault': if (el.st.active) this.g(a, b, 1 / Math.max(prop(el, 'Rd'), 1e-6)); break;
        case 'diode': case 'led': {
          const { Is, nvt } = this.diodeParams(el);
          const vcrit = nvt * Math.log(nvt / (Math.SQRT2 * Is));
          let vd = V[a] - V[b];
          vd = pnjlim(vd, el.st.vd, nvt, vcrit, flag);
          el.st.vd = vd;
          const e = Math.exp(Math.min(vd / nvt, 200));
          const id = Is * (e - 1), gd = Is * e / nvt + GMIN;
          this.g(a, b, gd); this.cs(a, b, id - gd * vd);
          break;
        }
        case 'npn': {
          const [c, bb, e] = el.nodes;
          const Is = 1e-14, bf = Math.max(prop(el, 'beta'), 1), br = 1;
          const vcrit = VT * Math.log(VT / (Math.SQRT2 * Is));
          let vbe = V[bb] - V[e], vbc = V[bb] - V[c];
          vbe = pnjlim(vbe, el.st.vbe, VT, vcrit, flag);
          vbc = pnjlim(vbc, el.st.vbc, VT, vcrit, flag);
          el.st.vbe = vbe; el.st.vbc = vbc;
          const ef = Math.exp(Math.min(vbe / VT, 200)), er = Math.exp(Math.min(vbc / VT, 200));
          const gf = Is * ef / VT, gr = Is * er / VT;
          const Ic = Is * (ef - er) - (Is / br) * (er - 1);
          const Ib = (Is / bf) * (ef - 1) + (Is / br) * (er - 1);
          // dérivées / (vbe, vbc)
          const dIc = [gf, -gr - gr / br], dIb = [gf / bf, gr / br];
          const dIe = [-(dIc[0] + dIb[0]), -(dIc[1] + dIb[1])];
          const Ie = -(Ic + Ib);
          const terms = [[c, Ic, dIc], [bb, Ib, dIb], [e, Ie, dIe]];
          // vbe = Vb - Ve ; vbc = Vb - Vc  -> coefficients par nœud
          for (const [nk, Ik, d] of terms) {
            const coef = new Map();
            const addc = (n, v) => coef.set(n, (coef.get(n) || 0) + v);
            addc(bb, d[0] + d[1]); addc(e, -d[0]); addc(c, -d[1]);
            if (nk > 0) {
              for (const [nj, gv] of coef) if (nj > 0) this.G[nk - 1][nj - 1] += gv;
              this.b[nk - 1] -= Ik - (d[0] * vbe + d[1] * vbc);
            }
          }
          this.g(bb, e, GMIN); this.g(bb, c, GMIN); this.g(c, e, GMIN);
          break;
        }
      }
    }

    solve() {
      const m = this.N - 1, G = this.G, b = this.b;
      for (let k = 0; k < m; k++) {
        let p = k, mx = Math.abs(G[k][k]);
        for (let i = k + 1; i < m; i++) { const v = Math.abs(G[i][k]); if (v > mx) { mx = v; p = i; } }
        if (mx < 1e-30) { G[k][k] = 1e-30; continue; }
        if (p !== k) { const tr = G[k]; G[k] = G[p]; G[p] = tr; const tb = b[k]; b[k] = b[p]; b[p] = tb; }
        const rk = G[k], pk = rk[k];
        for (let i = k + 1; i < m; i++) {
          const ri = G[i], f = ri[k] / pk;
          if (f === 0) continue;
          for (let j = k; j < m; j++) ri[j] -= f * rk[j];
          b[i] -= f * b[k];
        }
      }
      const x = new Float64Array(this.N);
      for (let k = m - 1; k >= 0; k--) {
        let s = b[k]; const rk = G[k];
        for (let j = k + 1; j < m; j++) s -= rk[j] * x[j + 1];
        x[k + 1] = s / rk[k];
      }
      return x;
    }

    step() {
      const dt = this.dt, t = this.t + dt, m = this.N - 1;
      let V = this.V;
      const maxIt = this.nonlinear ? 80 : 1;
      let converged = !this.nonlinear;
      for (let it = 0; it < maxIt; it++) {
        for (let i = 0; i < m; i++) this.G[i].fill(0);
        this.b.fill(0);
        const flag = { lim: false };
        for (const el of this.active) this.stamp(el, t, V, flag);
        for (let i = 0; i < m; i++) this.G[i][i] += GMIN;
        for (const n of this.ties) this.G[n - 1][n - 1] += 1;
        const Vn = this.solve();
        if (!this.nonlinear) { V = Vn; break; }
        let dmax = 0;
        for (let i = 1; i < this.N; i++) { const d = Math.abs(Vn[i] - V[i]) / (1 + Math.abs(Vn[i])); if (d > dmax) dmax = d; }
        V = Vn;
        if (dmax < 1e-7 && !flag.lim) { converged = true; break; }
      }
      for (let i = 0; i < V.length; i++) if (!Number.isFinite(V[i])) V[i] = 0;
      this.V = V; this.t = t;
      this.warning = converged ? '' : 'Convergence difficile (composants non linéaires)';
      for (const el of this.elements) this.post(el, t);
      this.updateCoilMap();
    }

    post(el, t) {
      const V = this.V, dt = this.dt, st = el.st;
      if (el.type === 'wire' || el.type === 'ground') return;
      const [a, b] = el.nodes;
      const isSrc = el.type === 'battery' || el.type === 'acsource' || el.type === 'generator';
      // sources : tension aux bornes (+ moins −) ; autres : V(p1) − V(p2)
      let v = el.type === 'npn' ? V[el.nodes[0]] - V[el.nodes[2]] : (isSrc ? V[b] - V[a] : V[a] - V[b]);
      let i = 0;
      const open = el.fault === 'coupure';
      if (!open) switch (el.type) {
        case 'resistor': i = v / Math.max(prop(el, 'R'), 1e-6); break;
        case 'lamp': { const Un = prop(el, 'Un'), Pn = Math.max(prop(el, 'P'), 1e-3); i = v * Pn / (Un * Un); break; }
        case 'voltmeter': i = v * 1e-7; break;
        case 'ammeter': i = v / RON; break;
        case 'coil': i = v / Math.max(prop(el, 'R'), 1e-3); break;
        case 'capacitor': { const gc = Math.max(prop(el, 'C'), 1e-15) / dt; i = gc * (v - st.vprev); st.vprev = v; break; }
        case 'inductor': { i = st.iprev + dt / Math.max(prop(el, 'L'), 1e-9) * v; st.iprev = i; break; }
        case 'motor': { const { R, L } = this.motorRL(el); const Gm = 1 / (R + L / dt); i = Gm * v + Gm * (L / dt) * st.iprev; st.iprev = i; break; }
        case 'battery': case 'acsource': i = (this.srcValue(el, t) - v) / Math.max(prop(el, 'Rint'), 1e-6); break;
        case 'generator': i = prop(el, 'marche') ? (this.srcValue(el, t) - v) / Math.max(prop(el, 'Rint'), 1e-6) : 0; break;
        case 'switch': case 'pushNO': case 'pushNF': case 'contactNO': case 'contactNF': case 'breaker': case 'fuse':
          i = this.isClosed(el) ? v / RON : 0; break;
        case 'fault': i = st.active ? v / Math.max(prop(el, 'Rd'), 1e-6) : 0; break;
        case 'diode': case 'led': { const { Is, nvt } = this.diodeParams(el); i = Is * (Math.exp(Math.min(v / nvt, 200)) - 1); break; }
        case 'npn': {
          const Is = 1e-14, br = 1, vbe = V[el.nodes[1]] - V[el.nodes[2]], vbc = V[el.nodes[1]] - V[el.nodes[0]];
          const ef = Math.exp(Math.min(vbe / VT, 200)), er = Math.exp(Math.min(vbc / VT, 200));
          i = Is * (ef - er) - (Is / br) * (er - 1); // courant collecteur
          el.ib = (Is / Math.max(prop(el, 'beta'), 1)) * (ef - 1) + (Is / br) * (er - 1);
          break;
        }
      }
      if (!open && el.fault === 'cc' && el.nodes.length === 2) el.ifault = v / 1e-3; else el.ifault = 0;
      if (!Number.isFinite(i)) i = 0;
      el.v = v; el.i = i;
      st.wv.push(v); st.wi.push(i);
      // puissance absorbée (convention récepteur) ; pour les sources : puissance fournie
      st.wp.push(v * i);

      switch (el.type) {
        case 'coil': {
          const Un = Math.max(prop(el, 'Un'), 1e-3);
          st.v2 += (v * v - st.v2) * Math.min(1, dt / 0.015);
          const rms = Math.sqrt(st.v2);
          const tempo = Math.max(prop(el, 'tempo'), 0);
          if (rms >= 0.75 * Un) {
            if (tempo > 0) { st.timer += dt; if (st.timer >= tempo) st.energized = true; }
            else st.energized = true;
          } else {
            st.timer = 0;
            if (rms < 0.45 * Un) st.energized = false;
          }
          if (el.fault) st.energized = false;
          break;
        }
        case 'breaker': {
          const In = Math.max(prop(el, 'In'), 1e-6);
          const r = (i / In) * (i / In);
          st.th += (r - st.th) * Math.min(1, dt / 5);
          st.mag += (r - st.mag) * Math.min(1, dt / 0.003);
          const Im = Math.max(prop(el, 'Im'), 1.5);
          if (st.closed) {
            if (st.mag > Im * Im) { st.magT += dt; if (st.magT >= Math.max(prop(el, 'tm'), 0)) { st.closed = false; st.tripped = 'magnétique'; } }
            else st.magT = 0;
            if (st.closed && st.th > 1.28) { st.closed = false; st.tripped = 'thermique'; }
          }
          if (!st.closed) { st.mag = 0; st.magT = 0; }
          break;
        }
        case 'fuse': {
          const In = Math.max(prop(el, 'In'), 1e-6);
          const r = (i / In) * (i / In);
          st.th += (r - st.th) * Math.min(1, dt / 1);
          st.mag += (r - st.mag) * Math.min(1, dt / 0.003);
          if (!st.blown && (st.th > 2.25 || st.mag > 100)) st.blown = true;
          break;
        }
        case 'lamp': { const Pn = Math.max(prop(el, 'P'), 1e-3); st.bright += (v * i / Pn - st.bright) * Math.min(1, dt / 0.03); break; }
        case 'led': st.bright += (Math.max(0, i) / 0.02 - st.bright) * Math.min(1, dt / 0.03); break;
        case 'motor': {
          const Pn = Math.max(prop(el, 'P'), 1e-3);
          st.speed += (Math.max(0, v * i) / Pn - st.speed) * Math.min(1, dt / 0.3);
          st.angle = (st.angle + st.speed * dt * 2 * Math.PI * 4) % (2 * Math.PI);
          break;
        }
      }
    }

    /* Mesures pour l'affichage */
    measure(el) {
      const st = el.st;
      if (!st || !st.wv) return { v: 0, i: 0, p: 0, vMean: 0, vRms: 0, iMean: 0, iRms: 0 };
      return { v: el.v, i: el.i, vMean: st.wv.mean(), vRms: st.wv.rms(), iMean: st.wi.mean(), iRms: st.wi.rms(), p: st.wp.mean() };
    }
  }

  /* ------------------------------------------------------------------
     Format des nombres avec préfixes SI
     ------------------------------------------------------------------ */
  const PREF = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  function fmt(x, unit, digits) {
    digits = digits || 3;
    if (!Number.isFinite(x)) return '—';
    if (x === 0) return '0 ' + unit;
    const ax = Math.abs(x);
    for (const [m, p] of PREF) if (ax >= m * 0.9995) { return +(x / m).toPrecision(digits) + ' ' + p + unit; }
    return (+(x / 1e-12).toPrecision(digits)) + ' p' + unit;
  }
  function parseSI(s) {
    if (typeof s === 'number') return s;
    s = String(s).trim().replace(',', '.').replace(/\s+/g, '');
    const m = s.match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)([GMkmuµnp]?)/i);
    if (!m) return NaN;
    const mult = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6, n: 1e-9, p: 1e-12 }[m[2]] || 1;
    return parseFloat(m[1]) * mult;
  }

  global.CT = { DEFS, CATS, LED_COLOR, terminals, key, Simulator, fmt, parseSI, prop };
  if (typeof module !== 'undefined') module.exports = global.CT;
})(typeof window !== 'undefined' ? window : globalThis);
