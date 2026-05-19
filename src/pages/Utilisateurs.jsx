import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { hashPin, ROLE_LABELS, ROLE_COLORS } from '../lib/auth';
import { UserPlus, Trash2, RefreshCw, Shield, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = Object.entries(ROLE_LABELS);

export default function Utilisateurs({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ nom: '', prenom: '', username: '', pin: '', role: 'technicien' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase.from('users').select('id,nom,prenom,username,role,actif,last_login').order('created_at');
    setUsers(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleAdd = async () => {
    if (!form.nom || !form.prenom || !form.username || form.pin.length !== 4) {
      toast.error('Remplissez tous les champs — PIN : 4 chiffres');
      return;
    }
    setSaving(true);
    const pin_hash = await hashPin(form.pin);
    const { error } = await supabase.from('users').insert({
      nom: form.nom.toUpperCase(),
      prenom: form.prenom,
      username: form.username.toLowerCase(),
      pin_hash,
      role: form.role,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Utilisateur ${form.prenom} ${form.nom} créé`);
    setForm({ nom: '', prenom: '', username: '', pin: '', role: 'technicien' });
    fetchUsers();
  };

  const toggleActif = async (user) => {
    await supabase.from('users').update({ actif: !user.actif }).eq('id', user.id);
    fetchUsers();
  };

  const handleDelete = async (user) => {
    if (user.id === currentUser.id) { toast.error('Impossible de supprimer votre propre compte'); return; }
    if (!confirm(`Supprimer ${user.prenom} ${user.nom} ?`)) return;
    await supabase.from('users').delete().eq('id', user.id);
    toast.success('Utilisateur supprimé');
    fetchUsers();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#e6edf3] flex items-center gap-2">
            <Shield size={20} className="text-purple-400" />
            Gestion des utilisateurs
          </h1>
          <p className="text-[#7d8590] text-sm mt-0.5">Administration des accès — {users.length} compte(s)</p>
        </div>
        <button onClick={fetchUsers} className="p-2 rounded-lg hover:bg-[#1c2128] text-[#7d8590]">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Formulaire ajout */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-5">
        <h2 className="text-[#e6edf3] font-semibold text-sm mb-4 flex items-center gap-2">
          <UserPlus size={16} className="text-amber-400" /> Ajouter un utilisateur
        </h2>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            placeholder="Nom *"
            value={form.nom}
            onChange={e => setForm(f => ({...f, nom: e.target.value}))}
            className="input-field"
          />
          <input
            placeholder="Prénom *"
            value={form.prenom}
            onChange={e => setForm(f => ({...f, prenom: e.target.value}))}
            className="input-field"
          />
          <input
            placeholder="Identifiant * (ex: ali.benali)"
            value={form.username}
            onChange={e => setForm(f => ({...f, username: e.target.value}))}
            className="input-field"
          />
          <input
            placeholder="PIN 4 chiffres *"
            type="password"
            maxLength={4}
            value={form.pin}
            onChange={e => setForm(f => ({...f, pin: e.target.value.replace(/\D/,'')}))}
            className="input-field"
          />
        </div>
        <div className="flex gap-3">
          <select
            value={form.role}
            onChange={e => setForm(f => ({...f, role: e.target.value}))}
            className="input-field flex-1"
          >
            {ROLES.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button onClick={handleAdd} disabled={saving} className="btn-primary px-5">
            {saving ? 'Création...' : 'Créer'}
          </button>
        </div>
      </div>

      {/* Liste utilisateurs */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#30363d]">
          <h2 className="text-[#e6edf3] font-semibold text-sm">Comptes enregistrés</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-[#7d8590]"><RefreshCw size={20} className="animate-spin mx-auto mb-2" />Chargement...</div>
        ) : (
          <div className="divide-y divide-[#21262d]">
            {users.map(user => (
              <div key={user.id} className="flex items-center justify-between px-5 py-3 hover:bg-[#1c2128] transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center text-xs font-bold text-amber-400">
                    {user.prenom[0]}{user.nom[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-[#e6edf3]">{user.prenom} {user.nom}</div>
                    <div className="text-xs text-[#7d8590]">@{user.username} · <span className={ROLE_COLORS[user.role]}>{ROLE_LABELS[user.role]}</span></div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleActif(user)}
                    className={`p-1.5 rounded-lg transition-colors ${user.actif ? 'text-green-400 hover:bg-green-400/10' : 'text-red-400 hover:bg-red-400/10'}`}
                    title={user.actif ? 'Désactiver' : 'Activer'}
                  >
                    {user.actif ? <CheckCircle size={16} /> : <XCircle size={16} />}
                  </button>
                  <button
                    onClick={() => handleDelete(user)}
                    disabled={user.id === currentUser.id}
                    className="p-1.5 rounded-lg text-[#7d8590] hover:text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-30"
                    title="Supprimer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
