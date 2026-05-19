// ============================================================
// BASE DE DONNÉES STATIQUE — CENTRALE TABELBALA
// Sonelgaz PE / DRPO / Unité Béchar / Service Tabelbala
// ============================================================

export const PERSONNEL = [
  // Direction
  { id: 'p001', nom: 'BRAHMI',         prenom: 'Nadir',          role: 'Chef de Centrale',   categorie: 'direction',    equipe: null,  disponible: true },
  // Maintenance
  { id: 'p002', nom: 'FEDLAOUI',       prenom: 'Mhamed',         role: 'Chef Maintenance',   categorie: 'maintenance',  equipe: null,  disponible: true },
  // Chefs d'équipe
  { id: 'p003', nom: 'ZEKRAOUI',       prenom: 'Ahmed',          role: "Chef d'Équipe A",    categorie: 'chef_equipe',  equipe: 'A',   disponible: true },
  { id: 'p004', nom: 'NESSIRI',        prenom: 'Elaid',          role: "Chef d'Équipe B",    categorie: 'chef_equipe',  equipe: 'B',   disponible: true },
  { id: 'p005', nom: 'FEDLAOUI',       prenom: 'Abderrahmane',   role: "Chef d'Équipe C",    categorie: 'chef_equipe',  equipe: 'C',   disponible: true },
  // Techniciens
  { id: 'p006', nom: 'MERZAK',         prenom: 'Brahim',         role: 'Technicien',         categorie: 'technicien',   equipe: 'A',   disponible: true },
  { id: 'p007', nom: 'CHIKHAOUI',      prenom: 'Mohamed',        role: 'Technicien',         categorie: 'technicien',   equipe: 'B',   disponible: true },
  { id: 'p008', nom: 'HAMIDI',         prenom: 'Zakaria',        role: 'Technicien',         categorie: 'technicien',   equipe: 'C',   disponible: true },
  // Agents polyvalents
  { id: 'p009', nom: 'TOUHAMI',        prenom: 'Mejdoub',        role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'A',   disponible: true },
  { id: 'p010', nom: 'BOUAMEUR',       prenom: 'Mounir',         role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'A',   disponible: true },
  { id: 'p011', nom: 'OULEDBENSAID',   prenom: 'Slimane',        role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'B',   disponible: true },
  { id: 'p012', nom: 'REZOUGUI',       prenom: 'Brahim',         role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'B',   disponible: true },
  { id: 'p013', nom: 'REZOUGUI',       prenom: 'Mostafa',        role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'C',   disponible: true },
  { id: 'p014', nom: 'MAACHE',         prenom: 'Hemza',          role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'C',   disponible: true },
  { id: 'p015', nom: 'FELKAT',         prenom: 'Kadour',         role: 'Agent Polyvalent',   categorie: 'agent',        equipe: 'C',   disponible: true },
  // HSE
  { id: 'p016', nom: 'BOUDOUAYA',      prenom: 'Belkacem',       role: 'Agent HSE',          categorie: 'hse',          equipe: null,  disponible: true },
  { id: 'p017', nom: 'YAHIAOUI',       prenom: 'Mebrouk',        role: 'Agent HSE',          categorie: 'hse',          equipe: null,  disponible: true },
  { id: 'p018', nom: 'YAHIAOUI',       prenom: 'Mohamed',        role: 'Agent HSE',          categorie: 'hse',          equipe: null,  disponible: true },
];

export const EQUIPES = [
  { id: 'A', label: 'Équipe A', chef: 'p003', affectation: 'Groupes G01–G06 (Cat C18 STH)', couleur: 'blue' },
  { id: 'B', label: 'Équipe B', chef: 'p004', affectation: 'Groupes GE (V8 / V12 / V16)', couleur: 'green' },
  { id: 'C', label: 'Équipe C', chef: 'p005', affectation: 'Infrastructures HT / Skid / Locaux', couleur: 'purple' },
];

