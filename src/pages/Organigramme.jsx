import { useState } from 'react';
import { Network, ChevronDown, ChevronRight, User } from 'lucide-react';
import { PERSONNEL, EQUIPES, fullName } from '../data/data';

const CAT_CONFIG = {
  direction:   { color: 'text-amber-400',  border: 'border-amber-500/40',  bg: 'bg-amber-500/10',  label: 'Direction' },
  maintenance: { color: 'text-orange-400', border: 'border-orange-500/40', bg: 'bg-orange-500/10', label: 'Maintenance' },
  chef_equipe: { color: 'text-blue-400',   border: 'border-blue-500/40',   bg: 'bg-blue-500/10',   label: "Chef d'Équipe" },
  technicien:  { color: 'text-purple-400', border: 'border-purple-500/40', bg: 'bg-purple-500/10', label: 'Technicien' },
  agent:       { color: 'text-cyan-400',   border: 'border-cyan-500/40',   bg: 'bg-cyan-500/10',   label: 'Agent Polyvalent' },
  hse:         { color: 'text-green-400',  border: 'border-green-500/40',  bg: 'bg-green-500/10',  label: 'Agent HSE' },
};

function Avatar({ p, size = 'md' }) {
  const conf = CAT_CONFIG[p.categorie] || CAT_CONFIG.agent;
  const s = size === 'lg' ? 'w-12 h-12 text-sm' : size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-xs';
  return (
    <div className={`${s} rounded-full flex items-center justify-center font-bold border-2 shrink-0 ${conf.bg} ${conf.color} ${conf.border}`}>
      {p.prenom[0]}{p.nom[0]}
    </div>
  );
}

