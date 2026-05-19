import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, ChevronDown, User, AlertTriangle, Zap, Info } from 'lucide-react';
import { createIntervention } from '../lib/supabase';
import {
  PERSONNEL, EQUIPEMENTS, PRIORITES, DEMANDEURS,
  getEquipeChef, getEquipeTechniciens, getEquipeAgents,
  getHSEAgents, fullName, EQUIPES
} from '../data/data';
import toast from 'react-hot-toast';

export default function NouvelleIntervention() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    titre: '',
    demandeur: '',
    equipement_id: '',
    equipement_nom: '',
    description: '',
    priorite: 'moyenne',
    duree_estimee: '',
    equipe: '',
    intervenants: [],
    statut: 'en_attente',
    date_prevue: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleEquipement = (id) => {
    const eq = EQUIPEMENTS.find(e => e.id === id);
    set('equipement_id', id);
    set('equipement_nom', eq?.nom || '');
    // Auto-suggest équipe
    if (eq?.equipe_ref) {
      set('equipe', eq.equipe_ref);
      autoAffectation(eq.equipe_ref);
    }
  };

  const autoAffectation = (equipeId) => {
    const chef = getEquipeChef(equipeId);
    const tech = getEquipeTechniciens(equipeId);
    const dispo = [
      ...(chef ? [chef.id] : []),
      ...tech.filter(t => t.disponible).map(t => t.id),
    ];
    set('intervenants', dispo);
  };

  const handleEquipe = (eq) => {
    set('equipe', eq);
    autoAffectation(eq);
  };

  const toggleIntervenant = (id) => {
    set('intervenants', form.intervenants.includes(id)
      ? form.intervenants.filter(x => x !== id)
      : [...form.intervenants, id]
    );
  };

  const handleSave = async () => {
    if (!form.equipement_id) { toast.error('Sélectionnez un équipement'); return; }
    if (!form.description)   { toast.error('Décrivez l\'intervention'); return; }
    if (!form.demandeur)     { toast.error('Indiquez le demandeur'); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        affectations: form.intervenants.map(id => ({ personnel_id: id }))
      };
      const result = await createIntervention(payload);
      toast.success('Intervention créée avec succès');
      navigate(`/interventions/${result.id}`);
    } catch (e) {
      toast.error('Erreur lors de la création');
      console.error(e);
    } finally { setSaving(false); }
  };

  const selectedEquipe = EQUIPES.find(e => e.id === form.equipe);
  const availablePersonnel = form.equipe
    ? PERSONNEL.filter(p => p.equipe === form.equipe || p.categorie === 'hse' || !p.equipe)
    : PERSONNEL;

  const prioriteConfig = {
    critique: { border: 'border-red-500/50', bg: 'bg-red-500/5', text: 'text-red-400' },
    urgente:  { border: 'border-orange-500/50', bg: 'bg-orange-500/5', text: 'text-orange-400' },
    moyenne:  { border: 'border-blue-500/50', bg: 'bg-blue-500/5', text: 'text-blue-400' },
    faible:   { border: 'border-gray-500/50', bg: 'bg-gray-500/5', text: 'text-gray-400' },
  };
  const pc = prioriteConfig[form.priorite] || prioriteConfig.moyenne;

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary p-2">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="page-title">Nouvelle intervention</h1>
          <p className="text-xs text-[#7d8590]">Remplir tous les champs obligatoires (*)</p>
        </div>
      </div>

      {/* Priorité (en haut pour visibilité) */}
      <div className={`card ${pc.border} ${pc.bg}`}>
        <label className="label">Priorité *</label>
        <div className="grid grid-cols-4 gap-2">
          {PRIORITES.map(p => (
            <button
              key={p.value}
              onClick={() => set('priorite', p.value)}
              className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide border-2 transition-all ${
                form.priorite === p.value
                  ? p.value === 'critique' ? 'bg-red-500 border-red-500 text-white' :
                    p.value === 'urgente' ? 'bg-orange-500 border-orange-500 text-white' :
                    p.value === 'moyenne' ? 'bg-blue-500 border-blue-500 text-white' :
                    'bg-gray-600 border-gray-600 text-white'
                  : 'border-[#30363d] text-[#7d8590] hover:border-[#444c56]'
              }`}
            >
              {p.value === 'critique' && '🔴 '}{p.label}
            </button>
          ))}
        </div>
        {form.priorite === 'critique' && (
          <div className="mt-2 flex items-center gap-2 text-xs text-red-400">
            <AlertTriangle size={12} className="animate-pulse" />
            Intervention critique — Validation HSE obligatoire avant démarrage
          </div>
        )}
      </div>

      {/* Informations générales */}
      <div className="card space-y-4">
        <div className="section-title flex items-center gap-2"><Info size={16} className="text-amber-400" /> Informations</div>

        <div>
          <label className="label">Titre de l'intervention *</label>
          <input className="input" placeholder="Ex: Fuite huile G03 — Caterpillar C18" value={form.titre} onChange={e => set('titre', e.target.value)} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Demandeur *</label>
            <select className="select" value={form.demandeur} onChange={e => set('demandeur', e.target.value)}>
              <option value="">Sélectionner…</option>
              {DEMANDEURS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date prévue</label>
            <input type="date" className="input" value={form.date_prevue} onChange={e => set('date_prevue', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Description détaillée *</label>
          <textarea
            className="input resize-none"
            rows={4}
            placeholder="Décrire précisément le problème, les symptômes, l'urgence…"
            value={form.description}
            onChange={e => set('description', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Durée estimée</label>
            <input className="input" placeholder="Ex: 2h30, 1 journée…" value={form.duree_estimee} onChange={e => set('duree_estimee', e.target.value)} />
          </div>
          <div>
            <label className="label">Statut initial</label>
            <select className="select" value={form.statut} onChange={e => set('statut', e.target.value)}>
              <option value="en_attente">⏳ En attente</option>
              <option value="en_cours">🔧 En cours</option>
            </select>
          </div>
        </div>
      </div>

      {/* Équipement */}
      <div className="card space-y-4">
        <div className="section-title flex items-center gap-2"><Zap size={16} className="text-amber-400" /> Équipement / Zone *</div>
        <select className="select" value={form.equipement_id} onChange={e => handleEquipement(e.target.value)}>
          <option value="">Sélectionner un équipement…</option>
          <optgroup label="Groupes Caterpillar C18 STH">
            {EQUIPEMENTS.filter(e => e.groupe === 'CAT_C18').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Groupes GE">
            {EQUIPEMENTS.filter(e => e.groupe === 'GE').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Caterpillar 3412">
            {EQUIPEMENTS.filter(e => e.groupe === 'CAT_3412').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Postes Haute Tension">
            {EQUIPEMENTS.filter(e => e.groupe === 'HT').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Locaux & Installations">
            {EQUIPEMENTS.filter(e => e.groupe === 'LOCAL' || e.groupe === 'SECU').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Zones générales">
            {EQUIPEMENTS.filter(e => e.groupe === 'ZONE').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
          <optgroup label="Véhicules / Engins">
            {EQUIPEMENTS.filter(e => e.groupe === 'VEHICULE').map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
          </optgroup>
        </select>
      </div>

      {/* Affectation équipe */}
      <div className="card space-y-4">
        <div className="section-title flex items-center gap-2"><User size={16} className="text-amber-400" /> Affectation équipe</div>

        <div>
          <label className="label">Équipe responsable</label>
          <div className="grid grid-cols-3 gap-2">
            {EQUIPES.map(eq => (
              <button
                key={eq.id}
                onClick={() => handleEquipe(eq.id)}
                className={`p-3 rounded-lg text-center border-2 transition-all ${
                  form.equipe === eq.id
                    ? eq.id === 'A' ? 'border-blue-500 bg-blue-500/10 text-blue-400' :
                      eq.id === 'B' ? 'border-green-500 bg-green-500/10 text-green-400' :
                      'border-purple-500 bg-purple-500/10 text-purple-400'
                    : 'border-[#30363d] text-[#7d8590] hover:border-[#444c56]'
                }`}
              >
                <div className="font-bold text-sm">Éq. {eq.id}</div>
                <div className="text-[10px] mt-0.5 opacity-70">{PERSONNEL.filter(p => p.equipe === eq.id).length} pers.</div>
              </button>
            ))}
          </div>
        </div>

        {form.equipe && (
          <div>
            <label className="label">Intervenants — sélection manuelle</label>
            {form.intervenants.length > 0 && (
              <div className="text-xs text-amber-400 mb-2 flex items-center gap-1">
                <Zap size={11} /> {form.intervenants.length} personne(s) assignée(s) automatiquement
              </div>
            )}
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {availablePersonnel.filter(p => p.disponible).map(p => (
                <label key={p.id} className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer border transition-all ${
                  form.intervenants.includes(p.id) ? 'border-amber-500/40 bg-amber-500/5' : 'border-[#30363d] hover:border-[#444c56]'
                }`}>
                  <input
                    type="checkbox"
                    checked={form.intervenants.includes(p.id)}
                    onChange={() => toggleIntervenant(p.id)}
                    className="accent-amber-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[#e6edf3]">{fullName(p)}</div>
                    <div className="text-xs text-[#7d8590]">{p.role} {p.equipe ? `· Éq. ${p.equipe}` : ''}</div>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    p.categorie === 'chef_equipe' ? 'bg-amber-500/10 text-amber-400' :
                    p.categorie === 'technicien'  ? 'bg-blue-500/10 text-blue-400' :
                    p.categorie === 'hse'         ? 'bg-green-500/10 text-green-400' :
                    'bg-gray-500/10 text-gray-400'
                  }`}>{p.categorie.replace('_', ' ')}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="card">
        <label className="label">Notes complémentaires</label>
        <textarea
          className="input resize-none"
          rows={3}
          placeholder="Pièces nécessaires, précautions spéciales, historique…"
          value={form.notes}
          onChange={e => set('notes', e.target.value)}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pb-4">
        <button onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">
          <ArrowLeft size={15} /> Annuler
        </button>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex-[2] justify-center">
          {saving ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Save size={15} />}
          {saving ? 'Enregistrement…' : 'Créer l\'intervention'}
        </button>
      </div>
    </div>
  );
}
