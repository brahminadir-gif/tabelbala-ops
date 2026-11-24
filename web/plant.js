/* =====================================================================
   CENTRALE TABELBALA — Moteur de conduite de centrale (réseau isolé)
   Îlots électriques, équation de balancement, régulateurs de vitesse
   (statisme) et de tension, synchronisation, protections, délestage,
   centrale PV (ensoleillement, nuages, bridage), gestion automatique.
   Code original — usage libre et gratuit.
   ===================================================================== */
(function (global) {
  'use strict';
  const F0 = 50, R = 0.04, TG = 0.3, SQ3 = Math.sqrt(3);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const STATE_LABEL = { arret: 'À l\'arrêt', lancement: 'Lancement', montee: 'Montée en vitesse', pret: 'Prêt au couplage', couple: 'En charge', decharge: 'Délestage du groupe', refroid: 'Refroidissement', declenche: 'Déclenché' };

  // Profil de charge journalier normalisé (0 = creux de nuit, 1 = pointe)
  const PROFIL_ETE = [0.30, 0.22, 0.15, 0.10, 0.06, 0.05, 0.10, 0.22, 0.35, 0.47, 0.57, 0.65, 0.72, 0.78, 0.82, 0.83, 0.80, 0.78, 0.80, 0.88, 0.97, 1.00, 0.85, 0.55];
  const PROFIL_HIVER = [0.20, 0.14, 0.10, 0.08, 0.08, 0.12, 0.25, 0.45, 0.42, 0.35, 0.30, 0.28, 0.28, 0.27, 0.27, 0.30, 0.38, 0.62, 0.90, 1.00, 0.92, 0.72, 0.50, 0.32];

  class Plant {
    constructor(cfgs) { this.cfgs = cfgs; }

    /* ------------------------- Initialisation ------------------------ */
    load(id, scen) {
      const c = JSON.parse(JSON.stringify(this.cfgs[id]));
      this.c = c; this.id = id; this.scen = scen || null;
      const init = (scen && scen.init) || { tod: 10 * 3600, saison: 'ete', mode: 'auto', on: id === 'tab1' ? ['Gr16', 'Gr15', 'Gr14'] : ['Gr05', 'Gr06'], vitesse: 1, meteo: 'clair' };
      this.t = 0; this.dt = 0.05;
      this.tod = init.tod; this.saison = init.saison || 'ete';
      this.mode = init.mode || 'auto';
      this.meteo = init.meteo || 'clair';
      this.chargeScale = init.charge || 1;
      this.minTech = 0.30; this.couvPV = 0.5; this.reserveMin = c.reserveMin;
      this.limiterDev = true;
      this.log = []; this.events = (scen && scen.events) ? scen.events.map((e) => Object.assign({ done: false }, e)) : [];
      this.busMap = {}; c.buses.forEach((b) => { this.busMap[b.id] = b; b.f = 0; b.V = 0; b.live = false; });
      c.branches.forEach((br) => { br.closed = br.closed !== false; br.I = 0; br.S = 0; br.P = 0; br.tI = 0; br.tII = 0; br.trip = ''; br.load = 0; });
      c.feeders.forEach((f) => {
        f.closed = !init.departsOuverts || f.aux; f.reason = ''; f.trip = ''; f.fault = false; f.cbFail = false; f.surcharge = 1;
        f.P = 0; f.Q = 0; f.I = 0; f.tI = 0; f.tII = 0; f.deadT = 0; f.cold = 1; f.noise = 0; f.shedT = 0;
      });
      if (init.departsOuverts) c.feeders.forEach((f) => { if (!f.aux) f.reason = 'manuel'; });
      c.gens.forEach((g) => {
        Object.assign(g, { st: 'arret', avail: true, damaged: false, cb: false, s: 0, sref: 1, V: 0, Vset: 1, exc: 0, Pm: 0, Pe: 0, Qe: 0, I: 0, timer: 0, reason: '', theta: 0, lowT: 0, revT: 0, ufT: 0, ofT: 0, ocT: 0, uvT: 0, hours: 0, startRamp: 0 });
      });
      const pv = c.pv;
      if (pv) Object.assign(pv, { closed: true, on: true, st: 'marche', P: 0, avail: 0, limit: init.pvLimite != null ? init.pvLimite : 100, cloud: 1, cloudTarget: 1, cloudUntil: 0, recT: 0, tripT: 0, reason: '', telemesure: init.telemesurePV !== false, nextCloud: 600 });
      this.bilan = { fmin: 99, fmax: 0, delest: 0, decl: 0, blackouts: 0, boT: 0, Eg: 0, Epv: 0, Ecurt: 0, Eload: 0, couplages: 0, faux: 0 };
      this.trend = { fine: [], coarse: [] }; this._trendAcc = 0; this._coarseAcc = 0;
      this._pmsAcc = 0; this._flowAcc = 0; this._lastReclose = -99; this._resLowT = 0; this._resHighT = 0;
      this.islands = []; this.dirty = true; this.blackout = false;
      // groupes en service au départ : équilibre à 50 Hz
      const on = c.gens.filter((g) => (init.on || []).includes(g.id));
      on.forEach((g) => { g.st = 'couple'; g.cb = true; g.s = 1; g.V = 1; g.exc = 1; });
      this.updatePV(0);
      this.recompute();
      const isl = this.islands.find((i) => i.gens.length);
      if (isl) {
        this.loads(0);
        const Pnet = this.islandLoad(isl).Pnet;
        const sumDev = isl.gens.reduce((a, g) => a + this.pmax(g), 0);
        isl.gens.forEach((g) => { const p = Pnet * this.pmax(g) / sumDev; g.Pm = g.Pe = p; g.sref = 1 + this.Rg() * p / g.Pn; });
        isl.f = F0;
      }
      this.addLog('info', 'Simulation : ' + c.nom + (scen ? ' — scénario « ' + scen.titre + ' »' : ''));
      return this;
    }

    pmax(g) { return this.limiterDev ? g.Pdev : g.Pn; }
    Rg() { return this.mode === 'auto' ? 0.015 : R; } // statisme effectif (auto : quasi isochrone)
    setMode(m) {
      if (m === this.mode) return;
      const Ro = this.Rg(); this.mode = m; const Rn = this.Rg();
      this.c.gens.forEach((g) => { if (g.cb) { const fpu = this.islOf[g.bus].f / F0; g.sref = fpu + (g.sref - fpu) * Rn / Ro; } });
      this.addLog('action', 'Mode de conduite : ' + (m === 'auto' ? 'AUTOMATIQUE' : 'MANUEL'));
    }
    gSc(g) { return g.Sn / (g.xd + (g.tp ? 0.06 * g.Sn / g.tp.Sn : 0.06)); } // puissance de court-circuit (kVA)
    gen(id) { return this.c.gens.find((g) => g.id === id); }
    feeder(id) { return this.c.feeders.find((f) => f.id === id); }
    branch(id) { return this.c.branches.find((b) => b.id === id); }
    clock(t) {
      t = t == null ? this.tod : t;
      const d = Math.floor(t / 86400), s = ((t % 86400) + 86400) % 86400;
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = Math.floor(s % 60);
      return (d > 0 ? 'J+' + d + ' ' : '') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
    }
    addLog(type, msg) { this.log.unshift({ h: this.clock(), type, msg }); if (this.log.length > 400) this.log.pop(); if (this.onLog) this.onLog(type, msg); }

    /* ------------------------ Topologie (îlots) ---------------------- */
    recompute() {
      const c = this.c, parent = {};
      const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
      c.buses.forEach((b) => { parent[b.id] = b.id; });
      c.branches.forEach((br) => { if (br.closed) { const ra = find(br.a), rb = find(br.b); if (ra !== rb) parent[ra] = rb; } });
      const map = {};
      c.buses.forEach((b) => { const r = find(b.id); (map[r] = map[r] || { buses: [], gens: [], feeders: [], pv: null, f: 0, V: 0, live: false, fault: false }).buses.push(b); });
      const isl = Object.values(map);
      const islOf = {}; isl.forEach((i) => i.buses.forEach((b) => { islOf[b.id] = i; }));
      c.gens.forEach((g) => { if (g.cb) islOf[g.bus].gens.push(g); });
      c.feeders.forEach((f) => { islOf[f.bus].feeders.push(f); });
      if (c.pv) islOf[c.pv.bus].pv = c.pv;
      isl.forEach((i) => {
        if (i.gens.length) {
          let hs = 0, hf = 0;
          i.gens.forEach((g) => { const w = 2 * g.H * g.Sn; hs += w; hf += w * g.s * F0; });
          i.f = hf / hs; i.live = true;
          i.V = i.gens.reduce((a, g) => a + g.V * g.Sn, 0) / i.gens.reduce((a, g) => a + g.Sn, 0);
        } else { i.f = 0; i.V = 0; i.live = false; }
      });
      this.islands = isl; this.islOf = islOf; this.dirty = false;
      this.updateBusState();
    }
    updateBusState() {
      this.islands.forEach((i) => i.buses.forEach((b) => { b.f = i.f; b.V = i.V; b.live = i.live; }));
    }

    /* ----------------------------- Charges --------------------------- */
    profile(tod) {
      const P = this.saison === 'hiver' ? PROFIL_HIVER : PROFIL_ETE;
      const h = ((tod / 3600) % 24 + 24) % 24, i = Math.floor(h), fr = h - i;
      return P[i] * (1 - fr) + P[(i + 1) % 24] * fr;
    }
    baseLoad(tod) {
      const ch = this.c.charge, k = this.saison === 'hiver' ? 0.6 : 1;
      return (ch.nuit + (ch.pointe - ch.nuit) * this.profile(tod)) * k * this.chargeScale;
    }
    loads(dt) {
      const base = this.baseLoad(this.tod);
      this.c.feeders.forEach((f) => {
        f.noise += (-f.noise * 0.02 + (Math.random() - 0.5) * 0.012) * Math.min(1, dt * 2);
        f.noise = clamp(f.noise, -0.05, 0.05);
        f.P0 = f.aux ? f.Pfix : base * f.part * (1 + f.noise) * f.surcharge;
      });
    }
    islandLoad(i) {
      let P = 0, Q = 0;
      const V = i.fault ? 0.2 : (i.V || 1), fpu = i.f ? i.f / F0 : 1;
      i.feeders.forEach((f) => {
        if (f.closed && i.live) {
          const p = f.P0 * Math.pow(V, 1.3) * (1 + 1.2 * (fpu - 1)) * f.cold;
          const q = p * Math.tan(Math.acos(f.cos)) * V;
          f.P = p; f.Q = q; P += p; Q += q;
        } else { f.P = 0; f.Q = 0; }
      });
      let Ppv = 0;
      if (i.pv && i.pv.on && i.pv.closed && i.live) Ppv = i.pv.P;
      return { Pload: P, Qload: Q, Ppv, Pnet: P * 1.015 - Ppv, Qnet: Q * 1.03 };
    }

    /* ------------------------- Centrale PV --------------------------- */
    updatePV(dt) {
      const pv = this.c.pv; if (!pv) return;
      const ete = this.saison !== 'hiver';
      const lever = ete ? 6.3 : 7.6, coucher = ete ? 19.6 : 17.9;
      const h = ((this.tod / 3600) % 24 + 24) % 24;
      const x = (h - lever) / (coucher - lever);
      const clear = x > 0 && x < 1 ? Math.pow(Math.sin(Math.PI * x), 1.25) : 0;
      // nuages
      if (this.meteo === 'nuages' && clear > 0.05) {
        pv.nextCloud -= dt;
        if (pv.nextCloud <= 0) { pv.cloudTarget = 0.15 + Math.random() * 0.45; pv.cloudUntil = this.t + 60 + Math.random() * 200; pv.nextCloud = 900 + Math.random() * 2400; }
      }
      if (pv.cloudUntil && this.t > pv.cloudUntil) { pv.cloudTarget = 1; pv.cloudUntil = 0; }
      pv.cloud += (pv.cloudTarget - pv.cloud) * Math.min(1, dt / 6);
      pv.avail = pv.Pc * 0.9 * (ete ? 1 : 0.82) * clear * pv.cloud;
      if (!dt) { pv.P = Math.min(pv.avail, pv.Pc * pv.limit / 100); return; }
      const isl = this.islOf && this.islOf[pv.bus];
      const live = isl && isl.live;
      // état onduleurs
      if (pv.st === 'marche') {
        if (!pv.closed || !live) { pv.st = 'attente'; pv.recT = 0; pv.P = 0; if (pv.closed && pv.avail > 1) this.addLog('alarme', 'PV : perte de tension réseau — onduleurs découplés'); }
        else {
          const f = isl.f, V = isl.fault ? 0.2 : isl.V;
          const bad = f < 47.5 || f > 51.5 || V < 0.8 || V > 1.15;
          pv.tripT = bad ? pv.tripT + dt : 0;
          if (pv.tripT > 0.25) {
            pv.st = 'attente'; pv.recT = 0; pv.P = 0; pv.tripT = 0;
            this.addLog('decl', 'PV : découplage des onduleurs (' + (V < 0.8 ? 'creux de tension' : f < 47.5 ? 'sous-fréquence' : f > 51.5 ? 'surfréquence' : 'surtension') + ')');
          } else {
            let target = Math.min(pv.avail, pv.Pc * pv.limit / 100);
            if (f > 50.2) target *= Math.max(0, 1 - 0.4 * (f - 50.2)); // réduction P(f)
            const up = pv.Pc * (pv.ramp ? 0.0033 : 0.5) * dt; // rampe après reconnexion : 20 %/min
            pv.P = target > pv.P ? Math.min(target, pv.P + up) : target;
            if (pv.ramp && pv.P >= target - 1) pv.ramp = false;
          }
        }
      } else if (pv.st === 'attente') {
        pv.P = 0;
        const ok = pv.closed && live && isl.f > 49.5 && isl.f < 50.5 && isl.V > 0.9 && !isl.fault;
        pv.recT = ok ? pv.recT + dt : 0;
        if (pv.recT >= 60) { pv.st = 'marche'; pv.ramp = true; if (pv.avail > 1) this.addLog('info', 'PV : reconnexion des onduleurs (rampe 20 %/min)'); }
      }
    }

    /* --------------------------- Commandes --------------------------- */
    start(g) {
      if (g.st !== 'arret') return 'Le groupe n\'est pas à l\'arrêt.';
      if (!g.avail || g.damaged) return 'Groupe indisponible.';
      g.st = 'lancement'; g.timer = 0; g.sref = 1; g.Vset = 1; this.addLog('action', g.id + ' : ordre de démarrage');
      return '';
    }
    stop(g) {
      if (g.st === 'couple') { g.st = 'decharge'; this.addLog('action', g.id + ' : ordre d\'arrêt — délestage progressif du groupe'); return ''; }
      if (['lancement', 'montee', 'pret'].includes(g.st)) { g.st = 'refroid'; g.timer = 0; this.addLog('action', g.id + ' : arrêt (refroidissement)'); return ''; }
      return 'Aucun arrêt possible dans cet état.';
    }
    emergency(g) { if (['arret', 'declenche'].includes(g.st)) return; this.trip(g, 'arrêt d\'urgence (opérateur)'); }
    acquit(g) { if (g.st === 'declenche') { g.st = 'arret'; g.reason = ''; this.addLog('action', g.id + ' : défaut acquitté'); } }
    decouple(g) {
      if (!g.cb) return;
      g.cb = false; g.st = 'pret'; this.dirty = true;
      this.addLog('action', g.id + ' : découplage' + (g.Pe > 0.1 * g.Pn ? ' en charge (' + Math.round(g.Pe) + ' kW rejetés)' : ''));
    }
    synchro(g) {
      const i = this.islOf[g.bus];
      if (!i || !i.live) return { dead: true };
      return { dead: false, df: g.s * F0 - i.f, dth: g.theta, dV: g.V - i.V, fb: i.f, Vb: i.V };
    }
    couple(g, force) {
      if (g.cb) return 'Déjà couplé.';
      if (g.st !== 'pret') return 'Le groupe doit être « prêt au couplage ».';
      const s = this.synchro(g);
      if (s.dead) {
        g.cb = true; g.st = 'couple'; g.coupledAt = this.t; this.dirty = true; this.bilan.couplages++;
        this.addLog('action', g.id + ' : couplage sur barre morte — ' + this.busMap[g.bus].nom);
        this.recompute(); return '';
      }
      const ok = Math.abs(s.df) < 0.25 && Math.abs(s.dth) < 12 && Math.abs(s.dV) < 0.06;
      if (!ok && !force) return 'Synchro-check : conditions non réunies (Δf ' + s.df.toFixed(2) + ' Hz, Δφ ' + Math.round(s.dth) + '°, ΔU ' + Math.round(s.dV * 100) + ' %).';
      g.cb = true; g.st = 'couple'; g.coupledAt = this.t; this.dirty = true; this.bilan.couplages++;
      if (Math.abs(s.dth) > 40) {
        this.bilan.faux++;
        this.addLog('decl', g.id + ' : FAUX COUPLAGE (Δφ ' + Math.round(s.dth) + '°) — choc mécanique, groupe à inspecter');
        this.recompute(); this.trip(g, 'faux couplage'); g.damaged = true;
        const i = this.islOf[g.bus]; if (i.live) i.f -= 0.6;
        return '';
      }
      if (Math.abs(s.dth) > 12 || Math.abs(s.df) > 0.25) this.addLog('alarme', g.id + ' : couplage brutal (Δφ ' + Math.round(s.dth) + '°, Δf ' + s.df.toFixed(2) + ' Hz)');
      else this.addLog('action', g.id + ' : couplé au réseau (Δφ ' + Math.round(s.dth) + '°)');
      this.recompute(); return '';
    }
    speed(g, d) { g.sref = clamp(g.sref + d * 0.002, 0.9, 1.1); }
    volt(g, d) { g.Vset = clamp(g.Vset + d * 0.01, 0.9, 1.1); }
    setFeeder(f, close) {
      if (close) {
        if (f.trip) return 'Protection non acquittée.';
        f.closed = true; f.reason = ''; f.noCap = false; this.addLog('action', f.nom + ' : fermeture');
      } else { f.closed = false; f.reason = 'manuel'; this.addLog('action', f.nom + ' : ouverture'); }
      return '';
    }
    acquitFeeder(f) { if (f.trip) { this.addLog('action', f.nom + ' : protection ' + f.trip + ' acquittée'); f.trip = ''; } }
    setBranch(br, close) {
      if (close && br.trip) return 'Protection non acquittée.';
      if (close && !br.closed) {
        const ia = this.islOf[br.a], ib = this.islOf[br.b];
        if (ia !== ib && ia.live && ib.live) {
          const df = Math.abs(ia.f - ib.f);
          if (df > 0.3) return 'Synchro-check : les deux jeux de barres ne sont pas synchrones (Δf ' + df.toFixed(2) + ' Hz).';
        }
      }
      br.closed = close; this.dirty = true;
      this.addLog('action', br.nom + ' : ' + (close ? 'fermeture' : 'ouverture'));
      return '';
    }
    acquitBranch(br) { if (br.trip) { this.addLog('action', br.nom + ' : protection acquittée'); br.trip = ''; } }
    nuage(facteur, duree) {
      const pv = this.c.pv; if (!pv) return;
      pv.cloudTarget = facteur; pv.cloudUntil = this.t + duree;
      this.addLog('info', 'Météo : passage nuageux sur la centrale PV');
    }

    trip(g, reason) {
      if (g.st === 'declenche') return;
      const wasCoupled = g.cb;
      g.cb = false; g.st = 'declenche'; g.reason = reason; this.dirty = true;
      this.bilan.decl++;
      this.addLog('decl', g.id + ' : DÉCLENCHEMENT — ' + reason + (wasCoupled ? ' (' + Math.round(g.Pe) + ' kW perdus)' : ''));
    }
    tripFeeder(f, reason, isShed) {
      if (!f.closed) return;
      f.closed = false;
      if (isShed) { f.reason = 'délestage'; this.bilan.delest++; this.addLog('decl', f.nom + ' : DÉLESTAGE — ' + reason); }
      else { f.reason = 'protection'; f.trip = reason; this.addLog('decl', f.nom + ' : DÉCLENCHEMENT protection ' + reason); }
      if (f.fault && !isShed) { /* défaut éliminé */ }
    }

    /* ------------------------------ Pas ------------------------------ */
    step() {
      const dt = this.dt; this.t += dt; this.tod += dt;
      if (this.dirty) this.recompute();
      this.runEvents();
      this.loads(dt);
      this.updatePV(dt);
      // machines non couplées
      this.c.gens.forEach((g) => { if (!g.cb) this.machine(g, dt); });
      // îlots
      const prevLive = this.islands.map((i) => i.live);
      this.islands.forEach((i) => this.island(i, dt));
      // phases (synchronoscope)
      this.c.gens.forEach((g) => {
        if (!g.cb) {
          const i = this.islOf[g.bus];
          if (i && i.live && g.s > 0.5) { g.theta += 360 * (g.s * F0 - i.f) * dt; g.theta = ((g.theta + 180) % 360 + 360) % 360 - 180; }
        } else g.theta = 0;
      });
      this.protections(dt);
      this._flowAcc += dt;
      if (this._flowAcc >= 0.1) { this.flows(); this.protArrivals(this._flowAcc); this._flowAcc = 0; }
      if (this.mode === 'auto') { this._pmsAcc += dt; if (this._pmsAcc >= 1) { this.pms(this._pmsAcc); this._pmsAcc = 0; } }
      this.feederCold(dt);
      this.updateBusState();
      this.accounting(dt, prevLive);
    }

    machine(g, dt) {
      const Pn = g.Pn, HS = 2 * g.H * g.Sn;
      switch (g.st) {
        case 'arret': case 'declenche':
          g.Pm = 0; g.s = Math.max(0, g.s - dt / 12); g.exc = Math.max(0, g.exc - dt); g.V = g.exc * g.Vset * g.s; g.Pe = 0; g.Qe = 0; g.I = 0; return;
        case 'lancement':
          g.timer += dt; g.s = Math.min(0.25, g.s + dt * 0.1); g.V = 0;
          if (g.timer > 3) { g.st = 'montee'; g.timer = 0; g.startRamp = 0.3; }
          return;
        case 'montee':
          g.startRamp = Math.min(1, g.startRamp + dt / 10);
          g.sref = Math.max(g.sref, 0); break;
        case 'refroid':
          g.timer += dt; if (g.timer > 60) { g.st = 'arret'; this.addLog('info', g.id + ' : arrêt complet'); }
          break;
      }
      const sr = g.st === 'montee' ? Math.min(g.sref, g.startRamp) : g.sref;
      const Pref = clamp(Pn * (sr - g.s) / R, -0.10 * Pn, this.pmax(g) * 1.05);
      g.Pm += (Pref - g.Pm) * Math.min(1, dt / TG);
      const friction = 0.015 * Pn * g.s;
      g.s = Math.max(0, g.s + (g.Pm - friction) / HS * dt);
      if (g.s > 0.85) g.exc = Math.min(1, g.exc + dt / 3);
      g.V = g.exc * g.Vset * Math.min(1, g.s);
      g.Pe = 0; g.Qe = 0; g.I = 0;
      if (g.st === 'montee' && g.s > 0.98 && g.V > 0.95) { g.st = 'pret'; this.addLog('info', g.id + ' : prêt au couplage'); }
      if (g.s > 1.15) this.trip(g, 'survitesse');
    }

    island(i, dt) {
      if (!i.gens.length) {
        if (i.live) i.live = false;
        i.f = 0; i.V = 0; i.feeders.forEach((f) => { f.P = 0; f.Q = 0; f.I = 0; }); return;
      }
      i.live = true;
      i.fault = i.feeders.some((f) => f.fault && f.closed);
      const L = this.islandLoad(i);
      i.Pload = L.Pload; i.Ppv = L.Ppv;
      let HS = 0, Pm = 0, Sn = 0, Vs = 0;
      i.gens.forEach((g) => { HS += 2 * g.H * g.Sn; Pm += g.Pm; Sn += g.Sn; Vs += g.Vset * g.Sn; });
      const imb = Pm - L.Pnet;
      i.f = clamp(i.f + F0 * imb / HS * dt, 30, 60);
      const fpu = i.f / F0;
      // tension et réactif
      const Vavg = Vs / Sn;
      i.V = i.fault ? 0.2 : clamp(Vavg - 0.06 * L.Qnet / Sn, 0.5, 1.2) * Math.min(1, fpu);
      // secondaire (gestion auto) et régulateurs
      const auto = this.mode === 'auto';
      let sumPe = 0, sumDev = 0;
      i.gens.forEach((g) => { sumPe += g.Pe; sumDev += this.pmax(g); });
      const avgLoad = sumDev ? sumPe / sumDev : 0;
      i.gens.forEach((g) => {
        g.Pe = g.Pm - (2 * g.H * g.Sn / HS) * imb;
        g.s = fpu;
        if (g.st === 'decharge') {
          g.sref -= dt * 0.004;
          if (g.Pe < 0.05 * g.Pn) {
            g.cb = false; g.st = 'refroid'; g.timer = 0; this.dirty = true;
            this.addLog('action', g.id + ' : découplé à vide — refroidissement 60 s');
          }
        } else if (auto) {
          g.sref += dt * (0.25 * this.Rg() / R * (1 - fpu) + 0.03 * this.Rg() * (avgLoad - g.Pe / this.pmax(g)) * this.pmax(g) / g.Pn);
        }
        const Pref = clamp(g.Pn * (g.sref - fpu) / this.Rg(), -0.10 * g.Pn, this.pmax(g) * 1.05);
        g.Pm += (Pref - g.Pm) * Math.min(1, dt / TG);
        g.Qe = L.Qnet * g.Sn / Sn + 4 * (g.Vset - Vavg) * g.Sn;
        g.V = i.V;
        const S = Math.hypot(g.Pe, g.Qe);
        g.I = i.fault ? g.Sn / g.xd / (SQ3 * g.kV) * 0.7 : S / (SQ3 * g.kV * Math.max(0.2, i.V));
        g.hours += dt / 3600;
      });
      // courant des départs (A, côté 30 kV)
      const If = i.fault ? i.gens.reduce((a, g) => a + this.gSc(g), 0) / (SQ3 * 30) + (i.pv && i.pv.P > 0 ? 1.2 * i.pv.P / (SQ3 * 30) : 0) : 0;
      i.Ifault = If;
      i.feeders.forEach((f) => {
        const kV = this.busMap[f.bus].kV;
        f.I = f.closed ? (f.fault ? If * 30 / kV : Math.hypot(f.P, f.Q) / (SQ3 * kV * Math.max(0.2, i.V))) : 0;
      });
    }

    /* --------------------------- Protections ------------------------- */
    protections(dt) {
      const c = this.c;
      // groupes
      c.gens.forEach((g) => {
        if (!g.cb) return;
        const i = this.islOf[g.bus];
        g.revT = g.Pe < -0.05 * g.Pn ? g.revT + dt : 0;
        if (g.revT > 3) { this.trip(g, 'retour de puissance (' + Math.round(g.Pe) + ' kW)'); return; }
        g.ufT = i.f < 47.5 ? g.ufT + dt : 0; if (g.ufT > 2) { this.trip(g, 'sous-fréquence (' + i.f.toFixed(1) + ' Hz)'); return; }
        g.ofT = i.f > 53 ? g.ofT + dt : 0; if (g.ofT > 3 || i.f > 57.5) { this.trip(g, 'surfréquence (' + i.f.toFixed(1) + ' Hz)'); return; }
        const In = g.Sn / (SQ3 * g.kV);
        g.ocT = g.I > 1.6 * In ? g.ocT + dt : 0; if (g.ocT > 1.5) { this.trip(g, 'surintensité (' + Math.round(g.I) + ' A)'); return; }
        g.uvT = i.V < 0.75 && !i.fault ? g.uvT + dt : 0; if (g.uvT > 4) { this.trip(g, 'sous-tension'); return; }
        const load = g.Pe / this.pmax(g);
        g.lowT = (load < this.minTech && load > -0.08) ? g.lowT + dt : 0;
        if (g.lowT > 600 && !g.lowAlarm) { g.lowAlarm = true; this.addLog('alarme', g.id + ' : marche prolongée à faible charge (< ' + Math.round(this.minTech * 100) + ' %) — risque d\'encrassement'); }
        if (g.lowT === 0) g.lowAlarm = false;
        if (load > 1.0 && !g.ovAlarm) { g.ovAlarm = true; this.addLog('alarme', g.id + ' : à pleine puissance développable'); }
        if (load < 0.95) g.ovAlarm = false;
      });
      // délestage fréquencemétrique + protections départs
      const SEUILS = { 1: 49.0, 2: 48.6, 3: 48.2 };
      this.islands.forEach((i) => {
        if (!i.live) return;
        i.feeders.forEach((f) => {
          if (!f.closed) { f.tI = 0; f.tII = 0; f.shedT = 0; return; }
          if (f.stage && i.f < SEUILS[f.stage]) { f.shedT += dt; if (f.shedT > 0.5) this.tripFeeder(f, 'f = ' + i.f.toFixed(2) + ' Hz (seuil ' + SEUILS[f.stage].toFixed(1) + ' Hz)', true); }
          else f.shedT = 0;
          if (!f.prot) return;
          f.tII = f.I > f.prot.Iss ? f.tII + dt : 0;
          f.tI = f.I > f.prot.Is ? f.tI + dt : 0;
          if (!f.cbFail) {
            if (f.tII >= f.prot.tss) { this.tripFeeder(f, 'I>> (' + Math.round(f.I) + ' A)'); f.fault = false; }
            else if (f.tI >= f.prot.ts) { this.tripFeeder(f, 'I> (' + Math.round(f.I) + ' A)'); f.fault = false; }
          } else if ((f.tII >= f.prot.tss || f.tI >= f.prot.ts) && !f.failLogged) { f.failLogged = true; this.addLog('alarme', f.nom + ' : ordre de déclenchement émis — DISJONCTEUR DÉFAILLANT'); }
        });
      });
      if (this.dirty) this.recompute();
    }

    protArrivals(dt) {
      this.c.branches.forEach((br) => {
        if (!br.prot || !br.closed) { br.tI = 0; br.tII = 0; return; }
        br.tII = br.I > br.prot.Iss ? br.tII + dt : 0;
        br.tI = br.I > br.prot.Is ? br.tI + dt : 0;
        let r = '';
        if (br.tII >= br.prot.tss) r = 'I>> (' + Math.round(br.I) + ' A)'; else if (br.tI >= br.prot.ts) r = 'I> (' + Math.round(br.I) + ' A)';
        if (r) {
          br.closed = false; br.trip = r; this.dirty = true;
          this.addLog('decl', br.nom + ' : DÉCLENCHEMENT protection ' + r);
          this.c.feeders.forEach((f) => { if (f.fault && f.cbFail) { /* défaut isolé par l'amont */ } });
        }
      });
      if (this.dirty) { this.recompute(); this.c.feeders.forEach((f) => { if (f.fault && !this.islOf[f.bus].live) { f.fault = false; f.failLogged = false; } }); }
    }

    /* ------------------- Transits (affichage, protections) ----------- */
    flows() {
      const c = this.c;
      c.branches.forEach((br) => { br.P = 0; br.Q = 0; br.S = 0; br.I = 0; br.load = 0; });
      this.islands.forEach((i) => {
        if (!i.live || i.buses.length < 2) return;
        const ids = i.buses.map((b) => b.id), n = ids.length, ix = {}; ids.forEach((id, k) => { ix[id] = k; });
        const brs = c.branches.filter((br) => br.closed && ix[br.a] !== undefined && ix[br.b] !== undefined);
        const xOf = (br) => br.type === 'tr' ? 0.06 * 1000 / br.Sn : 1e-3;
        const B = Array.from({ length: n }, () => new Float64Array(n));
        brs.forEach((br) => { const a = ix[br.a], b = ix[br.b], y = 1 / xOf(br); B[a][a] += y; B[b][b] += y; B[a][b] -= y; B[b][a] -= y; });
        const solve = (inj) => {
          const m = n - 1, A = Array.from({ length: m }, (_, r) => Float64Array.from(B[r + 1].slice(1))), rhs = Float64Array.from(inj.slice(1));
          for (let k = 0; k < m; k++) {
            let p = k; for (let r = k + 1; r < m; r++) if (Math.abs(A[r][k]) > Math.abs(A[p][k])) p = r;
            [A[k], A[p]] = [A[p], A[k]]; [rhs[k], rhs[p]] = [rhs[p], rhs[k]];
            const d = A[k][k] || 1e-12;
            for (let r = k + 1; r < m; r++) { const fct = A[r][k] / d; if (!fct) continue; for (let j = k; j < m; j++) A[r][j] -= fct * A[k][j]; rhs[r] -= fct * rhs[k]; }
          }
          const th = new Float64Array(n);
          for (let k = m - 1; k >= 0; k--) { let s = rhs[k]; for (let j = k + 1; j < m; j++) s -= A[k][j] * th[j + 1]; th[k + 1] = s / (A[k][k] || 1e-12); }
          return th;
        };
        const Pi = new Float64Array(n), Qi = new Float64Array(n), Fi = new Float64Array(n);
        i.gens.forEach((g) => { Pi[ix[g.bus]] += g.Pe; Qi[ix[g.bus]] += g.Qe; Fi[ix[g.bus]] += this.gSc(g) / (SQ3 * 30); });
        i.feeders.forEach((f) => { Pi[ix[f.bus]] -= f.P; Qi[ix[f.bus]] -= f.Q; });
        if (i.pv && i.pv.on && i.pv.closed) { Pi[ix[i.pv.bus]] += i.pv.P; if (i.fault && i.pv.P > 0) Fi[ix[i.pv.bus]] += 1.2 * i.pv.P / (SQ3 * 30); }
        const thP = solve(Pi), thQ = solve(Qi);
        let thF = null;
        if (i.fault) {
          const ff = i.feeders.find((f) => f.fault && f.closed); let tot = 0; for (let k = 0; k < n; k++) tot += Fi[k];
          Fi[ix[ff.bus]] -= tot; thF = solve(Fi);
        }
        brs.forEach((br) => {
          const a = ix[br.a], b = ix[br.b], x = xOf(br);
          br.P = (thP[a] - thP[b]) / x; br.Q = (thQ[a] - thQ[b]) / x;
          br.S = Math.hypot(br.P, br.Q);
          const kV = this.busMap[br.a].kV;
          br.I = thF ? Math.abs((thF[a] - thF[b]) / x) * 30 / kV : br.S / (SQ3 * kV * Math.max(0.2, i.V));
          if (br.type === 'tr') br.load = br.S / br.Sn;
        });
      });
    }

    /* ------------------------ Gestion automatique -------------------- */
    reserve(i) {
      if (!i || !i.live) return 0;
      return i.gens.reduce((a, g) => a + (g.st === 'couple' ? Math.max(0, this.pmax(g) - g.Pe) : 0), 0);
    }
    mainIsland() {
      let best = null, bp = -1;
      this.islands.forEach((i) => { const p = i.feeders.reduce((a, f) => a + (f.aux ? 0 : 1), 0) + i.gens.length * 10; if (p > bp) { bp = p; best = i; } });
      return best;
    }
    pms(dt) {
      const c = this.c, pv = c.pv;
      const live = this.islands.filter((i) => i.live);
      // 0. réarmement des groupes déclenchés pour cause réseau (pas de défaut machine)
      c.gens.forEach((g) => {
        if (g.st === 'declenche' && !g.damaged && /général|fréquence|tension|retour de puissance/.test(g.reason)) {
          g.ackT = (g.ackT || 0) + dt;
          if (g.ackT > 20) { g.ackT = 0; g.st = 'arret'; this.addLog('info', 'Gestion auto : ' + g.id + ' réarmé (déclenchement d\'origine réseau)'); g.reason = ''; }
        }
      });
      // 1. black-out : ouverture des départs et démarrage
      if (!live.length) {
        c.feeders.forEach((f) => { if (f.closed && !f.aux) { f.closed = false; f.reason = 'black-out'; } });
        if (!this._boLogged) { this._boLogged = true; this.addLog('info', 'Gestion auto : ouverture des départs, démarrage des groupes'); }
        const starting = c.gens.filter((g) => ['lancement', 'montee', 'pret'].includes(g.st)).length;
        if (starting < 2) { const g = this.nextGen(); if (g) this.start(g); }
      } else this._boLogged = false;
      // 2. groupes prêts : couplage automatique (barre morte ou synchronisation)
      c.gens.forEach((g) => {
        if (g.st !== 'pret' || g.cb || g.manual) return;
        const s = this.synchro(g);
        if (s.dead) { if (!this.islOf[g.bus].gens.length) { this.couple(g); } return; }
        g.sref = s.fb / F0 + 0.002;
        if (Math.abs(s.dth) < 8 && s.df > -0.05 && s.df < 0.25 && Math.abs(s.dV) < 0.05) this.couple(g);
      });
      const isl = this.mainIsland();
      if (!isl || !isl.live) return;
      // 3. réserve tournante
      const Ppv = pv && pv.on ? pv.P : 0;
      const need = this.reserveMin + this.couvPV * Ppv;
      const res = this.reserve(isl);
      const starting = c.gens.some((g) => ['lancement', 'montee', 'pret'].includes(g.st));
      this._resLowT = res < need ? this._resLowT + dt : 0;
      if ((this._resLowT > 15 || (isl.f < 49.6 && res < need)) && !starting) {
        const g = this.nextGen(); if (g) { this.addLog('info', 'Gestion auto : réserve insuffisante (' + Math.round(res) + ' / ' + Math.round(need) + ' kW) — démarrage ' + g.id); this.start(g); this._resLowT = 0; }
      }
      const coupled = isl.gens.filter((g) => g.st === 'couple');
      const last = this.lastGen(coupled);
      if (last && coupled.length > 1 && res - this.pmax(last) > need + 400 && !starting && this.t - (last.coupledAt || -1e9) > 1800) this._resHighT += dt; else this._resHighT = 0;
      if (this._resHighT > 900 && last) { this.addLog('info', 'Gestion auto : réserve excédentaire — arrêt ' + last.id); this.stop(last); this._resHighT = 0; }
      // 4. limitation PV pour le minimum technique
      if (pv && pv.on) {
        const minLoad = Math.min(...coupled.map((g) => g.Pe / this.pmax(g)), 9);
        if (minLoad < this.minTech + 0.02 && pv.P > 1) { pv.limit = Math.max(0, Math.min(pv.limit, pv.P / pv.Pc * 100) - 2 * dt); pv.autoLim = true; }
        else if (minLoad > this.minTech + 0.10 && pv.limit < 100) { pv.limit = Math.min(100, pv.limit + 1 * dt); }
      }
      // 5. refermeture des départs délestés / reprise après black-out
      if (isl.f > 49.8 && isl.V > 0.92 && this.t - this._lastReclose > 10 && !starting) {
        const cands = isl.feeders.filter((f) => !f.closed && !f.trip && (f.reason === 'délestage' || f.reason === 'black-out')).sort((a, b) => b.stage - a.stage);
        const dev = isl.gens.reduce((a, g) => a + this.pmax(g), 0);
        const estOf = (f) => this.baseLoad(this.tod) * f.part * (f.reason === 'black-out' ? 1.3 : 1.1);
        const ok = cands.find((f) => res > estOf(f) * 1.1 && estOf(f) < 0.55 * dev);
        if (ok) { ok.closed = true; ok.reason = ''; ok.noCap = false; this._lastReclose = this.t; this.addLog('action', 'Gestion auto : refermeture ' + ok.nom); }
        else if (cands.length && !c.gens.some((g) => ['lancement', 'montee', 'pret'].includes(g.st))) {
          const cand = cands[0], g = this.nextGen();
          if (g) { this.start(g); this.addLog('info', 'Gestion auto : démarrage ' + g.id + ' pour reprendre ' + cand.nom); }
          else if (!cand.noCap) { cand.noCap = true; this.addLog('alarme', 'Gestion auto : puissance disponible insuffisante pour reprendre ' + cand.nom + ' — intervention de l\'opérateur'); }
        }
      }
    }
    nextGen() {
      for (const id of this.c.ordre) { const g = this.gen(id); if (g && g.st === 'arret' && g.avail && !g.damaged) return g; }
      return null;
    }
    lastGen(list) {
      const o = this.c.ordre; let best = null, bi = -1;
      list.forEach((g) => { const k = o.indexOf(g.id); if (k > bi) { bi = k; best = g; } });
      return best;
    }

    /* ----------------------- Événements scénario --------------------- */
    runEvents() {
      this.events.forEach((e) => {
        if (e.done || this.t < e.at) return;
        e.done = true;
        switch (e.action) {
          case 'trip': { const g = this.gen(e.gen); if (g && g.cb) this.trip(g, e.motif || 'défaut'); break; }
          case 'blackout':
            this.addLog('decl', 'DÉCLENCHEMENT GÉNÉRAL — perte de tous les groupes');
            this.c.gens.forEach((g) => { if (g.cb || ['lancement', 'montee', 'pret'].includes(g.st)) this.trip(g, 'déclenchement général'); });
            break;
          case 'nuage': this.nuage(e.facteur, e.duree); break;
          case 'ouvrir': { const f = this.feeder(e.feeder); if (f && f.closed) { f.closed = false; f.reason = 'protection'; f.trip = e.motif || 'défaut'; this.addLog('decl', f.nom + ' : DÉCLENCHEMENT — ' + (e.motif || 'défaut')); } break; }
          case 'defaut': { const f = this.feeder(e.feeder); if (f && f.closed) { f.fault = true; this.addLog('decl', f.nom + ' : COURT-CIRCUIT en ligne'); } break; }
        }
      });
    }

    feederCold(dt) {
      this.c.feeders.forEach((f) => {
        const live = f.closed && this.islOf[f.bus] && this.islOf[f.bus].live;
        if (!live) f.deadT += dt;
        else {
          if (f.deadT > 60 && !f.aux) { f.cold = 1.3; this.addLog('info', f.nom + ' : remise sous tension — appel de charge à froid'); }
          f.deadT = 0;
        }
        f.cold += (1 - f.cold) * Math.min(1, dt / 90);
      });
    }

    accounting(dt, prevLive) {
      const B = this.bilan, isl = this.islands;
      const anyLive = isl.some((i) => i.live);
      const hadGens = this.c.gens.some((g) => g.cb);
      if (!anyLive) {
        if (!this.blackout && (this.t > 1)) { this.blackout = true; B.blackouts++; this.addLog('decl', 'BLACK-OUT — ' + this.c.court + ' hors tension'); }
        B.boT += dt;
      } else if (this.blackout) { this.blackout = false; this.addLog('info', 'Retour de la tension sur ' + this.c.court); }
      isl.forEach((i) => { if (i.live && i.gens.length) { B.fmin = Math.min(B.fmin, i.f); B.fmax = Math.max(B.fmax, i.f); } });
      const h = dt / 3600;
      const Pg = this.c.gens.reduce((a, g) => a + (g.cb ? Math.max(0, g.Pe) : 0), 0);
      const pv = this.c.pv; const Ppv = pv && pv.on ? pv.P : 0;
      B.Eg += Pg * h; B.Epv += Ppv * h; B.Eload += this.c.feeders.reduce((a, f) => a + f.P, 0) * h;
      if (pv && pv.st === 'marche' && pv.closed) B.Ecurt += Math.max(0, pv.avail - pv.P) * h;
      // tendances
      this._trendAcc += dt; this._coarseAcc += dt;
      if (this._trendAcc >= 1) {
        this._trendAcc = 0;
        const m = this.mainIsland();
        const pt = { t: this.tod, f: m && m.live ? m.f : 0, Pg, Ppv, Pc: this.c.feeders.reduce((a, f) => a + f.P, 0), res: this.reserve(m) };
        this.trend.fine.push(pt); if (this.trend.fine.length > 7200) this.trend.fine.shift();
        if (this._coarseAcc >= 60) { this._coarseAcc = 0; this.trend.coarse.push(pt); if (this.trend.coarse.length > 1440 * 3) this.trend.coarse.shift(); }
      }
    }

    /* ------------------------ Synthèse affichage --------------------- */
    summary() {
      const m = this.mainIsland(), pv = this.c.pv;
      const Pg = this.c.gens.reduce((a, g) => a + (g.cb ? g.Pe : 0), 0);
      const Pc = this.c.feeders.reduce((a, f) => a + f.P, 0);
      const Ppv = pv && pv.on ? pv.P : 0;
      const coupled = this.c.gens.filter((g) => g.cb);
      return {
        f: m && m.live ? m.f : 0, V: m && m.live ? m.V : 0, live: !!(m && m.live), Pg, Pc, Ppv, pvAvail: pv ? pv.avail : 0,
        res: this.reserve(m), need: this.reserveMin + this.couvPV * Ppv, nCoupled: coupled.length, nAvail: this.c.gens.filter((g) => g.avail && !g.damaged).length,
        devOnline: coupled.reduce((a, g) => a + this.pmax(g), 0)
      };
    }
  }
  Plant.STATE_LABEL = STATE_LABEL;
  Plant.F0 = F0;
  global.CTPlant = Plant;
  if (typeof module !== 'undefined') module.exports = Plant;
})(typeof window !== 'undefined' ? window : globalThis);
