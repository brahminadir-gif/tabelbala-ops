import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, RefreshCw, ArrowRight, Calendar, User } from 'lucide-react';
import { getInterventions } from '../lib/supabase';
import { PRIORITES, STATUTS } from '../data/data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Interventions() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPrio, setFilterPrio] = useState('');
  const [filterStatut, setFilterStatut] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try { setItems((await getInterventions()) || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const filtered = items.filter(i => {
    const q = search.toLowerCase();
    const matchSearch = !q || (i.titre || '').toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q) || (i.equipement_nom || '').toLowerCase().includes(q);
    const matchPrio   = !filterPrio   || i.priorite === filterPrio;
    const matchStatut = !filterStatut || i.statut === filterStatut;
    return matchSearch && matchPrio && matchStatut;
  });

  const grouped = {
    critique: filtered.filter(i => i.priorite === 'critique' && i.statut !== 'terminee'),
    urgente:  filtered.filter(i => i.priorite === 'urgente'  && i.statut !== 'terminee'),
    active:   filtered.filter(i => ['faible','moyenne'].includes(i.priorite) && i.statut !== 'terminee'),
    terminee: filtered.filter(i => i.statut === 'terminee'),
  };

  const Card = ({ item }) => {
    const prio = PRIORITES.find(p => p.value === item.priorite) || PRIORITES[0];
    const stat = STATUTS.find(s => s.value === item.statut) || STATUTS[0];
    return (
      <div
        onClick={() => navigate(`/interventions/${item.id}`)}
        className="card hover:border-amber-500/30 cursor-pointer transition-all duration-150 active:scale-[0.99]"
      >
        <div className="flex items-start gap-3">
          <div className={`w-1 h-full min-h-[40px] rounded-full shrink-0 ${
            item.priorite === 'critique' ? 'bg-red-500' :
            item.priorite === 'urgente'  ? 'bg-orange-500' :
            item.priorite === 'moyenne'  ? 'bg-blue-500' : 'bg-gray-500'
          }`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="font-semibold text-sm text-[#e6edf3] truncate">
                {item.titre || item.description?.slice(0, 50) || 'Intervention sans titre'}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={prio.badge}>{prio.label}</span>
                <span className={stat.badge}>{stat.icon} {stat.label}</span>
              </div>
            </div>
            <div className="text-xs text-[#7d8590] truncate mb-2">{item.equipement_nom || item.equipement_id || 'Équipement non précisé'}</div>
            <div className="flex items-center gap-3 text-[11px] text-[#7d8590]">
              {item.demandeur && <span className="flex items-center gap-1"><User size={10} />{item.demandeur}</span>}
              {item.created_at && (
                <span className="flex items-center gap-1">
                  <Calendar size={10} />
                  {format(new Date(item.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}
                </span>
              )}
              {item.equipe && <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                item.equipe === 'A' ? 'bg-blue-500/10 text-blue-400' :
                item.equipe === 'B' ? 'bg-green-500/10 text-green-400' : 'bg-purple-500/10 text-purple-400'
              }`}>Éq. {item.equipe}</span>}
            </div>
          </div>
          <ArrowRight size={14} className="text-[#7d8590] shrink-0 mt-1" />
        </div>
      </div>
    );
  };

  const Section = ({ title, items: list, color }) => {
    if (list.length === 0) return null;
    return (
      <div>
        <div className={`flex items-center gap-2 mb-2 text-xs font-semibold uppercase tracking-wider ${color}`}>
          <div className="h-px flex-1 bg-current opacity-20" />
          {title} ({list.length})
          <div className="h-px flex-1 bg-current opacity-20" />
        </div>
        <div className="space-y-2">{list.map(i => <Card key={i.id} item={i} />)}</div>
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Interventions</h1>
          <p className="text-xs text-[#7d8590]">{items.length} fiche(s) au total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-secondary p-2.5"><RefreshCw size={15} /></button>
          <button onClick={() => navigate('/interventions/nouvelle')} className="btn-primary">
            <Plus size={16} /> Nouvelle
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div className="space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d8590]" />
          <input
            className="input pl-9"
            placeholder="Rechercher par titre, équipement…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <select className="select text-xs flex-1" value={filterPrio} onChange={e => setFilterPrio(e.target.value)}>
            <option value="">Toutes priorités</option>
            {PRIORITES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <select className="select text-xs flex-1" value={filterStatut} onChange={e => setFilterStatut(e.target.value)}>
            <option value="">Tous statuts</option>
            {STATUTS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
          </select>
          {(filterPrio || filterStatut || search) && (
            <button onClick={() => { setSearch(''); setFilterPrio(''); setFilterStatut(''); }} className="btn-secondary text-xs px-3 shrink-0">
              Effacer
            </button>
          )}
        </div>
      </div>

      {/* Résultats */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <RefreshCw size={24} className="text-amber-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-[#7d8590] text-sm mb-3">Aucune intervention trouvée</p>
          <button onClick={() => navigate('/interventions/nouvelle')} className="btn-primary mx-auto">
            <Plus size={16} /> Créer la première
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <Section title="Critiques" items={grouped.critique} color="text-red-400" />
          <Section title="Urgentes" items={grouped.urgente} color="text-orange-400" />
          <Section title="En cours / En attente" items={grouped.active} color="text-blue-400" />
          <Section title="Terminées" items={grouped.terminee} color="text-green-400" />
        </div>
      )}
    </div>
  );
}
