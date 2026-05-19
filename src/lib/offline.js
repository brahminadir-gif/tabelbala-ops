// src/lib/offline.js — IndexedDB via Dexie
import Dexie from 'dexie';

export const db = new Dexie('TabelbalaOPS');

db.version(1).stores({
  interventions:   'id, statut, priorite, created_at, equipement_id, synced',
  taches:          'id, date, type, statut, equipe',
  hse_validations: 'id, intervention_id, created_at',
  affectations:    'id, intervention_id, personnel_id',
});

export default db;
