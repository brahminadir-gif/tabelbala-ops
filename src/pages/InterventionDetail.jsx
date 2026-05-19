import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit2, Printer, Download, CheckCircle2,
  Clock, User, Wrench, ShieldCheck, Save, X, Trash2
} from 'lucide-react';
import { getIntervention, updateIntervention, deleteIntervention, getHSEValidation } from '../lib/supabase';
import { PRIORITES, STATUTS, PERSONNEL, fullName } from '../data/data';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import toast from 'react-hot-toast';

export default function InterventionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const printRef = useRef();
  const [item, setItem] = useState(null);
  const [hse, setHse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editStatut, setEditStatut] = useState(false);
  const [newStatut, setNewStatut] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getIntervention(id);
      setItem(data);
      setNewStatut(data?.statut || '');
      const hseData = await getHSEValidation(id);
      setHse(hseData);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleStatut = async () => {
    if (newStatut === item.statut) { setEditStatut(false); return; }
    try {
      const updated = await updateIntervention(id, { statut: newStatut });
      setItem(updated || { ...item, statut: newStatut });
      setEditStatut(false);
      toast.success('Statut mis à jour');
    } catch (e) { toast.error('Erreur mise à jour'); }
  };

  const handleDelete = async () => {
    if (!confirm('Supprimer cette intervention ? Cette action est irréversible.')) return;
    try {
      await deleteIntervention(id);
      toast.success('Intervention supprimée');
      navigate('/interventions');
    } catch (e) { toast.error('Erreur suppression'); }
  };

  const exportPDF = async () => {
    setGenerating(true);
    try {
      const el = printRef.current;
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW - 20;
      const imgH = (canvas.height * imgW) / canvas.width;
      let y = 10;
      if (imgH <= pageH - 20) {
        pdf.addImage(imgData, 'PNG', 10, y, imgW, imgH);
      } else {
        let remaining = imgH;
        let srcY = 0;
        while (remaining > 0) {
          const h = Math.min(remaining, pageH - 20);
          pdf.addImage(imgData, 'PNG', 10, y, imgW, imgH, '', 'FAST', 0);
          remaining -= h;
          srcY += h;
          if (remaining > 0) { pdf.addPage(); y = 10; }
        }
      }
      pdf.save(`intervention-${id.slice(0, 8)}.pdf`);
      toast.success('PDF généré avec succès');
    } catch (e) {
      toast.error('Erreur génération PDF');
      console.error(e);
    } finally { setGenerating(false); }
  };

  const printDoc = () => window.print();

  if (loading) return <div className="flex items-center justify-center h-60"><div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" /></div>;
  if (!item) return (
    <div className="card text-center py-10">
      <p className="text-[#7d8590]">Intervention introuvable</p>
      <button onClick={() => navigate('/interventions')} className="btn-secondary mx-auto mt-3"><ArrowLeft size={14} /> Retour</button>
    </div>
  );

  const prio  = PRIORITES.find(p => p.value === item.priorite) || PRIORITES[0];
  const stat  = STATUTS.find(s => s.value === item.statut) || STATUTS[0];
  const intervenants = (item.affectations || []).map(a => PERSONNEL.find(p => p.id === a.personnel_id)).filter(Boolean);

  const fmtDate = (d) => d ? format(new Date(d), 'dd MMMM yyyy à HH:mm', { locale: fr }) : '—';

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fadeIn">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="btn-secondary p-2"><ArrowLeft size={16} /></button>
          <div>
            <div className="text-xs text-[#7d8590] font-mono-custom">INT-{id?.slice(0, 8).toUpperCase()}</div>
            <h1 className="section-title">{item.titre || 'Intervention'}</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={exportPDF} disabled={generating} className="btn-secondary p-2.5" title="Exporter PDF">
            {generating ? <div className="w-4 h-4 border-2 border-[#7d8590] border-t-white rounded-full animate-spin" /> : <Download size={15} />}
          </button>
          <button onClick={printDoc} className="btn-secondary p-2.5" title="Imprimer"><Printer size={15} /></button>
          <button onClick={handleDelete} className="btn-danger p-2.5" title="Supprimer"><Trash2 size={15} /></button>
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={prio.badge}>{prio.label}</span>
        <span className={stat.badge}>{stat.icon} {stat.label}</span>
        {item.equipe && <span className={`badge ${item.equipe === 'A' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : item.equipe === 'B' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'}`}>Équipe {item.equipe}</span>}
        {hse && <span className="badge bg-green-500/10 text-green-400 border-green-500/20"><ShieldCheck size={10} /> HSE validé</span>}
      </div>

      {/* Statut rapide */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs text-[#7d8590] uppercase tracking-wider font-medium">Statut</div>
          <button onClick={() => setEditStatut(!editStatut)} className="text-xs text-amber-400 hover:underline flex items-center gap-1">
            <Edit2 size={11} /> Modifier
          </button>
        </div>
        {editStatut ? (
          <div className="flex gap-2">
            <select className="select flex-1 text-xs" value={newStatut} onChange={e => setNewStatut(e.target.value)}>
              {STATUTS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
            </select>
            <button onClick={handleStatut} className="btn-primary p-2"><Save size={14} /></button>
            <button onClick={() => setEditStatut(false)} className="btn-secondary p-2"><X size={14} /></button>
          </div>
        ) : (
          <div className={`flex items-center gap-2 text-sm font-medium ${
            item.statut === 'terminee' ? 'text-green-400' :
            item.statut === 'en_cours' ? 'text-blue-400' :
            item.statut === 'suspendue' ? 'text-orange-400' : 'text-[#7d8590]'
          }`}>
            <span className="text-base">{stat.icon}</span> {stat.label}
          </div>
        )}
      </div>

      {/* Fiche printable */}
      <div ref={printRef} className="bg-white text-gray-900 rounded-xl p-6 print:shadow-none print:p-4">
        {/* En-tête */}
        <div className="border-b-2 border-amber-500 pb-4 mb-4">
          <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold">Sonelgaz PE / DRPO / Unité Béchar / Service Tabelbala TAB1+TAB2</div>
          <div className="flex items-start justify-between mt-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900" style={{ fontFamily: 'Rajdhani, sans-serif' }}>FICHE D'INTERVENTION</h2>
              <div className="text-sm text-gray-600 mt-0.5">N° INT-{id?.slice(0, 8).toUpperCase()}</div>
            </div>
            <div className="text-right text-xs text-gray-500">
              <div>Tabelbala, le {format(new Date(), 'dd/MM/yyyy')}</div>
              <div className="mt-0.5">Créée : {fmtDate(item.created_at)}</div>
            </div>
          </div>
        </div>

        {/* Corps */}
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Priorité</div>
              <div className="font-bold text-gray-900 uppercase">{item.priorite}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Statut</div>
              <div className="font-bold text-gray-900">{stat.label}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Demandeur</div>
              <div className="text-gray-900">{item.demandeur || '—'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Date prévue</div>
              <div className="text-gray-900">{item.date_prevue || '—'}</div>
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Équipement / Zone</div>
            <div className="text-gray-900 font-medium">{item.equipement_nom || item.equipement_id || '—'}</div>
          </div>

          <div>
            <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Description</div>
            <div className="text-gray-900 leading-relaxed border rounded p-2 bg-gray-50">{item.description}</div>
          </div>

          <div>
            <div className="text-xs text-gray-500 uppercase font-semibold mb-1">Équipe / Intervenants</div>
            {intervenants.length > 0 ? (
              <div className="border rounded overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left p-2 font-semibold text-gray-700">Nom & Prénom</th>
                      <th className="text-left p-2 font-semibold text-gray-700">Rôle</th>
                      <th className="text-left p-2 font-semibold text-gray-700">Équipe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intervenants.map((p, i) => (
                      <tr key={p.id} className={i % 2 === 0 ? '' : 'bg-gray-50'}>
                        <td className="p-2 font-medium">{fullName(p)}</td>
                        <td className="p-2 text-gray-600">{p.role}</td>
                        <td className="p-2 text-gray-600">{p.equipe ? `Équipe ${p.equipe}` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="text-gray-500 italic">Aucun intervenant assigné</div>}
          </div>

          {item.duree_estimee && (
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Durée estimée</div>
              <div className="text-gray-900">{item.duree_estimee}</div>
            </div>
          )}

          {hse && (
            <div className="border rounded p-3 bg-green-50">
              <div className="text-xs font-bold text-green-700 uppercase mb-1">✅ Validation HSE</div>
              <div className="text-xs text-green-600">Validé par : {hse.validateur_nom} — {fmtDate(hse.created_at)}</div>
            </div>
          )}

          {item.notes && (
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-0.5">Notes</div>
              <div className="text-gray-700 text-xs leading-relaxed">{item.notes}</div>
            </div>
          )}

          {/* Signatures */}
          <div className="mt-6 pt-4 border-t grid grid-cols-3 gap-4 text-center">
            {['Responsable intervenant', 'Chef d\'Équipe', 'Visa Chef Établissement'].map(role => (
              <div key={role}>
                <div className="text-xs text-gray-500 mb-8">{role}</div>
                <div className="border-t border-gray-300 pt-1">
                  <div className="text-[10px] text-gray-400">{role === 'Visa Chef Établissement' ? 'BRAHMI Nadir' : '_______________'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Boutons actions PDF */}
      <div className="flex gap-3 pb-4">
        <button onClick={exportPDF} disabled={generating} className="btn-primary flex-1 justify-center">
          {generating ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Download size={15} />}
          Télécharger PDF
        </button>
        <button onClick={printDoc} className="btn-secondary flex-1 justify-center">
          <Printer size={15} /> Imprimer
        </button>
      </div>

      <style>{`@media print { .btn-primary, .btn-secondary, .btn-danger, header, aside { display: none !important; } }`}</style>
    </div>
  );
}
