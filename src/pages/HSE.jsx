import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Shield, CheckCircle2, AlertTriangle, PenLine, Save, Search, RefreshCw
} from 'lucide-react';
import { createHSEValidation, getInterventions } from '../lib/supabase';
import { EPI_LISTE, RISQUES, PERSONNEL, getHSEAgents, fullName } from '../data/data';
import toast from 'react-hot-toast';

export default function HSE() {
  const [searchParams] = useSearchParams();
  const interventionIdParam = searchParams.get('intervention');

  const [interventions, setInterventions] = useState([]);
  const [selectedIntervention, setSelectedIntervention] = useState(null);
  const [search, setSearch] = useState('');
  const [step, setStep] = useState(1); // 1: sélection, 2: EPI, 3: risques, 4: validation

  const [epiChecks, setEpiChecks] = useState({});
  const [risqueChecks, setRisqueChecks] = useState({});
  const [zoneSecurisee, setZoneSecurisee] = useState(false);
  const [analyseRisque, setAnalyseRisque] = useState('');
  const [validateurId, setValidateurId] = useState('');
  const [observation, setObservation] = useState('');
  const [saving, setSaving] = useState(false);
  const [validated, setValidated] = useState(false);

  const hseAgents = getHSEAgents();

  useEffect(() => {
    loadInterventions();
  }, []);

  useEffect(() => {
    if (interventionIdParam && interventions.length > 0) {
      const found = interventions.find(i => i.id === interventionIdParam);
      if (found) { setSelectedIntervention(found); setStep(2); }
    }
  }, [interventionIdParam, interventions]);

  const loadInterventions = async () => {
    try {
      const data = await getInterventions();
      setInterventions((data || []).filter(i => i.statut !== 'terminee'));
    } catch (e) { console.error(e); }
  };

  const toggleEpi = (id) => setEpiChecks(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleRisque = (id) => setRisqueChecks(prev => ({ ...prev, [id]: !prev[id] }));

  const allEpiChecked = EPI_LISTE.slice(0, 5).every(e => epiChecks[e.id]);
  const risquesIdentifies = Object.keys(risqueChecks).filter(k => risqueChecks[k]).length;

  const handleValidate = async () => {
    if (!validateurId) { toast.error('Sélectionner le validateur HSE'); return; }
    if (!allEpiChecked) { toast.error('EPI obligatoires non cochés'); return; }
    if (!zoneSecurisee) { toast.error('Confirmer la sécurisation de la zone'); return; }

    setSaving(true);
    try {
      const validateur = PERSONNEL.find(p => p.id === validateurId);
      await createHSEValidation({
        intervention_id: selectedIntervention?.id || null,
        epi: epiChecks,
        risques: risqueChecks,
        analyse_risque: analyseRisque,
        zone_securisee: zoneSecurisee,
        validateur_id: validateurId,
        validateur_nom: fullName(validateur),
        observation,
        date: new Date().toISOString(),
      });
      setValidated(true);
      toast.success('✅ Validation HSE enregistrée avec succès');
    } catch (e) {
      toast.error('Erreur enregistrement HSE');
      console.error(e);
    } finally { setSaving(false); }
  };

  const reset = () => {
    setSelectedIntervention(null); setStep(1);
    setEpiChecks({}); setRisqueChecks({});
    setZoneSecurisee(false); setAnalyseRisque(''); setValidateurId(''); setObservation('');
    setValidated(false);
  };

  const filtered = interventions.filter(i => {
    const q = search.toLowerCase();
    return !q || (i.titre || '').toLowerCase().includes(q) || (i.equipement_nom || '').toLowerCase().includes(q);
  });

  const STEPS = ['Intervention', 'EPI', 'Risques', 'Validation'];

  if (validated) return (
    <div className="max-w-lg mx-auto animate-fadeIn">
      <div className="card text-center py-10 space-y-4">
        <div className="w-16 h-16 bg-green-500/10 border-2 border-green-500/30 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 size={36} className="text-green-400" />
        </div>
        <div>
          <h2 className="section-title text-green-400">Validation HSE confirmée</h2>
          <p className="text-sm text-[#7d8590] mt-1">
            {selectedIntervention ? `Intervention : ${selectedIntervention.titre || selectedIntervention.id.slice(0, 8)}` : 'Validation générale'}
          </p>
          <p className="text-xs text-[#7d8590] mt-1">Validé par : {fullName(PERSONNEL.find(p => p.id === validateurId))}</p>
        </div>
        <button onClick={reset} className="btn-primary mx-auto">
          <Shield size={15} /> Nouvelle validation
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="page-title flex items-center gap-2"><Shield size={22} className="text-green-400" /> Module HSE</h1>
        <p className="text-xs text-[#7d8590]">Checklist sécurité obligatoire avant toute intervention</p>
      </div>

      {/* Progression */}
      <div className="card">
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => {
            const num = i + 1;
            const active = step === num;
            const done = step > num;
            return (
              <div key={s} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                    done   ? 'border-green-500 bg-green-500 text-white' :
                    active ? 'border-amber-500 bg-amber-500/10 text-amber-400' :
                             'border-[#30363d] text-[#7d8590]'
                  }`}>
                    {done ? '✓' : num}
                  </div>
                  <div className={`text-[10px] mt-1 font-medium ${active ? 'text-amber-400' : done ? 'text-green-400' : 'text-[#7d8590]'}`}>{s}</div>
                </div>
                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-1 mb-4 transition-all ${step > num ? 'bg-green-500' : 'bg-[#30363d]'}`} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* ÉTAPE 1 : Sélection intervention */}
      {step === 1 && (
        <div className="card space-y-3">
          <div className="section-title">Intervention concernée</div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d8590]" />
            <input className="input pl-9 text-sm" placeholder="Rechercher…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {filtered.map(i => (
              <div
                key={i.id}
                onClick={() => { setSelectedIntervention(i); setStep(2); }}
                className={`p-3 rounded-lg border cursor-pointer transition-all hover:border-amber-500/30 ${
                  selectedIntervention?.id === i.id ? 'border-amber-500/50 bg-amber-500/5' : 'border-[#30363d]'
                }`}
              >
                <div className="text-sm font-medium text-[#e6edf3]">{i.titre || 'Intervention #' + i.id?.slice(0,8)}</div>
                <div className="text-xs text-[#7d8590]">{i.equipement_nom} · {i.priorite}</div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-4 text-[#7d8590] text-sm">Aucune intervention active</div>
            )}
          </div>
          <button onClick={() => setStep(2)} className="btn-secondary w-full justify-center text-sm">
            Validation sans intervention spécifique
          </button>
        </div>
      )}

      {/* ÉTAPE 2 : EPI */}
      {step === 2 && (
        <div className="card space-y-4">
          <div className="section-title flex items-center gap-2">
            <Shield size={16} className="text-green-400" /> Équipements de Protection Individuelle
          </div>
          {selectedIntervention && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5 text-xs">
              <span className="text-amber-400 font-semibold">Intervention :</span>
              <span className="text-[#e6edf3] ml-1">{selectedIntervention.titre || selectedIntervention.id?.slice(0,8)}</span>
            </div>
          )}
          <div className="space-y-2">
            {EPI_LISTE.map(epi => {
              const required = EPI_LISTE.indexOf(epi) < 5;
              return (
                <label key={epi.id} className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer border transition-all ${
                  epiChecks[epi.id] ? 'border-green-500/30 bg-green-500/5' : required ? 'border-red-500/20' : 'border-[#30363d]'
                }`}>
                  <input type="checkbox" checked={!!epiChecks[epi.id]} onChange={() => toggleEpi(epi.id)} className="accent-green-500 w-4 h-4 shrink-0" />
                  <span className="text-sm text-[#e6edf3] flex-1">{epi.label}</span>
                  {required && <span className="text-[10px] text-red-400 font-bold shrink-0">OBLIGATOIRE</span>}
                </label>
              );
            })}
          </div>
          {!allEpiChecked && (
            <div className="flex items-center gap-2 text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-lg p-2.5">
              <AlertTriangle size={13} className="shrink-0" />
              Tous les EPI obligatoires doivent être cochés avant de continuer
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="btn-secondary flex-1 justify-center text-sm">← Retour</button>
            <button onClick={() => setStep(3)} className="btn-primary flex-1 justify-center text-sm">Suivant →</button>
          </div>
        </div>
      )}

      {/* ÉTAPE 3 : Analyse risques */}
      {step === 3 && (
        <div className="card space-y-4">
          <div className="section-title flex items-center gap-2">
            <AlertTriangle size={16} className="text-orange-400" /> Analyse des risques
          </div>
          <div>
            <label className="label">Risques identifiés</label>
            <div className="space-y-2">
              {RISQUES.map(r => (
                <label key={r.id} className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer border transition-all ${
                  risqueChecks[r.id] ? 'border-orange-500/30 bg-orange-500/5' : 'border-[#30363d]'
                }`}>
                  <input type="checkbox" checked={!!risqueChecks[r.id]} onChange={() => toggleRisque(r.id)} className="accent-orange-500 w-4 h-4 shrink-0" />
                  <span className="text-sm text-[#e6edf3]">{r.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Mesures de prévention prises</label>
            <textarea
              className="input resize-none text-sm"
              rows={3}
              placeholder="Décrire les mesures de sécurité appliquées…"
              value={analyseRisque}
              onChange={e => setAnalyseRisque(e.target.value)}
            />
          </div>
          <div>
            <label className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer border transition-all ${
              zoneSecurisee ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/20'
            }`}>
              <input type="checkbox" checked={zoneSecurisee} onChange={() => setZoneSecurisee(!zoneSecurisee)} className="accent-green-500 w-4 h-4 shrink-0" />
              <div>
                <span className="text-sm font-medium text-[#e6edf3]">Zone de travail sécurisée et balisée</span>
                <div className="text-xs text-[#7d8590]">Consignation, balisage, accès restreint</div>
              </div>
              <span className="text-[10px] text-red-400 font-bold ml-auto shrink-0">OBLIGATOIRE</span>
            </label>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="btn-secondary flex-1 justify-center text-sm">← Retour</button>
            <button onClick={() => setStep(4)} className="btn-primary flex-1 justify-center text-sm">Suivant →</button>
          </div>
        </div>
      )}

      {/* ÉTAPE 4 : Validation & Signature */}
      {step === 4 && (
        <div className="card space-y-4">
          <div className="section-title flex items-center gap-2">
            <PenLine size={16} className="text-amber-400" /> Validation & Visa HSE
          </div>
          {/* Récap */}
          <div className="bg-[#0d1117] rounded-lg p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#7d8590]">EPI obligatoires</span>
              <span className={allEpiChecked ? 'text-green-400 font-semibold' : 'text-red-400'}>
                {allEpiChecked ? '✅ Complet' : '❌ Incomplet'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7d8590]">Risques identifiés</span>
              <span className="text-amber-400 font-semibold">{risquesIdentifies} risque(s)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7d8590]">Zone sécurisée</span>
              <span className={zoneSecurisee ? 'text-green-400 font-semibold' : 'text-red-400'}>
                {zoneSecurisee ? '✅ Oui' : '❌ Non'}
              </span>
            </div>
          </div>

          <div>
            <label className="label">Agent HSE validateur *</label>
            <select className="select" value={validateurId} onChange={e => setValidateurId(e.target.value)}>
              <option value="">Sélectionner l'agent HSE…</option>
              {hseAgents.map(p => <option key={p.id} value={p.id}>{fullName(p)} — {p.role}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Observations (optionnel)</label>
            <textarea className="input resize-none text-sm" rows={2} placeholder="Remarques, restrictions…" value={observation} onChange={e => setObservation(e.target.value)} />
          </div>

          {!allEpiChecked || !zoneSecurisee ? (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              <AlertTriangle size={14} className="shrink-0" />
              Checklist incomplète — Impossible de valider. Vérifier les EPI et la sécurisation de zone.
            </div>
          ) : null}

          <div className="flex gap-2">
            <button onClick={() => setStep(3)} className="btn-secondary flex-1 justify-center text-sm">← Retour</button>
            <button
              onClick={handleValidate}
              disabled={saving || !allEpiChecked || !zoneSecurisee}
              className="btn-primary flex-[2] justify-center text-sm disabled:opacity-50"
            >
              {saving ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Save size={14} />}
              {saving ? 'Enregistrement…' : 'Valider HSE'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