function PersonNode({ p, compact = false }) {
  const conf = CAT_CONFIG[p.categorie] || CAT_CONFIG.agent;
  if (compact) return (
    <div className={`flex items-center gap-2 p-2 rounded-lg border ${conf.border} ${conf.bg}`}>
      <Avatar p={p} size="sm" />
      <div className="min-w-0">
        <div className={`text-xs font-semibold truncate ${conf.color}`}>{p.nom}</div>
        <div className="text-[10px] text-[#7d8590] truncate">{p.prenom}</div>
      </div>
    </div>
  );
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border-2 ${conf.border} ${conf.bg} min-w-[160px]`}>
      <Avatar p={p} size="lg" />
      <div>
        <div className={`font-bold text-sm ${conf.color}`}>{fullName(p)}</div>
        <div className="text-xs text-[#7d8590]">{p.role}</div>
        <div className={`text-[10px] font-semibold mt-0.5 ${conf.color} opacity-70`}>{conf.label}</div>
      </div>
    </div>
  );
}

function EquipeBlock({ equipe }) {
  const [open, setOpen] = useState(true);
  const chef = PERSONNEL.find(p => p.equipe === equipe.id && p.categorie === 'chef_equipe');
  const techs = PERSONNEL.filter(p => p.equipe === equipe.id && p.categorie === 'technicien');
  const agents = PERSONNEL.filter(p => p.equipe === equipe.id && p.categorie === 'agent');
  const colors = { A: { border: 'border-blue-500/30', bg: 'bg-blue-500/5', text: 'text-blue-400' }, B: { border: 'border-green-500/30', bg: 'bg-green-500/5', text: 'text-green-400' }, C: { border: 'border-purple-500/30', bg: 'bg-purple-500/5', text: 'text-purple-400' } };
  const c = colors[equipe.id];

  return (
    <div className={`rounded-xl border ${c.border} ${c.bg} overflow-hidden`}>
      <button onClick={() => setOpen(!open)} className="w-full p-3 flex items-center gap-3">
        <div className={`font-rajdhani font-bold text-lg w-8 h-8 rounded-lg flex items-center justify-center border ${c.border} ${c.text}`}>{equipe.id}</div>
        <div className="text-left flex-1">
          <div className={`font-bold text-sm ${c.text}`}>Équipe {equipe.id}</div>
          <div className="text-[10px] text-[#7d8590]">{equipe.affectation}</div>
        </div>
        <span className="text-xs text-[#7d8590] mr-1">{PERSONNEL.filter(p=>p.equipe===equipe.id).length} pers.</span>
        {open ? <ChevronDown size={15} className="text-[#7d8590]" /> : <ChevronRight size={15} className="text-[#7d8590]" />}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-3 border-t border-[#30363d]/50">
          {chef && (
            <div className="pt-2">
              <div className="text-[10px] text-[#7d8590] uppercase font-semibold mb-1.5">Chef d'équipe</div>
              <PersonNode p={chef} />
            </div>
          )}
          {techs.length > 0 && (
            <div>
              <div className="text-[10px] text-[#7d8590] uppercase font-semibold mb-1.5">Techniciens</div>
              <div className="space-y-1.5">{techs.map(p => <PersonNode key={p.id} p={p} compact />)}</div>
            </div>
          )}
          {agents.length > 0 && (
            <div>
              <div className="text-[10px] text-[#7d8590] uppercase font-semibold mb-1.5">Agents polyvalents ({agents.length})</div>
              <div className="grid grid-cols-2 gap-1.5">{agents.map(p => <PersonNode key={p.id} p={p} compact />)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Organigramme() {
  const [view, setView] = useState('visuel');
  const hseAgents = PERSONNEL.filter(p => p.categorie === 'hse');
  const direction = PERSONNEL.filter(p => ['direction','maintenance'].includes(p.categorie));

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="page-title flex items-center gap-2"><Network size={20} className="text-amber-400" /> Organigramme</h1>
        <p className="text-xs text-[#7d8590]">Centrale de Tabelbala — {PERSONNEL.length} personnels</p>
      </div>

      <div className="flex gap-1 bg-[#161b22] p-1 rounded-xl border border-[#30363d]">
        {[{v:'visuel',l:'Vue organigramme'},{v:'liste',l:'Vue liste'}].map(t => (
          <button key={t.v} onClick={() => setView(t.v)}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${view === t.v ? 'bg-amber-500 text-black' : 'text-[#7d8590] hover:text-[#e6edf3]'}`}>
            {t.l}
          </button>
        ))}
      </div>

      {view === 'visuel' && (
        <div className="space-y-4">
          {/* Direction */}
          <div className="card border-amber-500/20 bg-amber-500/5">
            <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold mb-2">Direction de la centrale</div>
            <div className="flex flex-col sm:flex-row gap-3">
              {direction.map(p => <PersonNode key={p.id} p={p} />)}
            </div>
          </div>

          {/* Connecteur visuel */}
          <div className="flex items-center gap-2 text-[#30363d]">
            <div className="h-px flex-1 border-t border-dashed border-[#30363d]" />
            <span className="text-[10px] text-[#7d8590] uppercase tracking-widest">Équipes terrain</span>
            <div className="h-px flex-1 border-t border-dashed border-[#30363d]" />
          </div>

          {/* Équipes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {EQUIPES.map(eq => <EquipeBlock key={eq.id} equipe={eq} />)}
          </div>

          {/* HSE */}
          <div className="flex items-center gap-2 text-[#30363d]">
            <div className="h-px flex-1 border-t border-dashed border-[#30363d]" />
            <span className="text-[10px] text-[#7d8590] uppercase tracking-widest">Sécurité HSE</span>
            <div className="h-px flex-1 border-t border-dashed border-[#30363d]" />
          </div>

          <div className="card border-green-500/20 bg-green-500/5">
            <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold mb-2">Agents HSE</div>
            <div className="flex flex-col sm:flex-row gap-2">
              {hseAgents.map(p => <PersonNode key={p.id} p={p} />)}
            </div>
          </div>
        </div>
      )}

      {view === 'liste' && (
        <div className="card space-y-0.5">
          {Object.entries(
            PERSONNEL.reduce((acc, p) => {
              const key = CAT_CONFIG[p.categorie]?.label || 'Autre';
              if (!acc[key]) acc[key] = [];
              acc[key].push(p);
              return acc;
            }, {})
          ).map(([cat, members]) => (
            <div key={cat}>
              <div className="text-[10px] text-[#7d8590] uppercase tracking-wider font-semibold py-2 border-b border-[#30363d]">{cat}</div>
              {members.map((p, i) => (
                <div key={p.id} className={`flex items-center gap-3 py-2.5 px-1 ${i < members.length - 1 ? 'border-b border-[#30363d]/50' : ''}`}>
                  <Avatar p={p} size="sm" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-[#e6edf3]">{fullName(p)}</span>
                    <span className="text-xs text-[#7d8590] ml-2">{p.role}</span>
                  </div>
                  {p.equipe && <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    p.equipe === 'A' ? 'bg-blue-500/10 text-blue-400' :
                    p.equipe === 'B' ? 'bg-green-500/10 text-green-400' : 'bg-purple-500/10 text-purple-400'
                  }`}>Éq. {p.equipe}</span>}
                  <div className={`w-2 h-2 rounded-full ${p.disponible ? 'bg-green-400' : 'bg-red-400'}`} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
