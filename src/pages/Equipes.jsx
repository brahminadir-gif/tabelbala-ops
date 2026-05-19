import { useState } from 'react';
import { Users, User, Shield, Wrench, ChevronDown, ChevronUp } from 'lucide-react';
import { PERSONNEL, EQUIPES, getEquipePersonnel, fullName } from '../data/data';

const CAT_CONFIG = {
  direction:   { label: 'Direction',          color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20' },
  maintenance: { label: 'Maintenance',         color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  chef_equipe: { label: "Chef d'équipe",       color: 'text-blue-400',   bg: 'bg-blue-500/10',   border: 'border-blue-500/20' },
  technicien:  { label: 'Technicien',          color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
  agent:       { label: 'Agent polyvalent',    color: 'text-cyan-400',   bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20' },
  hse:         { label: 'Agent HSE',           color: 'text-green-400',  bg: 'bg-green-500/10',  border: 'border-green-500/20' },
};

const EQUIPE_COLORS = { A: 'blue', B: 'green', C: 'purple' };

function PersonCard({ p }) {
  const conf = CAT_CONFIG[p.categorie] || CAT_CONFIG.agent;
  return (
    <div className={`flex items-center gap-3 p-2.5 rounded-lg border ${conf.border} ${conf.bg}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${conf.bg} ${conf.color} border ${conf.border}`}>
        {p.prenom[0]}{p.nom[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-[#e6edf3] truncate">{fullName(p)}</div>
        <div className={`text-xs ${conf.color}`}>{p.role}</div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full ${p.disponible ? 'bg-green-400' : 'bg-red-400'}`} />
        <span className="text-[10px] text-[#7d8590]">{p.disponible ? 'Dispo' : 'Indispo'}</span>
      </div>
    </div>
  );
}

function EquipeCard({ equipe }) {
  const [expanded, setExpanded] = useState(true);
  const membres = getEquipePersonnel(equipe.id);
  const chef = membres.find(m => m.categorie === 'chef_equipe');
  const techs = membres.filter(m => m.categorie === 'technicien');
  const agents = membres.filter(m => m.categorie === 'agent');
  const color = EQUIPE_COLORS[equipe.id];

  return (
    <div className={`card border-${color}-500/20`}>
      <button onClick={() => setExpanded(!expanded)} className="w-full">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center font-rajdhani font-bold text-lg text-${color}-400`}>
              {equipe.id}
            </div>
            <div className="text-left">
              <div className={`font-rajdhani font-bold text-base text-${color}-400`}>Équipe {equipe.id}</div>
              <div className="text-xs text-[#7d8590]">{equipe.affectation}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#7d8590]">{membres.length} pers.</span>
            {expanded ? <ChevronUp size={16} className="text-[#7d8590]" /> : <ChevronDown size={16} className="text-[#7d8590]" />}
          </div>
        </div>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          {chef && (
            <div>
              <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold mb-1.5">Chef d'équipe</div>
              <PersonCard p={chef} />
            </div>
          )}
          {techs.length > 0 && (
            <div>
              <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold mb-1.5">Techniciens ({techs.length})</div>
              <div className="space-y-1.5">{techs.map(p => <PersonCard key={p.id} p={p} />)}</div>
            </div>
          )}
          {agents.length > 0 && (
            <div>
              <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold mb-1.5">Agents polyvalents ({agents.length})</div>
              <div className="space-y-1.5">{agents.map(p => <PersonCard key={p.id} p={p} />)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Equipes() {
  const [tab, setTab] = useState('equipes');
  const hseAgents = PERSONNEL.filter(p => p.categorie === 'hse');
  const direction = PERSONNEL.filter(p => p.categorie === 'direction' || p.categorie === 'maintenance');
  const total = PERSONNEL.length;
  const disponibles = PERSONNEL.filter(p => p.disponible).length;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="page-title">Gestion des équipes</h1>
        <div className="flex items-center gap-4 mt-1 text-xs text-[#7d8590]">
          <span className="flex items-center gap-1"><Users size={12} /> {total} personnels</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-400" /> {disponibles} disponibles</span>
          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-400" /> {total - disponibles} indisponibles</span>
        </div>
      </div>

      {/* Stats rapides */}
      <div className="grid grid-cols-3 gap-3">
        {EQUIPES.map(eq => {
          const mb = getEquipePersonnel(eq.id);
          const color = EQUIPE_COLORS[eq.id];
          return (
            <div key={eq.id} className={`card-sm text-center border-${color}-500/20`}>
              <div className={`font-rajdhani font-bold text-2xl text-${color}-400`}>{mb.length}</div>
              <div className={`text-[10px] font-bold text-${color}-400`}>Éq. {eq.id}</div>
              <div className="text-[10px] text-[#7d8590] mt-0.5">{mb.filter(p => p.disponible).length} dispo</div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#161b22] p-1 rounded-xl border border-[#30363d]">
        {[{v:'equipes',l:'Équipes terrain'},{v:'direction',l:'Direction'},{v:'hse',l:'HSE'}].map(t => (
          <button key={t.v} onClick={() => setTab(t.v)}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === t.v ? 'bg-amber-500 text-black' : 'text-[#7d8590] hover:text-[#e6edf3]'}`}>
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'equipes' && (
        <div className="space-y-3">
          {EQUIPES.map(eq => <EquipeCard key={eq.id} equipe={eq} />)}
        </div>
      )}

      {tab === 'direction' && (
        <div className="card space-y-3">
          <div className="section-title">Direction & Maintenance</div>
          <div className="space-y-2">
            {direction.map(p => <PersonCard key={p.id} p={p} />)}
          </div>
        </div>
      )}

      {tab === 'hse' && (
        <div className="card space-y-3">
          <div className="section-title flex items-center gap-2">
            <Shield size={16} className="text-green-400" /> Agents HSE
          </div>
          <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3 text-xs text-green-400">
            Les agents HSE valident toutes les interventions avant démarrage. Leur visa est obligatoire pour les interventions Urgentes et Critiques.
          </div>
          <div className="space-y-2">
            {hseAgents.map(p => <PersonCard key={p.id} p={p} />)}
          </div>
        </div>
      )}
    </div>
  );
}
