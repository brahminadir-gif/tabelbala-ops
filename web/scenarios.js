/* CENTRALE TABELBALA — Scénarios de formation (circuits d'exemple originaux)
   Format d'un élément : [type, x1, y1, x2, y2, nom, propriétés]          */
window.CT_SCENARIOS = [
  {
    id: 'ohm', titre: '1. Loi d\'Ohm en courant continu',
    consignes: [
      'L\'interrupteur S1 est fermé : lisez le courant sur A1 et la tension sur V1.',
      'Vérifiez la relation U = R × I (24 V / 100 Ω = 0,24 A).',
      'Sélectionnez R1 et changez sa valeur (ex. 47 Ω) : observez la variation du courant.',
      'Ouvrez S1 d\'un clic : le courant s\'annule.'
    ],
    vitesse: 1, fenetre: 0.1,
    elements: [
      ['battery', 2, 10, 2, 4, 'U1', { U: 24 }],
      ['switch', 2, 4, 6, 4, 'S1', { ferme: true }],
      ['ammeter', 6, 4, 10, 4, 'A1', {}],
      ['wire', 10, 4, 14, 4],
      ['resistor', 14, 4, 14, 10, 'R1', { R: 100 }],
      ['wire', 14, 10, 2, 10],
      ['wire', 14, 4, 18, 4], ['voltmeter', 18, 4, 18, 10, 'V1', {}], ['wire', 18, 10, 14, 10],
      ['ground', 2, 10, 2, 12]
    ],
    scope: [['R1', 'i']]
  },
  {
    id: 'rc', titre: '2. Charge et décharge d\'un condensateur',
    consignes: [
      'Constante de temps τ = R × C = 1 kΩ × 1000 µF = 1 s.',
      'Fermez S1 : le condensateur C1 se charge (63 % de 12 V au bout de τ).',
      'Ouvrez S1 puis fermez S2 : C1 se décharge dans R2.',
      'Suivez la tension de C1 et le courant de R1 sur l\'oscilloscope.'
    ],
    vitesse: 1, fenetre: 5,
    elements: [
      ['battery', 2, 10, 2, 4, 'U1', { U: 12 }],
      ['switch', 2, 4, 6, 4, 'S1', { ferme: false }],
      ['resistor', 6, 4, 12, 4, 'R1', { R: 1000 }],
      ['capacitor', 12, 4, 12, 10, 'C1', { C: 1000e-6 }],
      ['wire', 12, 10, 2, 10],
      ['wire', 12, 4, 18, 4], ['switch', 18, 4, 18, 7, 'S2', { ferme: false }], ['resistor', 18, 7, 18, 10, 'R2', { R: 1000 }], ['wire', 18, 10, 12, 10],
      ['wire', 18, 4, 24, 4], ['voltmeter', 24, 4, 24, 10, 'V1', { mode: 'continu' }], ['wire', 24, 10, 18, 10],
      ['ground', 2, 10, 2, 12]
    ],
    scope: [['C1', 'v'], ['R1', 'i']]
  },
  {
    id: 'moteur', titre: '3. Démarrage d\'un moteur par contacteur (marche / arrêt)',
    consignes: [
      'À gauche : circuit de commande 24 V. À droite : circuit de puissance 230 V.',
      'Appuyez sur S1 « Marche » (maintenez le clic) : la bobine KM1 est alimentée, le moteur démarre.',
      'Relâchez S1 : le contact d\'auto-maintien KM1 garde le contacteur fermé.',
      'Appuyez sur S0 « Arrêt » : KM1 retombe, le moteur s\'arrête.',
      'Défaut : sélectionnez M1, cliquez « Court-circuit » et observez le déclenchement de Q1.'
    ],
    vitesse: 1, fenetre: 0.2,
    elements: [
      ['battery', 0, 16, 0, 2, 'U1', { U: 24 }],
      ['wire', 0, 2, 4, 2],
      ['pushNF', 4, 2, 8, 2, 'S0', {}],
      ['pushNO', 8, 2, 12, 2, 'S1', {}],
      ['wire', 12, 2, 16, 2],
      ['wire', 8, 2, 8, -2], ['contactNO', 8, -2, 12, -2, 'KM1', {}], ['wire', 12, -2, 12, 2],
      ['wire', 16, 2, 16, 6], ['coil', 16, 6, 16, 12, 'KM1', { Un: 24, R: 240 }], ['wire', 16, 12, 16, 16],
      ['wire', 16, 16, 0, 16],
      ['wire', 16, 2, 22, 2], ['wire', 22, 2, 22, 6], ['lamp', 22, 6, 22, 12, 'H1', { Un: 24, P: 2 }], ['wire', 22, 12, 22, 16], ['wire', 22, 16, 16, 16],
      ['ground', 0, 16, 0, 18],
      ['acsource', 32, 16, 32, 2, 'U2', { U: 230 }],
      ['wire', 32, 2, 36, 2],
      ['breaker', 36, 2, 40, 2, 'Q1', { In: 16, Im: 10 }],
      ['contactNO', 40, 2, 44, 2, 'KM1', {}],
      ['ammeter', 44, 2, 48, 2, 'A1', {}],
      ['wire', 48, 2, 48, 6], ['motor', 48, 6, 48, 12, 'M1', { Un: 230, P: 1500, cosphi: 0.8 }], ['wire', 48, 12, 48, 16],
      ['wire', 48, 16, 32, 16],
      ['ground', 32, 16, 32, 18]
    ],
    scope: [['M1', 'i'], ['KM1', 'v']]
  },
  {
    id: 'groupe', titre: '4. Groupe électrogène, jeu de barres et sélectivité',
    consignes: [
      'Le groupe GE1 alimente le jeu de barres par le disjoncteur général Q1 (63 A, retardé 0,2 s).',
      'Trois départs protégés : Q2 (éclairage H1), Q3 (moteur M1), Q4 (charge H2).',
      'Cliquez sur le point de défaut DF1 : court-circuit sur le départ Q4.',
      'Seul Q4 déclenche (magnétique instantané) : c\'est la sélectivité. Les autres départs restent alimentés.',
      'Cliquez sur DF1 pour supprimer le défaut, puis sur Q4 pour le réarmer.',
      'Surcharge : passez H2 à 5000 W et observez le déclenchement thermique de Q4 (quelques secondes).'
    ],
    vitesse: 1, fenetre: 0.2,
    elements: [
      ['generator', 0, 14, 0, 2, 'GE1', { U: 230, Rint: 0.05, marche: true }],
      ['wire', 0, 2, 4, 2],
      ['breaker', 4, 2, 8, 2, 'Q1', { In: 63, Im: 10, tm: 0.2 }],
      ['ammeter', 8, 2, 12, 2, 'A1', {}],
      ['wire', 12, 2, 20, 2], ['wire', 20, 2, 30, 2], ['wire', 30, 2, 40, 2],
      ['breaker', 20, 2, 20, 6, 'Q2', { In: 10, Im: 10 }], ['lamp', 20, 6, 20, 10, 'H1', { Un: 230, P: 1000 }], ['wire', 20, 10, 20, 14],
      ['breaker', 30, 2, 30, 6, 'Q3', { In: 16, Im: 10 }], ['motor', 30, 6, 30, 10, 'M1', { Un: 230, P: 2200, cosphi: 0.8 }], ['wire', 30, 10, 30, 14],
      ['breaker', 40, 2, 40, 6, 'Q4', { In: 16, Im: 10 }], ['lamp', 40, 6, 40, 10, 'H2', { Un: 230, P: 2000 }], ['wire', 40, 10, 40, 14],
      ['wire', 40, 6, 46, 6], ['fault', 46, 6, 46, 10, 'DF1', { Rd: 0.01 }], ['wire', 46, 10, 40, 10],
      ['wire', 40, 14, 30, 14], ['wire', 30, 14, 20, 14], ['wire', 20, 14, 12, 14], ['wire', 12, 14, 0, 14],
      ['voltmeter', 12, 2, 12, 14, 'V1', { mode: 'alternatif' }],
      ['ground', 0, 14, 0, 16]
    ],
    scope: [['A1', 'i'], ['V1', 'v']]
  },
  {
    id: 'redresseur', titre: '5. Redresseur double alternance (pont de Graëtz) et filtrage',
    consignes: [
      'La source alternative 12 V est redressée par le pont D1 à D4.',
      'S1 fermé : le condensateur C1 filtre la tension (V1 ≈ 15 V continu).',
      'Ouvrez S1 : observez la tension redressée non filtrée sur l\'oscilloscope.',
      'Mettez une diode en coupure (défaut) : le pont passe en simple alternance.'
    ],
    vitesse: 0.1, fenetre: 0.1,
    elements: [
      ['acsource', -6, 14, -6, -2, 'U1', { U: 12 }],
      ['wire', -6, -2, 6, -2], ['wire', 6, -2, 6, 2],
      ['wire', -6, 14, 6, 14], ['wire', 6, 14, 6, 10],
      ['diode', 0, 2, 6, 2, 'D3', {}], ['diode', 6, 2, 12, 2, 'D1', {}],
      ['diode', 0, 10, 6, 10, 'D4', {}], ['diode', 6, 10, 12, 10, 'D2', {}],
      ['wire', 0, 2, 0, 10], ['wire', 12, 2, 12, 10],
      ['wire', 12, 2, 18, 2],
      ['switch', 18, 2, 18, 6, 'S1', { ferme: true }], ['capacitor', 18, 6, 18, 12, 'C1', { C: 2200e-6 }], ['wire', 18, 12, 18, 18],
      ['wire', 18, 2, 24, 2], ['wire', 24, 2, 24, 6], ['resistor', 24, 6, 24, 12, 'R1', { R: 100 }], ['wire', 24, 12, 24, 18],
      ['wire', 24, 2, 30, 2], ['wire', 30, 2, 30, 6], ['voltmeter', 30, 6, 30, 12, 'V1', { mode: 'continu' }], ['wire', 30, 12, 30, 18],
      ['wire', 0, 10, 0, 18], ['wire', 0, 18, 18, 18], ['wire', 18, 18, 24, 18], ['wire', 24, 18, 30, 18],
      ['ground', 0, 18, 0, 20]
    ],
    scope: [['R1', 'v'], ['U1', 'v']]
  },
  {
    id: 'transistor', titre: '6. Transistor en commutation',
    consignes: [
      'S1 ouvert : pas de courant de base, le transistor T1 est bloqué, la LED est éteinte.',
      'Fermez S1 : le courant de base (≈ 1,1 mA) sature T1, la LED s\'allume (≈ 21 mA).',
      'Lisez la tension collecteur-émetteur sur V1 (≈ 0,1 V en saturation).',
      'Remplacez R1 par 1 MΩ : T1 fonctionne en régime linéaire (Ic ≈ β × Ib).'
    ],
    vitesse: 1, fenetre: 0.1,
    elements: [
      ['battery', 0, 14, 0, 2, 'U1', { U: 12 }],
      ['wire', 0, 2, 6, 2], ['wire', 6, 2, 14, 2],
      ['resistor', 14, 2, 14, 6, 'R2', { R: 470 }],
      ['led', 14, 6, 14, 10, 'D1', { couleur: 'rouge' }],
      ['npn', 14, 10, 14, 14, 'T1', { beta: 100 }],
      ['switch', 6, 2, 6, 6, 'S1', { ferme: false }], ['wire', 6, 6, 6, 12], ['resistor', 6, 12, 12, 12, 'R1', { R: 10000 }],
      ['wire', 14, 14, 0, 14],
      ['wire', 14, 10, 21, 10], ['voltmeter', 21, 10, 21, 14, 'V1', { mode: 'continu' }], ['wire', 21, 14, 14, 14],
      ['ground', 0, 14, 0, 16]
    ],
    scope: [['R2', 'i']]
  },
  {
    id: 'tempo', titre: '7. Relais temporisé (temporisation au travail)',
    consignes: [
      'Fermez S1 : la bobine KT1 est alimentée, mais son contact ne se ferme qu\'après 3 s.',
      'Pendant la temporisation, le voyant H2 (contact NF) reste allumé.',
      'Au bout de 3 s : H1 s\'allume et H2 s\'éteint.',
      'Ouvrez S1 : retour immédiat à l\'état repos. Modifiez la temporisation de KT1.'
    ],
    vitesse: 1, fenetre: 10,
    elements: [
      ['battery', 0, 10, 0, 2, 'U1', { U: 24 }],
      ['wire', 0, 2, 4, 2], ['switch', 4, 2, 8, 2, 'S1', { ferme: false }], ['wire', 8, 2, 12, 2],
      ['coil', 12, 2, 12, 10, 'KT1', { Un: 24, R: 240, tempo: 3 }], ['wire', 12, 10, 0, 10],
      ['wire', 4, 2, 4, -4], ['wire', 4, -4, 18, -4],
      ['contactNO', 18, -4, 22, -4, 'KT1', {}], ['wire', 22, -4, 26, -4], ['wire', 26, -4, 26, 0],
      ['lamp', 26, 0, 26, 6, 'H1', { Un: 24, P: 5 }], ['wire', 26, 6, 26, 10], ['wire', 26, 10, 12, 10],
      ['wire', 18, -4, 18, -8], ['contactNF', 18, -8, 22, -8, 'KT1', {}], ['wire', 22, -8, 32, -8], ['wire', 32, -8, 32, 0],
      ['lamp', 32, 0, 32, 6, 'H2', { Un: 24, P: 5 }], ['wire', 32, 6, 32, 10], ['wire', 32, 10, 26, 10],
      ['ground', 0, 10, 0, 12]
    ],
    scope: [['H1', 'v'], ['H2', 'v']]
  },
  {
    id: 'cosphi', titre: '8. Compensation du facteur de puissance',
    consignes: [
      'Le moteur M1 (1500 W, cos φ = 0,8) absorbe environ 8,2 A sur la ligne (A1).',
      'Fermez S1 : la batterie de condensateurs C1 (68 µF) fournit l\'énergie réactive.',
      'Le courant de ligne baisse à environ 6,5 A pour la même puissance active.',
      'Comparez sur l\'oscilloscope le courant de ligne avant et après compensation.'
    ],
    vitesse: 1, fenetre: 0.06,
    elements: [
      ['acsource', 0, 12, 0, 2, 'U1', { U: 230 }],
      ['wire', 0, 2, 4, 2], ['ammeter', 4, 2, 8, 2, 'A1', {}], ['wire', 8, 2, 14, 2],
      ['wire', 14, 2, 14, 4], ['motor', 14, 4, 14, 10, 'M1', { Un: 230, P: 1500, cosphi: 0.8 }], ['wire', 14, 10, 14, 12],
      ['wire', 14, 12, 0, 12],
      ['wire', 14, 2, 22, 2], ['switch', 22, 2, 22, 6, 'S1', { ferme: false }], ['capacitor', 22, 6, 22, 12, 'C1', { C: 68e-6 }], ['wire', 22, 12, 14, 12],
      ['ground', 0, 12, 0, 14]
    ],
    scope: [['A1', 'i'], ['U1', 'v']]
  }
];
