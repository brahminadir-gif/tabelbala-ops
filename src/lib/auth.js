import { supabase } from './supabase';

// SHA-256 hash du PIN
export async function hashPin(pin) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Libellés des rôles
export const ROLE_LABELS = {
  chef_etablissement: "Chef d'Établissement",
  chef_quart:         'Chef de Quart',
  technicien:         'Technicien / Agent',
  hse:                'HSE',
  admin:              'Administrateur',
};

export const ROLE_COLORS = {
  chef_etablissement: 'text-amber-400',
  chef_quart:         'text-blue-400',
  technicien:         'text-green-400',
  hse:                'text-red-400',
  admin:              'text-purple-400',
};

// Login avec username + PIN
export async function loginWithPin(username, pin) {
  const pinHash = await hashPin(pin);
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username.toLowerCase().trim())
    .eq('pin_hash', pinHash)
    .eq('actif', true)
    .single();

  if (error || !data) return { user: null, error: 'Identifiant ou PIN incorrect' };

  // Mettre à jour last_login
  await supabase.from('users').update({ last_login: new Date().toISOString() }).eq('id', data.id);

  // Stocker la session
  const session = { ...data, pin_hash: undefined };
  localStorage.setItem('tabelbala_session', JSON.stringify(session));
  return { user: session, error: null };
}

export function getSession() {
  try {
    const raw = localStorage.getItem('tabelbala_session');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function logout() {
  localStorage.removeItem('tabelbala_session');
}
