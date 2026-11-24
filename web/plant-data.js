/* =====================================================================
   CENTRALE TABELBALA — Données des centrales (synoptiques de conduite)
   Sources : schéma unifilaire Tabelbala 1 (20/08/2024), fiche technique
   (parc au 31/12/2025), puissances communiquées par le chef de service.
   Toutes les valeurs sont modifiables dans le logiciel.
   ===================================================================== */
(function () {
  'use strict';
  // Protections des départs et arrivées (schéma unifilaire Tabelbala 1)
  const PROT_DEP = { Is: 50, ts: 0.4, Iss: 100, tss: 0.1 };
  const PROT_ARR = { Is: 200, ts: 0.9, Iss: 480, tss: 0.7 };

  const G = (o) => Object.assign({ H: 1.0, xd: 0.15, cos: 0.8 }, o);

  window.CT_PLANTS = {
    tab1: {
      id: 'tab1', nom: 'Centrale Tabelbala 1', court: 'Tabelbala 1',
      W: 1500, Hh: 790,
      buses: [
        { id: 'A30', nom: 'JdB 30 kV – A', kV: 30, x1: 40, x2: 330, y: 330 },
        { id: 'B30', nom: 'JdB 30 kV – B', kV: 30, x1: 390, x2: 730, y: 330 },
        { id: 'C30', nom: 'JdB 30 kV – C', kV: 30, x1: 810, x2: 1200, y: 330 },
        { id: 'SB', nom: 'Module B SADEG', kV: 30, x1: 560, x2: 740, y: 190 },
        { id: 'SA', nom: 'Module A SADEG', kV: 30, x1: 810, x2: 1010, y: 190 },
        { id: 'BT1', nom: 'JdB 400 V – 1', kV: 0.4, x1: 590, x2: 850, y: 600 },
        { id: 'BT2', nom: 'JdB 400 V – 2', kV: 0.4, x1: 880, x2: 1480, y: 600 }
      ],
      branches: [
        { id: 'CPL_AB', nom: 'Couplage JdB A – B', type: 'cb', a: 'A30', b: 'B30', closed: true, h: { y: 330, x1: 330, x2: 390 } },
        { id: 'INTER', nom: 'Interconnexion JdB B – C', type: 'cb', a: 'B30', b: 'C30', closed: true, h: { y: 330, x1: 730, x2: 810 } },
        { id: 'CPL_S', nom: 'Couplage SADEG A – B', type: 'cb', a: 'SB', b: 'SA', closed: false, h: { y: 190, x1: 740, x2: 810 } },
        { id: 'ARR_B', nom: 'Arrivée Module B', type: 'cb', a: 'B30', b: 'SB', closed: true, v: { x: 680, y1: 190, y2: 330 }, prot: PROT_ARR, tc: '200/5 A' },
        { id: 'ARR_A', nom: 'Arrivée Module A', type: 'cb', a: 'C30', b: 'SA', closed: true, v: { x: 860, y1: 190, y2: 330 }, prot: PROT_ARR, tc: '200/5 A' },
        { id: 'TP03', nom: 'TP 03', type: 'tr', a: 'B30', b: 'BT1', Sn: 2000, ratio: '30 / 0,4 kV', closed: true, v: { x: 700, y1: 330, y2: 600 } },
        { id: 'TP01', nom: 'TP 01', type: 'tr', a: 'C30', b: 'BT2', Sn: 2000, ratio: '30 / 0,4 kV', closed: true, v: { x: 910, y1: 330, y2: 600 } },
        { id: 'TP02', nom: 'TP 02', type: 'tr', a: 'C30', b: 'BT2', Sn: 2000, ratio: '30 / 0,4 kV', closed: true, v: { x: 1010, y1: 330, y2: 600 } }
      ],
      gens: [
        G({ id: 'Gr16', marque: 'GE', modele: 'GE V16 – 16V228', serie: 'n° 40709', kV: 5.5, Sn: 3625, Pn: 2500, Pdev: 1200, H: 1.3, bus: 'A30', tp: { nom: 'TP Gr16', Sn: 3500, ratio: '5,5 / 30 kV' }, x: 200, y: 560, rpm: 1000 }),
        G({ id: 'Gr15', marque: 'GE', modele: 'GE V12 – 12V228', serie: 'n° 050814', kV: 5.5, Sn: 2770, Pn: 2000, Pdev: 1500, H: 1.2, bus: 'A30', tp: { nom: 'TP Gr15', Sn: 2890, ratio: '5,5 / 30 kV' }, x: 290, y: 560, rpm: 1000 }),
        G({ id: 'Gr14', marque: 'GE', modele: 'GE V12 – 12V228', serie: 'n° GA 2500 004 0614', kV: 5.5, Sn: 2770, Pn: 2000, Pdev: 1500, H: 1.2, bus: 'B30', tp: { nom: 'TP Gr14', Sn: 2890, ratio: '5,5 / 30 kV' }, x: 440, y: 560, rpm: 1000 }),
        G({ id: 'Gr12', marque: 'GE', modele: 'GE V8 – 8V228', serie: 'n° 121013', kV: 5.5, Sn: 1875, Pn: 1000, Pdev: 800, H: 1.1, bus: 'B30', tp: { nom: 'TP Gr12', Sn: 1750, ratio: '5,5 / 30 kV' }, x: 530, y: 560, rpm: 1000 }),
        G({ id: 'Gr17', marque: 'CAT', modele: 'CAT 4BZ – 3412', serie: 'n° 10313', kV: 0.4, Sn: 900, Pn: 400, Pdev: 400, H: 0.7, bus: 'BT1', x: 640, y: 700, rpm: 1500 }),
        G({ id: 'Gr20', marque: 'MTU', modele: 'MTU V12 – 12V1600', serie: 'n° 360213', kV: 0.4, Sn: 650, Pn: 500, Pdev: 400, H: 0.6, bus: 'BT1', x: 790, y: 700, rpm: 1500, note: 'Groupe figurant sur le schéma unifilaire (non cité dans la liste communiquée)' }),
        G({ id: 'Gr22', marque: 'CAT', modele: 'CAT 4BZ – 3412', serie: 'n° 10506', kV: 0.4, Sn: 900, Pn: 400, Pdev: 300, H: 0.7, bus: 'C30', tp: { nom: 'TP Gr22', Sn: 1000, ratio: '0,4 / 30 kV' }, x: 1140, y: 500, rpm: 1500 }),
        G({ id: 'Gr1', marque: 'CAT', modele: 'CAT C18 (STH)', serie: 'n° 02074', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 930, y: 700, rpm: 1500 }),
        G({ id: 'Gr2', marque: 'CAT', modele: 'CAT C18 (STH)', serie: 'n° 02039', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 1020, y: 700, rpm: 1500 }),
        G({ id: 'Gr3', marque: 'CAT', modele: 'CAT C18 (STH)', serie: 'n° 02060', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 1110, y: 700, rpm: 1500 }),
        G({ id: 'Gr4', marque: 'CAT', modele: 'CAT C18 (STH)', serie: 'n° 02000', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 1200, y: 700, rpm: 1500 }),
        G({ id: 'Gr5', marque: 'CAT', modele: 'CAT C18 (STH-ELM)', serie: 'n° B01041', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 1290, y: 700, rpm: 1500 }),
        G({ id: 'Gr6', marque: 'CAT', modele: 'CAT C18 (STH)', serie: 'n° 02094', kV: 0.4, Sn: 560, Pn: 400, Pdev: 300, H: 0.6, bus: 'BT2', x: 1380, y: 700, rpm: 1500 })
      ],
      feeders: [
        { id: 'CHEAIA', nom: 'Départ Cheaia', bus: 'A30', x: 80, part: 0.25, cos: 0.85, stage: 1, prot: PROT_DEP, tc: '200/5 A' },
        { id: 'MAKHLOUF', nom: 'Départ Makhlouf', bus: 'SB', x: 610, part: 0.35, cos: 0.85, stage: 2, prot: PROT_DEP, tc: '200/5 A' },
        { id: 'VILLE', nom: 'Départ Ville', bus: 'SA', x: 940, part: 0.40, cos: 0.85, stage: 3, prot: PROT_DEP, tc: '200/5 A' },
        { id: 'TSA', nom: 'Auxiliaires (TSA)', bus: 'BT2', x: 1455, aux: true, Pfix: 60, cos: 0.8, stage: 0 }
      ],
      pv: { id: 'PV', nom: 'Centrale PV', Pc: 2000, bus: 'A30', x: 125, y: 560 },
      charge: { nuit: 2000, pointe: 4500 },
      ordre: ['Gr16', 'Gr15', 'Gr14', 'Gr12', 'Gr22', 'Gr17', 'Gr20', 'Gr1', 'Gr2', 'Gr3', 'Gr4', 'Gr5', 'Gr6'],
      reserveMin: 600
    },

    tab2: {
      id: 'tab2', nom: 'Centrale Tabelbala 2', court: 'Tabelbala 2',
      W: 1500, Hh: 700,
      buses: [{ id: 'J30', nom: 'JdB 30 kV – Tabelbala 2', kV: 30, x1: 60, x2: 1440, y: 330 }],
      branches: [],
      gens: [
        G({ id: 'Gr05', marque: 'GE', modele: 'GE V16 – 16V228', serie: 'n° 110309', kV: 11, Sn: 3625, Pn: 2500, Pdev: 1500, H: 1.3, bus: 'J30', tp: { nom: 'TP Gr05', Sn: 3500, ratio: '11 / 30 kV' }, x: 170, y: 560, rpm: 1000 }),
        G({ id: 'Gr06', marque: 'GE', modele: 'GE V16 – 16V228', serie: 'n° 60709', kV: 5.5, Sn: 3625, Pn: 2500, Pdev: 1500, H: 1.3, bus: 'J30', tp: { nom: 'TP Gr06', Sn: 3500, ratio: '5,5 / 30 kV' }, x: 400, y: 560, rpm: 1000 }),
        G({ id: 'Gr01', marque: 'MTU', modele: 'MTU V16 – 16V2000', serie: 'n° ZYSC14000892', kV: 0.4, Sn: 783, Pn: 400, Pdev: 400, H: 0.6, bus: 'J30', tp: { nom: 'TP Gr01', Sn: 800, ratio: '0,4 / 30 kV' }, x: 680, y: 560, rpm: 1500 }),
        G({ id: 'Gr02', marque: 'MTU', modele: 'MTU V16 – 16V2000', serie: 'n° ZYSC14000896', kV: 0.4, Sn: 783, Pn: 400, Pdev: 400, H: 0.6, bus: 'J30', tp: { nom: 'TP Gr02', Sn: 800, ratio: '0,4 / 30 kV' }, x: 820, y: 560, rpm: 1500 }),
        G({ id: 'Gr03', marque: 'MTU', modele: 'MTU V16 – 16V2000', serie: 'n° ZYSC14000907', kV: 0.4, Sn: 783, Pn: 400, Pdev: 400, H: 0.6, bus: 'J30', tp: { nom: 'TP Gr03', Sn: 800, ratio: '0,4 / 30 kV' }, x: 960, y: 560, rpm: 1500 }),
        G({ id: 'Gr04', marque: 'MTU', modele: 'MTU V16 – 16V2000', serie: 'n° ZYSC14000887', kV: 0.4, Sn: 783, Pn: 400, Pdev: 400, H: 0.6, bus: 'J30', tp: { nom: 'TP Gr04', Sn: 800, ratio: '0,4 / 30 kV' }, x: 1100, y: 560, rpm: 1500 })
      ],
      feeders: [
        { id: 'VILLE2', nom: 'Départ Ville', bus: 'J30', x: 300, part: 0.55, cos: 0.85, stage: 2, prot: PROT_DEP, tc: '50/1 A' },
        { id: 'MAKHLOUF2', nom: 'Départ Makhlouf', bus: 'J30', x: 560, part: 0.45, cos: 0.85, stage: 1, prot: PROT_DEP, tc: '50/1 A' },
        { id: 'TSA2', nom: 'Auxiliaires (TP 250 kVA)', bus: 'J30', x: 1300, aux: true, Pfix: 60, cos: 0.8, stage: 0 }
      ],
      pv: null,
      charge: { nuit: 1300, pointe: 3000 },
      ordre: ['Gr05', 'Gr06', 'Gr01', 'Gr02', 'Gr03', 'Gr04'],
      reserveMin: 400
    }
  };

  /* -------------------- Scénarios de conduite -------------------- */
  // events : { at (s après le début), action, ... }
  window.CT_PLANT_SCEN = [
    {
      id: 'couplage', centrale: 'tab1', titre: 'Démarrage et couplage manuel d\'un groupe',
      init: { tod: 8 * 3600, saison: 'ete', mode: 'manu', on: ['Gr16', 'Gr14'], vitesse: 1, meteo: 'clair' },
      consignes: [
        'Mode MANUEL. Gr16 et Gr14 sont en charge. Sélectionnez le groupe Gr15 et cliquez « Démarrer ».',
        'Attendez l\'état « Prêt au couplage » (vitesse et tension nominales).',
        'Observez le synchronoscope : réglez la vitesse (+ / −) pour une rotation lente dans le sens « rapide ».',
        'Cliquez « Coupler » quand l\'aiguille approche de midi (écart < 12°, Δf < 0,25 Hz, ΔU < 6 %).',
        'Faites prendre la charge à Gr15 avec « Vitesse + » et équilibrez les trois groupes.'
      ]
    },
    {
      id: 'journee', centrale: 'tab1', titre: 'Répartition de charge sur une journée d\'été (accéléré)',
      init: { tod: 5 * 3600, saison: 'ete', mode: 'auto', on: ['Gr16', 'Gr14'], vitesse: 60, meteo: 'nuages' },
      consignes: [
        'Journée accélérée (1 minute = 1 heure). La gestion automatique démarre et arrête les groupes.',
        'Observez la montée du PV le matin, les passages nuageux et la pointe du soir.',
        'Suivez la réserve tournante : elle doit couvrir la réserve minimale + 50 % de la production PV.',
        'Passez en MANUEL à tout moment pour conduire vous-même la centrale.',
        'Consultez le bilan : énergie groupes / PV, gasoil estimé, délestages.'
      ]
    },
    {
      id: 'perte', centrale: 'tab1', titre: 'Déclenchement du plus gros groupe en pointe',
      init: { tod: 21 * 3600, saison: 'ete', mode: 'manu', on: ['Gr16', 'Gr15', 'Gr14', 'Gr12'], vitesse: 1, meteo: 'clair' },
      events: [{ at: 20, action: 'trip', gen: 'Gr15', motif: 'défaut moteur (pression d\'huile)' }],
      consignes: [
        'Pointe du soir, mode MANUEL. Dans 20 s, le groupe Gr15 va déclencher en pleine charge.',
        'Observez la chute de fréquence et le délestage fréquencemétrique des départs.',
        'Démarrez et couplez des groupes de réserve pour rétablir la puissance.',
        'Refermez ensuite les départs délestés un par un, en surveillant la fréquence.'
      ]
    },
    {
      id: 'blackout', centrale: 'tab1', titre: 'Black-out et reprise de la centrale',
      init: { tod: 20 * 3600, saison: 'ete', mode: 'manu', on: ['Gr16', 'Gr15', 'Gr14'], vitesse: 1, meteo: 'clair' },
      events: [{ at: 10, action: 'blackout' }],
      consignes: [
        'Dans 10 s : déclenchement général (black-out).',
        'Procédure : 1) ouvrez tous les départs, 2) démarrez un groupe, 3) couplez-le sur barre morte.',
        '4) Démarrez et couplez les autres groupes (synchronisation), 5) refermez les départs un par un.',
        'Attention à la reprise de charge à froid : un départ refermé appelle davantage au début.',
        'Variante : passez en AUTO pour voir la reprise automatique.'
      ]
    },
    {
      id: 'nuage', centrale: 'tab1', titre: 'Passage nuageux sur la centrale PV',
      init: { tod: 12.5 * 3600, saison: 'ete', mode: 'manu', on: ['Gr16', 'Gr14'], vitesse: 1, meteo: 'clair' },
      events: [{ at: 25, action: 'nuage', facteur: 0.12, duree: 150 }],
      consignes: [
        'Midi, forte production PV, deux groupes en service, mode MANUEL.',
        'Dans 25 s, un nuage réduit la production PV de près de 90 % en quelques secondes.',
        'Les groupes doivent reprendre la puissance perdue : surveillez fréquence et réserve.',
        'Question : la réserve tournante était-elle suffisante ? Rejouez en AUTO pour comparer.'
      ]
    },
    {
      id: 'minimum', centrale: 'tab1', titre: 'Pénétration PV excessive : charge minimale des groupes',
      init: { tod: 11 * 3600, saison: 'hiver', mode: 'manu', on: ['Gr16', 'Gr15', 'Gr14'], vitesse: 1, meteo: 'clair', pvLimite: 100 },
      consignes: [
        'Hiver, faible charge, fort ensoleillement, mode MANUEL, PV sans limitation.',
        'Les groupes descendent sous leur minimum technique (30 %) : alarme « marche à faible charge ».',
        'Solutions : limiter la production PV (bridage) et/ou arrêter un groupe.',
        'Vérifiez que la réserve tournante reste suffisante après votre action.'
      ]
    },
    {
      id: 'retour', centrale: 'tab1', titre: 'Retour de puissance sur un groupe',
      init: { tod: 12 * 3600, saison: 'hiver', mode: 'manu', on: ['Gr16'], vitesse: 1, meteo: 'clair', pvLimite: 100, charge: 1.0 },
      events: [{ at: 30, action: 'ouvrir', feeder: 'VILLE', motif: 'déclenchement en ligne (défaut réseau)' }],
      consignes: [
        'Un seul groupe (Gr16) et la centrale PV alimentent un réseau faiblement chargé.',
        'Dans 30 s, le départ Ville déclenche : la charge chute brutalement.',
        'Le PV produit alors plus que la charge : le groupe est entraîné (puissance inverse).',
        'La protection retour de puissance déclenche le groupe : le PV seul ne tient pas le réseau.',
        'Rejouez en anticipant : limitez le PV avant l\'événement pour garder le groupe chargé.'
      ]
    },
    {
      id: 'cc', centrale: 'tab1', titre: 'Court-circuit sur le départ Ville et sélectivité',
      init: { tod: 18 * 3600, saison: 'ete', mode: 'auto', on: ['Gr16', 'Gr15', 'Gr14'], vitesse: 1, meteo: 'clair' },
      events: [{ at: 15, action: 'defaut', feeder: 'VILLE' }],
      consignes: [
        'Dans 15 s : court-circuit sur le départ Ville (30 kV).',
        'Le départ élimine le défaut par I>> (100 A, 0,1 s) : les autres départs restent sous tension.',
        'Variante : sélectionnez le départ Ville, activez « Défaillance disjoncteur », puis injectez un défaut.',
        'L\'arrivée Module A (I>> 480 A, 0,7 s) secourt alors le départ : sélectivité chronométrique.',
        'Après élimination, acquittez la protection et refermez le départ.'
      ]
    },
    {
      id: 'telemesure', centrale: 'tab1', titre: 'Conduite sans télémesure PV',
      init: { tod: 13 * 3600, saison: 'ete', mode: 'manu', on: ['Gr16', 'Gr15'], vitesse: 1, meteo: 'nuages', telemesurePV: false },
      consignes: [
        'La puissance injectée par la centrale PV n\'est pas mesurée (situation réelle d\'exploitation).',
        'Les groupes ne voient que la charge nette : consommation − PV.',
        'Estimez le PV injecté : somme des départs − production des groupes.',
        'Conservez une réserve tournante suffisante malgré les passages nuageux.',
        'Rétablissez la télémesure (fiche PV) pour vérifier votre estimation.'
      ]
    },
    {
      id: 't2demarrage', centrale: 'tab2', titre: 'Tabelbala 2 : mise en service et couplage des groupes',
      init: { tod: 6 * 3600, saison: 'ete', mode: 'manu', on: [], vitesse: 1, meteo: 'clair', departsOuverts: true },
      consignes: [
        'Centrale à l\'arrêt, départs ouverts.',
        'Démarrez Gr05 (GE V16) et couplez-le sur barre morte.',
        'Démarrez un MTU, synchronisez-le et couplez-le.',
        'Refermez le départ Ville puis le départ Makhlouf, en surveillant fréquence et charge des groupes.'
      ]
    },
    {
      id: 't2perte', centrale: 'tab2', titre: 'Tabelbala 2 : déclenchement d\'un GE V16',
      init: { tod: 21 * 3600, saison: 'ete', mode: 'auto', on: ['Gr05', 'Gr06', 'Gr01'], vitesse: 1, meteo: 'clair' },
      events: [{ at: 20, action: 'trip', gen: 'Gr06', motif: 'survitesse' }],
      consignes: [
        'Pointe du soir, mode AUTO. Dans 20 s, Gr06 déclenche.',
        'Observez le délestage, puis la gestion automatique : démarrage des MTU de réserve et refermeture des départs.'
      ]
    }
  ];
})();
