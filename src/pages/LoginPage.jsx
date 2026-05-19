import { useState } from 'react';
import { Zap, Delete, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginWithPin, ROLE_LABELS } from '../lib/auth';
import toast from 'react-hot-toast';

const PIN_KEYS = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('username'); // 'username' | 'pin'

  const handleKey = (key) => {
    if (key === '⌫') {
      setPin(p => p.slice(0, -1));
    } else if (key === '') {
      return;
    } else if (pin.length < 4) {
      const newPin = pin + key;
      setPin(newPin);
      if (newPin.length === 4) {
        handleLogin(newPin);
      }
    }
  };

  const handleLogin = async (pinValue) => {
    if (!username.trim()) { toast.error("Entrez votre identifiant"); return; }
    setLoading(true);
    const { user, error } = await loginWithPin(username, pinValue);
    setLoading(false);
    if (error) {
      toast.error(error);
      setPin('');
    } else {
      toast.success(`Bienvenue, ${user.prenom} ${user.nom} !`);
      onLogin(user);
    }
  };

  const handleNextStep = () => {
    if (!username.trim()) { toast.error("Entrez votre identifiant"); return; }
    setStep('pin');
    setPin('');
  };

  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center shadow-xl shadow-amber-500/30 mb-4">
            <Zap size={32} className="text-black" strokeWidth={2.5} />
          </div>
          <h1 className="font-rajdhani font-bold text-3xl text-amber-400 tracking-widest">TABELBALA OPS</h1>
          <p className="text-[#7d8590] text-sm mt-1">Centrale Sonelgaz — Authentification</p>
        </div>

        <div className="bg-[#161b22] border border-[#30363d] rounded-2xl p-6 shadow-2xl">

          {step === 'username' ? (
            <>
              <h2 className="text-[#e6edf3] font-semibold text-lg mb-1">Connexion</h2>
              <p className="text-[#7d8590] text-sm mb-5">Entrez votre identifiant</p>
              <input
                type="text"
                placeholder="Identifiant (ex: brahmi.nadir)"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleNextStep()}
                autoFocus
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-xl px-4 py-3 text-[#e6edf3] placeholder-[#7d8590] focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 text-sm mb-4"
              />
              <button
                onClick={handleNextStep}
                className="btn-primary w-full justify-center"
              >
                Continuer →
              </button>
            </>
          ) : (
            <>
              {/* Header step PIN */}
              <div className="flex items-center gap-3 mb-5">
                <button
                  onClick={() => { setStep('username'); setPin(''); }}
                  className="text-[#7d8590] hover:text-amber-400 text-xs"
                >← Retour</button>
                <div className="flex-1">
                  <p className="text-[#e6edf3] font-semibold text-sm">{username}</p>
                  <p className="text-[#7d8590] text-xs">Entrez votre PIN à 4 chiffres</p>
                </div>
              </div>

              {/* Affichage PIN */}
              <div className="flex justify-center gap-3 mb-6">
                {[0,1,2,3].map(i => (
                  <div
                    key={i}
                    className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-all duration-150 ${
                      i < pin.length
                        ? 'border-amber-500 bg-amber-500/20'
                        : 'border-[#30363d] bg-[#0d1117]'
                    }`}
                  >
                    {i < pin.length && (
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                    )}
                  </div>
                ))}
              </div>

              {/* Clavier PIN */}
              <div className="grid grid-cols-3 gap-2">
                {PIN_KEYS.map((key, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleKey(key)}
                    disabled={loading || key === ''}
                    className={`h-14 rounded-xl font-semibold text-xl transition-all duration-100 active:scale-95 ${
                      key === ''
                        ? 'opacity-0 cursor-default'
                        : key === '⌫'
                        ? 'bg-[#1c2128] border border-[#30363d] text-[#7d8590] hover:text-amber-400 hover:border-amber-500/30'
                        : 'bg-[#1c2128] border border-[#30363d] text-[#e6edf3] hover:bg-[#21262d] hover:border-amber-500/30 hover:text-amber-300'
                    }`}
                  >
                    {loading && key === '' ? <Loader2 size={18} className="animate-spin mx-auto" /> : key}
                  </button>
                ))}
              </div>

              {loading && (
                <div className="flex items-center justify-center gap-2 mt-4 text-amber-400 text-sm">
                  <Loader2 size={16} className="animate-spin" />
                  <span>Vérification...</span>
                </div>
              )}
            </>
          )}
        </div>

        <p className="text-center text-[#7d8590] text-xs mt-4">
          Sonelgaz PE / DRPO / Unité Béchar — Service Tabelbala
        </p>
      </div>
    </div>
  );
}
