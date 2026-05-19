// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('⚠️ Variables Supabase manquantes. Mode hors ligne activé.');
}

export const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ─── Wrapper avec fallback offline ───────────────────────────────────────
import { db } from './offline';

export const isOnline = () => navigator.onLine && !!supabase;

// ─── INTERVENTIONS ────────────────────────────────────────────────────────
export async function getInterventions() {
  if (isOnline()) {
    const { data, error } = await supabase
      .from('interventions')
      .select('*, affectations(*)')
      .order('created_at', { ascending: false });
    if (!error) {
      await db.interventions.bulkPut(data);
      return data;
    }
  }
  return await db.interventions.orderBy('created_at').reverse().toArray();
}

export async function getIntervention(id) {
  if (isOnline()) {
    const { data, error } = await supabase
      .from('interventions')
      .select('*, affectations(*)')
      .eq('id', id)
      .single();
    if (!error) return data;
  }
  return await db.interventions.get(id);
}

export async function createIntervention(payload) {
  const item = { ...payload, id: crypto.randomUUID(), created_at: new Date().toISOString(), synced: false };
  await db.interventions.add(item);
  if (isOnline()) {
    const { data, error } = await supabase.from('interventions').insert([item]).select().single();
    if (!error) {
      await db.interventions.put({ ...data, synced: true });
      return data;
    }
  }
  return item;
}

export async function updateIntervention(id, updates) {
  await db.interventions.update(id, { ...updates, synced: false });
  if (isOnline()) {
    const { data, error } = await supabase.from('interventions').update(updates).eq('id', id).select().single();
    if (!error) {
      await db.interventions.put({ ...data, synced: true });
      return data;
    }
  }
  return await db.interventions.get(id);
}

export async function deleteIntervention(id) {
  await db.interventions.delete(id);
  if (isOnline()) {
    await supabase.from('interventions').delete().eq('id', id);
  }
}

// ─── TÂCHES ───────────────────────────────────────────────────────────────
export async function getTaches(date) {
  const dateStr = date || new Date().toISOString().split('T')[0];
  if (isOnline()) {
    const { data, error } = await supabase
      .from('taches')
      .select('*')
      .eq('date', dateStr)
      .order('created_at', { ascending: true });
    if (!error) {
      await db.taches.bulkPut(data);
      return data;
    }
  }
  return await db.taches.where('date').equals(dateStr).toArray();
}

export async function createTache(payload) {
  const item = { ...payload, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  await db.taches.add(item);
  if (isOnline()) {
    const { data, error } = await supabase.from('taches').insert([item]).select().single();
    if (!error) { await db.taches.put(data); return data; }
  }
  return item;
}

export async function updateTache(id, updates) {
  await db.taches.update(id, updates);
  if (isOnline()) {
    const { data } = await supabase.from('taches').update(updates).eq('id', id).select().single();
    if (data) await db.taches.put(data);
  }
  return await db.taches.get(id);
}

// ─── HSE VALIDATIONS ──────────────────────────────────────────────────────
export async function createHSEValidation(payload) {
  const item = { ...payload, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  await db.hse_validations.add(item);
  if (isOnline()) {
    const { data } = await supabase.from('hse_validations').insert([item]).select().single();
    if (data) { await db.hse_validations.put(data); return data; }
  }
  return item;
}

export async function getHSEValidation(interventionId) {
  if (isOnline()) {
    const { data } = await supabase.from('hse_validations').select('*').eq('intervention_id', interventionId).single();
    if (data) return data;
  }
  return (await db.hse_validations.where('intervention_id').equals(interventionId).first()) || null;
}

// ─── SYNC OFFLINE → ONLINE ────────────────────────────────────────────────
export async function syncOfflineData() {
  if (!isOnline()) return { synced: 0 };
  const unsynced = await db.interventions.where('synced').equals(0).toArray();
  let count = 0;
  for (const item of unsynced) {
    const { synced: _s, ...payload } = item;
    const { data, error } = await supabase.from('interventions').upsert([payload]).select().single();
    if (!error) {
      await db.interventions.put({ ...data, synced: true });
      count++;
    }
  }
  return { synced: count };
}
