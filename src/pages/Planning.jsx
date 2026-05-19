import { useState, useEffect } from 'react';
import { CheckCircle2, Clock, RefreshCw, Calendar, RotateCcw, Zap, Users, ChevronRight } from 'lucide-react';
import { getTaches, createTache, updateTache } from '../lib/supabase';
import { TACHES_QUOTIDIENNES, TACHES_HEBDOMADAIRES, EQUIPES, PERSONNEL, getSemRotation, ROTATION, fullName } from '../data/data';
import { format, addDays, startOfWeek } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

const JOURS = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const CAT_COLORS = {
  Inspection: 'text-blue-400 bg-blue-500/10',
  Contrôle: 'text-purple-400 bg-purple-500/10',
  Sécurité: 'text-red-400 bg-red-500/10',
  Nettoyage: 'text-cyan-400 bg-cyan-500/10',
  Maintenance: 'text-amber-400 bg-amber-500/10',
  Environnement: 'text-green-400 bg-green-500/10',
};

export default function Planning() {
  const [view, setView] = useState('jour');
  const [tachesDB, setTachesDB] = useState([]);
  const [loading, setLoading] = useState(false);
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const semaine = getSemRotation();
  const rotation = ROTATION[(semaine - 1) % 3];

  useEffect(() => { loadTaches(); }, [selectedDate]);

  const loadTaches = async () => {
    setLoading(true);
    try { setTachesDB((await getTaches(selectedDate)) || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const isTerminee = (tacheId) => tachesDB.find(t => t.ref_id === tacheId && t.statut === 'terminee');

  const toggleTache = async (tache) => {
    const existing = tachesDB.find(t => t.ref_id === tache.id);
    try {
      if (existing) {
        const newStatut = existing.statut === 'terminee' ? 'en_attente' : 'terminee';
        const updated = await updateTache(existing.id, { statut: newStatut });
        setTachesDB(prev => prev.map(t => t.id === existing.id ? { ...t, statut: newStatut } : t));
        toast.success(newStatut === 'terminee' ? '✅ Tâche terminée' : '↩ Tâche réouverte');
      } else {
        const created = await createTache({
          ref_id: tache.id,
          titre: tache.titre,
          type: 'quotidienne',
          equipe: tache.equipe,
          date: selectedDate,
          statut: 'terminee',
          categorie: tache.categorie,
        });
        setTachesDB(prev => [...prev, created]);
        toast.success('✅ Tâche marquée terminée');
      }
    } catch (e) { toast.error('Erreur mise à jour'); }
  };

  const terminees = TACHES_QUOTIDIENNES.filter(t => isTerminee(t.id)).length;
  const total = TACHES_QUOTIDIENNES.length;
  const pct = Math.round((terminees / total) * 100);

  const weekStart = startOfWeek(today, { weekStartsOn: 1 });

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title">Planning</h1>
          <p className="text-xs text-[#7d8590]">Tâches quotidiennes & hebdomadaires</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadTaches} className="btn-secondary p-2.5"><RefreshCw size={15} /></button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#161b22] p-1 rounded-xl border border-[#30363d]">
        {[{v:'jour', l:'Aujourd\'hui'}, {v:'semaine', l:'Cette semaine'}, {v:'rotation', l:'Rotation équipes'}].map(tab => (
          <button
            key={tab.v}
            onClick={() => setView(tab.v)}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${view === tab.v ? 'bg-amber-500 text-black' : 'text-[#7d8590] hover:text-[#e6edf3]'}`}
          >
            {tab.l}
          </button>
        ))}
      </div>

      {/* VUE JOURNALIÈRE */}
      {view === 'jour' && (
        <div className="space-y-4">
          {/* Date picker + progression */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div>
                <input type="date" className="input text-sm w-auto" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
              </div>
              <div className="text-right">
                <div className="text-2xl font-rajdhani font-bold text-amber-400">{terminees}<span className="text-[#7d8590] text-sm">/{total}</span></div>
                <div className="text-xs text-[#7d8590]">complétées</div>
              </div>
            </div>
            <div className="h-2 bg-[#0d1117] rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
            <div className="text-xs text-[#7d8590] mt-1">{pct}% des tâches du jour</div>
          </div>

          {/* Tâches par équipe */}
          {loading ? (
            <div className="flex items-center justify-center h-40"><RefreshCw size={20} className="animate-spin text-amber-400" /></div>
          ) : (
            EQUIPES.map(eq => {
              const tachesEq = TACHES_QUOTIDIENNES.filter(t => t.equipe === eq.id);
              return (
                <div key={eq.id} className="card space-y-2">
                  <div className={`flex items-center gap-2 mb-1 text-sm font-bold ${eq.id === 'A' ? 'text-blue-400' : eq.id === 'B' ? 'text-green-400' : 'text-purple-400'}`}>
                    <Users size={15} />
                    Équipe {eq.id} — {eq.affectation}
                    <span className="ml-auto text-xs font-normal text-[#7d8590]">
                      {tachesEq.filter(t => isTerminee(t.id)).length}/{tachesEq.length}
                    </span>
                  </div>
                  {tachesEq.map(t => {
                    const done = isTerminee(t.id);
                    return (
                      <div
                        key={t.id}
                        onClick={() => toggleTache(t)}
                        className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer border transition-all active:scale-[0.99] ${
                          done ? 'border-green-500/20 bg-green-500/5' : 'border-[#30363d] hover:border-amber-500/30'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                          done ? 'border-green-500 bg-green-500' : `border-[#30363d] ${eq.id === 'A' ? 'hover:border-blue-400' : eq.id === 'B' ? 'hover:border-green-400' : 'hover:border-purple-400'}`
                        }`}>
                          {done && <CheckCircle2 size={13} className="text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-medium ${done ? 'line-through text-[#7d8590]' : 'text-[#e6edf3]'}`}>{t.titre}</div>
                          <div className="text-xs text-[#7d8590] mt-0.5">{t.description}</div>
                          <div className="text-xs text-[#7d8590] mt-1">{t.responsable}</div>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${CAT_COLORS[t.categorie] || 'text-gray-400 bg-gray-500/10'}`}>
                          {t.categorie}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VUE HEBDOMADAIRE */}
      {view === 'semaine' && (
        <div className="space-y-3">
          <div className="text-xs text-[#7d8590] text-center">
            Semaine du {format(weekStart, 'dd MMMM', { locale: fr })} au {format(addDays(weekStart, 4), 'dd MMMM yyyy', { locale: fr })}
          </div>
          {JOURS.slice(0, 5).map((jour, idx) => {
            const tachesJour = TACHES_HEBDOMADAIRES.filter(t => t.jour === jour);
            if (tachesJour.length === 0) return null;
            const dateJour = addDays(weekStart, idx);
            const isToday = format(dateJour, 'yyyy-MM-dd') === todayStr;
            return (
              <div key={jour} className={`card ${isToday ? 'border-amber-500/30 bg-amber-500/5' : ''}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`text-sm font-bold ${isToday ? 'text-amber-400' : 'text-[#e6edf3]'}`}>{jour}</div>
                  {isToday && <span className="text-[10px] bg-amber-500 text-black px-1.5 py-0.5 rounded-full font-bold">AUJOURD'HUI</span>}
                  <span className="text-xs text-[#7d8590] ml-auto">{format(dateJour, 'dd/MM')}</span>
                </div>
                <div className="space-y-2">
                  {tachesJour.map(t => (
                    <div key={t.id} className="flex items-center gap-3 p-2 rounded-lg bg-[#0d1117] border border-[#30363d]">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${t.equipe === 'A' ? 'bg-blue-500/20 text-blue-400' : t.equipe === 'B' ? 'bg-green-500/20 text-green-400' : 'bg-purple-500/20 text-purple-400'}`}>
                        Éq. {t.equipe}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-[#e6edf3] truncate">{t.titre}</div>
                        <div className="text-xs text-[#7d8590] truncate">{t.description}</div>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${CAT_COLORS[t.categorie] || 'text-gray-400 bg-gray-500/10'}`}>{t.categorie}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VUE ROTATION */}
      {view === 'rotation' && (
        <div className="space-y-4">
          <div className="card bg-amber-500/5 border-amber-500/20">
            <div className="flex items-center gap-2 mb-2">
              <RotateCcw size={16} className="text-amber-400" />
              <span className="text-sm font-semibold text-amber-400">Rotation semaine {semaine} (en cours)</span>
            </div>
            <p className="text-xs text-[#7d8590]">La rotation est cyclique sur 3 semaines pour assurer la polyvalence des équipes.</p>
          </div>

          {[1, 2, 3].map(sem => {
            const rot = ROTATION[(sem - 1) % 3];
            const isCurrent = sem === semaine;
            return (
              <div key={sem} className={`card ${isCurrent ? 'border-amber-500/30' : ''}`}>
                <div className={`font-rajdhani font-bold text-base mb-3 flex items-center gap-2 ${isCurrent ? 'text-amber-400' : 'text-[#e6edf3]'}`}>
                  <RotateCcw size={15} />
                  Semaine {sem} {isCurrent && <span className="text-[10px] bg-amber-500 text-black px-1.5 py-0.5 rounded-full">ACTUELLE</span>}
                </div>
                <div className="space-y-2">
                  {EQUIPES.map(eq => {
                    const personnel = PERSONNEL.filter(p => p.equipe === eq.id);
                    return (
                      <div key={eq.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-[#0d1117] border border-[#30363d]">
                        <div className={`font-bold text-sm w-16 shrink-0 ${eq.id === 'A' ? 'text-blue-400' : eq.id === 'B' ? 'text-green-400' : 'text-purple-400'}`}>
                          Éq. {eq.id}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-[#e6edf3] font-medium">{rot[eq.id]}</div>
                          <div className="text-xs text-[#7d8590] mt-0.5">{personnel.length} personnes</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