export const EQUIPEMENTS = [
  // ─── Groupes Caterpillar C18 STH ───
  { id: 'e001', nom: 'G01 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  { id: 'e002', nom: 'G02 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  { id: 'e003', nom: 'G03 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  { id: 'e004', nom: 'G04 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  { id: 'e005', nom: 'G05 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  { id: 'e006', nom: 'G06 — Caterpillar C18 STH', type: 'Groupe électrogène', groupe: 'CAT_C18', equipe_ref: 'A' },
  // ─── Autres groupes GE ───
  { id: 'e007', nom: 'Groupe 12 — GE V8',              type: 'Groupe électrogène', groupe: 'GE', equipe_ref: 'B' },
  { id: 'e008', nom: 'Groupe 14 — GE V12',             type: 'Groupe électrogène', groupe: 'GE', equipe_ref: 'B' },
  { id: 'e009', nom: 'Groupe 15 — GE V12',             type: 'Groupe électrogène', groupe: 'GE', equipe_ref: 'B' },
  { id: 'e010', nom: 'Groupe 16 — GE V16',             type: 'Groupe électrogène', groupe: 'GE', equipe_ref: 'B' },
  { id: 'e011', nom: 'Groupe 17 — Caterpillar 3412 4BZ', type: 'Groupe électrogène', groupe: 'CAT_3412', equipe_ref: 'B' },
  { id: 'e012', nom: 'Groupe 22 — Caterpillar 3412 4BZ', type: 'Groupe électrogène', groupe: 'CAT_3412', equipe_ref: 'B' },
  // ─── Installations HT ───
  { id: 'e013', nom: 'Poste HT ABB',             type: 'Poste haute tension', groupe: 'HT', equipe_ref: 'C' },
  { id: 'e014', nom: 'Poste HT Schneider',       type: 'Poste haute tension', groupe: 'HT', equipe_ref: 'C' },
  // ─── Locaux / Installations ───
  { id: 'e015', nom: 'Local dépotage',           type: 'Installation', groupe: 'LOCAL', equipe_ref: 'C' },
  { id: 'e016', nom: "Local traitement d'eau",   type: 'Installation', groupe: 'LOCAL', equipe_ref: 'C' },
  { id: 'e017', nom: 'Skid anti-incendie',       type: 'Sécurité', groupe: 'SECU', equipe_ref: 'C' },
  // ─── Zones générales ───
  { id: 'e018', nom: 'Zone 01', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'A' },
  { id: 'e019', nom: 'Zone 02', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'A' },
  { id: 'e020', nom: 'Zone 03', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'A' },
  { id: 'e021', nom: 'Zone 04', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'B' },
  { id: 'e022', nom: 'Zone 05', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'B' },
  { id: 'e023', nom: 'Zone 06', type: 'Zone générale', groupe: 'ZONE', equipe_ref: 'C' },
  { id: 'e024', nom: 'Locaux administratifs', type: 'Zone générale', groupe: 'ZONE', equipe_ref: null },
  { id: 'e025', nom: 'Atelier',                type: 'Zone générale', groupe: 'ZONE', equipe_ref: null },
  { id: 'e026', nom: 'Voiries',                type: 'Zone générale', groupe: 'ZONE', equipe_ref: null },
  // ─── Véhicules / Engins ───
  { id: 'e027', nom: 'Véhicule de service',      type: 'Véhicule', groupe: 'VEHICULE', equipe_ref: null },
  { id: 'e028', nom: 'Clark (chariot élévateur)',type: 'Engin', groupe: 'VEHICULE', equipe_ref: null },
];

export const TACHES_QUOTIDIENNES = [
  { id: 'tq001', titre: 'Inspection groupes G01–G06',           description: 'Inspection visuelle et fonctionnelle — Caterpillar C18 STH',              categorie: 'Inspection',   equipe: 'A', responsable: 'Chef Équipe A + Technicien A', equipements: ['e001','e002','e003','e004','e005','e006'] },
  { id: 'tq002', titre: 'Inspection groupes GE (V8/V12/V16)',   description: 'Inspection groupes 12, 14, 15, 16 et Caterpillar 3412',                    categorie: 'Inspection',   equipe: 'B', responsable: 'Chef Équipe B + Technicien B', equipements: ['e007','e008','e009','e010','e011','e012'] },
  { id: 'tq003', titre: 'Vérification niveaux (huile/eau/gasoil)', description: 'Contrôle des niveaux sur tous les groupes en service',                  categorie: 'Contrôle',     equipe: 'A', responsable: 'Techniciens A & B',          equipements: ['e001','e002','e003','e004','e005','e006','e007','e008','e009','e010','e011','e012'] },
  { id: 'tq004', titre: 'Vérification skid anti-incendie',      description: 'Contrôle pression, têtes sprinkler, extincteurs, vannes',                  categorie: 'Sécurité',     equipe: 'C', responsable: 'Agent HSE + Chef Équipe C',   equipements: ['e017'] },
  { id: 'tq005', titre: 'Contrôle poste HT ABB',                description: 'Inspection visuelle, relevé mesures, vérification alarmes et cellules',   categorie: 'Contrôle',     equipe: 'C', responsable: 'Technicien C',                equipements: ['e013'] },
  { id: 'tq006', titre: 'Contrôle poste HT Schneider',          description: 'Inspection visuelle, relevé mesures, vérification alarmes et cellules',   categorie: 'Contrôle',     equipe: 'C', responsable: 'Technicien C',                equipements: ['e014'] },
  { id: 'tq007', titre: 'Nettoyage zones (rotation 01–06)',      description: 'Nettoyage et rangement selon rotation hebdomadaire des zones',            categorie: 'Nettoyage',    equipe: 'A', responsable: 'Agents polyvalents A',         equipements: ['e018','e019','e020','e021','e022','e023'] },
  { id: 'tq008', titre: 'Vérification véhicule de service',     description: 'Niveaux, carburant, état général, documentation à jour',                  categorie: 'Contrôle',     equipe: 'B', responsable: 'Chef Équipe B',               equipements: ['e027'] },
  { id: 'tq009', titre: 'Vérification Clark (chariot élévateur)', description: 'Batterie, fourches, état général, avertisseur, signalétique',           categorie: 'Contrôle',     equipe: 'C', responsable: 'Agent C',                     equipements: ['e028'] },
];

export const TACHES_HEBDOMADAIRES = [
  { id: 'th001', titre: 'Nettoyage approfondi zones 01–06',    description: 'Nettoyage complet, désinfection, rangement général de toutes les zones',    categorie: 'Nettoyage',    jour: 'Lundi',    equipe: 'A' },
  { id: 'th002', titre: 'Réorganisation et évacuation déchets', description: 'Tri selon filière, conditionnement, enregistrement et évacuation',         categorie: 'Environnement',jour: 'Mardi',    equipe: 'A' },
  { id: 'th003', titre: 'Test complet système anti-incendie',  description: 'Test déclencheurs, alarmes, sprinklers, extincteurs — rapport obligatoire', categorie: 'Sécurité',     jour: 'Mercredi', equipe: 'C' },
  { id: 'th004', titre: 'Entretien Clark',                     description: 'Graissage complet, charge batterie, contrôle hydraulique, test fonctionnel', categorie: 'Maintenance',  jour: 'Mercredi', equipe: 'C' },
  { id: 'th005', titre: 'Entretien véhicules',                 description: 'Vidange si besoin, graissage, freins, niveaux complets, carnet entretien',  categorie: 'Maintenance',  jour: 'Jeudi',    equipe: 'B' },
  { id: 'th006', titre: 'Inspection détaillée tous groupes',   description: 'Inspection approfondie de tous les groupes, mesures, rapports + chef maint', categorie: 'Inspection',   jour: 'Vendredi', equipe: 'A' },
  { id: 'th007', titre: 'Vérification local dépotage',         description: 'Inspection bacs, tuyauteries, vannes, état général, étanchéité',            categorie: 'Inspection',   jour: 'Jeudi',    equipe: 'B' },
  { id: 'th008', titre: "Vérification traitement d'eau",       description: 'Contrôle filtres, pompes, paramètres qualité eau — consignation résultats',  categorie: 'Inspection',   jour: 'Vendredi', equipe: 'C' },
];

export const PRIORITES = [
  { value: 'faible',   label: 'Faible',   badge: 'badge-faible',   dot: '#6b7280' },
  { value: 'moyenne',  label: 'Moyenne',  badge: 'badge-moyenne',  dot: '#3b82f6' },
  { value: 'urgente',  label: 'Urgente',  badge: 'badge-urgente',  dot: '#f97316' },
  { value: 'critique', label: '🔴 Critique', badge: 'badge-critique', dot: '#ef4444' },
];

export const STATUTS = [
  { value: 'en_attente', label: 'En attente', icon: '⏳', badge: 'badge-en_attente' },
  { value: 'en_cours',   label: 'En cours',   icon: '🔧', badge: 'badge-en_cours' },
  { value: 'suspendue',  label: 'Suspendue',  icon: '⏸',  badge: 'badge-suspendue' },
  { value: 'terminee',   label: 'Terminée',   icon: '✅', badge: 'badge-terminee' },
];

export const DEMANDEURS = [
  'Chef de Centrale',
  'Chef Maintenance',
  'Chef Équipe A',
  'Chef Équipe B',
  'Chef Équipe C',
  'Agent HSE',
  'Externe',
];

export const EPI_LISTE = [
  { id: 'casque',      label: 'Casque de protection' },
  { id: 'lunettes',    label: 'Lunettes de sécurité' },
  { id: 'gants',       label: 'Gants de travail' },
  { id: 'chaussures',  label: 'Chaussures de sécurité' },
  { id: 'gilet',       label: 'Gilet haute visibilité' },
  { id: 'harnais',     label: 'Harnais (si travail en hauteur)' },
  { id: 'masque',      label: 'Masque anti-poussière (si requis)' },
  { id: 'bouchons',    label: 'Bouchons anti-bruit' },
];

export const RISQUES = [
  { id: 'electrique',  label: 'Risque électrique (HT/BT)' },
  { id: 'mecanique',   label: 'Risque mécanique' },
  { id: 'thermique',   label: 'Risque thermique' },
  { id: 'chimique',    label: 'Risque chimique (gasoil, huile)' },
  { id: 'incendie',    label: "Risque d'incendie / explosion" },
  { id: 'hauteur',     label: 'Travail en hauteur' },
  { id: 'bruit',       label: 'Bruit excessif' },
  { id: 'ergonomique', label: 'Risque ergonomique' },
];

// Rotation hebdomadaire des équipes (cyclique sur 3 semaines)
export const ROTATION = [
  { semaine: 1, A: 'Groupes G01–G06',          B: 'Groupes GE (V8/V12/V16)',  C: 'Infrastructures HT/Skid/Locaux' },
  { semaine: 2, A: 'Infrastructures HT/Skid/Locaux', B: 'Groupes G01–G06',   C: 'Groupes GE (V8/V12/V16)' },
  { semaine: 3, A: 'Groupes GE (V8/V12/V16)',  B: 'Infrastructures HT/Skid/Locaux', C: 'Groupes G01–G06' },
];

// Helpers
export const getPersonnelById = (id) => PERSONNEL.find(p => p.id === id);
export const getEquipePersonnel = (equipeId) => PERSONNEL.filter(p => p.equipe === equipeId);
export const getEquipeChef = (equipeId) => PERSONNEL.find(p => p.equipe === equipeId && p.categorie === 'chef_equipe');
export const getEquipeTechniciens = (equipeId) => PERSONNEL.filter(p => p.equipe === equipeId && p.categorie === 'technicien');
export const getEquipeAgents = (equipeId) => PERSONNEL.filter(p => p.equipe === equipeId && p.categorie === 'agent');
export const getHSEAgents = () => PERSONNEL.filter(p => p.categorie === 'hse');
export const getEquipementById = (id) => EQUIPEMENTS.find(e => e.id === id);
export const getSemRotation = () => {
  const week = Math.ceil(new Date().getDate() / 7);
  return ((week - 1) % 3) + 1;
};
export const fullName = (p) => p ? `${p.nom} ${p.prenom}` : '—';
