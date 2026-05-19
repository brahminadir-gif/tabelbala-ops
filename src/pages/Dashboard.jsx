import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Activity, CheckCircle2, Clock, TrendingUp,
  Users, Zap, BarChart2, ArrowRight, Plus, RefreshCw, Calendar
} from 'lucide-react';
import { getInterventions, getTaches } from '../lib/supabase';
import { EQUIPES, TACHES_QUOTIDIENNES, PERSONNEL, getSemRotation, ROTATION } from '../data/data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const PRIORITY_ORDER = { critique: 0, urgente: 1, moyenne: 2, faible: 3 };

export default function Dashboard() {
  const navigate = useNavigate();
  const [interventions, setInterventions] = useState([]);
  const [taches, setTaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const semaine = getSemRotation();
  const rotationActuelle = ROTATION[(semaine - 1) % 3];

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [interv, tach] = await Promise.all([getInterventions(), getTaches(todayStr)]);
      setInterventions(interv || []);
      setTaches(tach || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Stats
  const stats = {
    total:      interventions.length,
    en_cours:   interventions.filter(i => i.statut === 'en_cours').length,
    critiques:  interventions.filter(i => i.priorite === 'critique' && i.statut !== 'terminee').length,
    terminees:  interventions.filter(i => i.statut === 'terminee').length,
    en_attente: interventions.filter(i => i.statut === 'en_attente').length,
    retard:     interventions.filter(i => i.statut !== 'terminee' && i.date_fin_prevue && new Date(i.date_fin_prevue) < today).length,
  };

  const tachesJour = {
    total:    TACHES_QUOTIDIENNES.length,
    faites:   taches.filter(t => t.statut === 'terminee').length,
    restantes: TACHES_QUOTIDIENNES.length - taches.filter(t => t.statut === 'terminee').length,
  };

  const interventionsCritiques = interventions
    .filter(i => (i.priorite === 'critique' || i.priorite === 'urgente') && i.statut !== 'terminee')
    .sort((a, b) => PRIORITY_ORDER[a.priorite] - PRIORITY_ORDER[b.priorite])
    .slice(0, 5);

  const parGroupe = interventions.reduce((acc, i) => {
    const key = i.equipement_nom || i.equipement_id || 'Non défini';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const topGroupes = Object.entries(parGroupe).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const parEquipe = EQUIPES.map(eq => ({
    ...eq,
    count: interventions.filter(i => i.equipe === eq.id).length,
    en_cours: interventions.filter(i => i.equipe === eq.id && i.statut === 'en_cours').length,
  }));

  const StatCard = ({ icon: Icon, label, value, sub, color, onClick }) => (
    <div className={`card cursor-pointer hover:border-amber-500/30 transition-all group ${onClick ? '' : ''}`} onClick={onClick}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-[#7d8590] uppercase tracking-wider font-medium mb-1">{label}</div>
          <div className={`font-rajdhani font-bold text-3xl ${color || 'text-[#e6edf3]'}`}>{value}</div>
          {sub && <div className="text-xs text-[#7d8590] mt-0.5">{sub}</div>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color ? 'bg-current/10' : 'bg-amber-500/10'}`}
             style={{ backgroundColor: color === 'text-red-400' ? 'rgba(239,68,68,.1)' : color === 'text-blue-400' ? 'rgba(59,130,246,.1)' : color === 'text-green-400' ? 'rgba(34,197,94,.1)' : color === 'text-orange-400' ? 'rgba(249,115,22,.1)' : 'rgba(245,158,11,.1)' }}>
          <Icon size={20} className={color || 'text-amber-400'} />
        </div>
      </div>
      {onClick && (
        <div className="mt-3 flex items-center gap-1 text-xs text-[#7d8590] group-hover:text-amber-400 transition-colors">
          <span>Voir détails</span><ArrowRight size={12} />
        </div>
      )}
    </div>
  );

  if (loading) return (
    <div className="flex items-center justify-center h-60">
      <RefreshCw size={24} className="text-amber-400 animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-amber-500 font-mono-custom uppercase tracking-widest mb-1">
            {format(today, 'EEEE dd MMMM yyyy', { locale: fr })}
          </div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="text-sm text-[#7d8590] mt-0.5">Centrale Tabelbala — Semaine {semaine}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadData} className="btn-secondary p-2.5"><RefreshCw size={16} /></button>
          <button onClick={() => navigate('/interventions/nouvelle')} className="btn-primary">
            <Plus size={16} /> Intervention
          </button>
        </div>
      </div>

      {/* Alertes critiques */}
      {stats.critiques > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={20} className="text-red-400 shrink-0 animate-pulse" />
          <div>
            <div className="text-sm font-semibold text-red-400">{stats.critiques} intervention(s) critique(s) non résolue(s)</div>
            <div className="text-xs text-red-400/70">Action immédiate requise</div>
          </div>
          <button onClick={() => navigate('/interventions')} className="ml-auto text-xs text-red-400 hover:underline flex items-center gap-1">
            Voir <ArrowRight size={12} />
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Activity}     label="En cours"     value={stats.en_cours}  color="text-blue-400"   onClick={() => navigate('/interventions')} />
        <StatCard icon={AlertTriangle} label="Critiques"   value={stats.critiques} color="text-red-400"    onClick={() => navigate('/interventions')} />
        <StatCard icon={CheckCircle2} label="Terminées"    value={stats.terminees} color="text-green-400"  />
        <StatCard icon={Clock}        label="En attente"   value={stats.en_attente} color="text-orange-400" />
      </div>

      {/* Tâches du jour + Rotation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tâches aujourd'hui */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div className="section-title flex items-center gap-2"><Calendar size={18} className="text-amber-400" /> Tâches du jour</div>
            <button onClick={() => navigate('/planning')} className="text-xs text-amber-400 hover:underline">Planning →</button>
          </div>
          <div className="bg-[#0d1117] rounded-lg p-3 flex items-center justify-between">
            <div>
              <div className="text-2xl font-rajdhani font-bold text-amber-400">{tachesJour.faites}<span className="text-[#7d8590] text-base">/{tachesJour.total}</span></div>
              <div className="text-xs text-[#7d8590]">tâches complétées</div>
            </div>
            <div className="w-16 h-16 relative">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="#30363d" strokeWidth="3" />
                <circle cx="18" cy="18" r="15" fill="none" stroke="#f59e0b" strokeWidth="3"
                  strokeDasharray={`${(tachesJour.faites / tachesJour.total) * 94} 94`}
                  strokeLinecap="round" className="transition-all duration-700" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-amber-400">
                {Math.round((tachesJour.faites / tachesJour.total) * 100)}%
              </div>
            </div>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {TACHES_QUOTIDIENNES.slice(0, 6).map(t => {
              const done = taches.find(x => x.ref_id === t.id && x.statut === 'terminee');
              return (
                <div key={t.id} className="flex items-center gap-2 text-xs">
                  <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${done ? 'bg-green-500 border-green-500' : 'border-[#30363d]'}`}>
                    {done && <span className="text-white text-[8px]">✓</span>}
                  </div>
                  <span className={done ? 'line-through text-[#7d8590]' : 'text-[#e6edf3]'}>{t.titre}</span>
                  <span className={`ml-auto shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                    t.equipe === 'A' ? 'bg-blue-500/10 text-blue-400' :
                    t.equipe === 'B' ? 'bg-green-500/10 text-green-400' :
                    'bg-purple-500/10 text-purple-400'
                  }`}>Éq. {t.equipe}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rotation équipes */}
        <div className="card space-y-3">
          <div className="section-title flex items-center gap-2"><Users size={18} className="text-amber-400" /> Rotation — Semaine {semaine}</div>
          <div className="space-y-2">
            {EQUIPES.map(eq => {
              const affectation = rotationActuelle[eq.id];
              const chef = PERSONNEL.find(p => p.id === eq.chef);
              const membres = PERSONNEL.filter(p => p.equipe === eq.id && p.id !== eq.chef);
              return (
                <div key={eq.id} className="bg-[#0d1117] rounded-lg p-3 border border-[#30363d]">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full mr-2 ${
                        eq.id === 'A' ? 'bg-blue-500/20 text-blue-400' :
                        eq.id === 'B' ? 'bg-green-500/20 text-green-400' :
                        'bg-purple-500/20 text-purple-400'
                      }`}>Équipe {eq.id}</span>
                      <span className="text-xs font-semibold text-[#e6edf3]">{chef?.nom} {chef?.prenom}</span>
                    </div>
                    <span className="text-[10px] text-[#7d8590]">{membres.length + 1} pers.</span>
                  </div>
                  <div className="text-xs text-[#7d8590]">{affectation}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interventions critiques + Stats équipes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Interventions urgentes */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div className="section-title flex items-center gap-2"><Zap size={18} className="text-red-400" /> Alertes actives</div>
            <button onClick={() => navigate('/interventions')} className="text-xs text-amber-400 hover:underline">Tout voir →</button>
          </div>
          {interventionsCritiques.length === 0 ? (
            <div className="text-center py-6 text-[#7d8590] text-sm">
              <CheckCircle2 size={32} className="mx-auto mb-2 text-green-500/50" />
              Aucune alerte active
            </div>
          ) : (
            <div className="space-y-2">
              {interventionsCritiques.map(i => (
                <div
                  key={i.id}
                  onClick={() => navigate(`/interventions/${i.id}`)}
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0d1117] border border-[#30363d] hover:border-amber-500/30 cursor-pointer transition-all"
                >
                  <div className={`w-2 h-8 rounded-full shrink-0 ${i.priorite === 'critique' ? 'bg-red-500' : 'bg-orange-500'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{i.titre || i.description?.slice(0, 40)}</div>
                    <div className="text-xs text-[#7d8590]">{i.equipement_nom || 'Équipement non défini'}</div>
                  </div>
                  <span className={`badge ${i.priorite === 'critique' ? 'badge-critique' : 'badge-urgente'}`}>
                    {i.priorite}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activité par équipe */}
        <div className="card space-y-3">
          <div className="section-title flex items-center gap-2"><BarChart2 size={18} className="text-amber-400" /> Activité par équipe</div>
          <div className="space-y-3">
            {parEquipe.map(eq => (
              <div key={eq.id}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={`font-semibold ${eq.id === 'A' ? 'text-blue-400' : eq.id === 'B' ? 'text-green-400' : 'text-purple-400'}`}>
                    Équipe {eq.id}
                  </span>
                  <span className="text-[#7d8590]">{eq.count} interventions · {eq.en_cours} en cours</span>
                </div>
                <div className="h-2 bg-[#0d1117] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${eq.id === 'A' ? 'bg-blue-500' : eq.id === 'B' ? 'bg-green-500' : 'bg-purple-500'}`}
                    style={{ width: `${stats.total > 0 ? (eq.count / stats.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {topGroupes.length > 0 && (
            <>
              <div className="divider" />
              <div className="text-xs text-[#7d8590] uppercase tracking-wider font-medium mb-2">Top équipements</div>
              <div className="space-y-1.5">
                {topGroupes.map(([nom, count]) => (
                  <div key={nom} className="flex items-center justify-between text-xs">
                    <span className="text-[#e6edf3] truncate max-w-[200px]">{nom}</span>
                    <span className="font-mono-custom text-amber-400 font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
