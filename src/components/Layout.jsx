import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard, ClipboardList, Users, Calendar,
  ShieldCheck, GitBranch, Wifi, WifiOff, Menu, X,
  Zap, RefreshCw, Plus, LogOut, UserCog
} from 'lucide-react';
import { syncOfflineData } from '../lib/supabase';
import { ROLE_LABELS, ROLE_COLORS } from '../lib/auth';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { path: '/',             icon: LayoutDashboard, label: 'Tableau de bord', exact: true },
  { path: '/interventions',icon: ClipboardList,   label: 'Interventions' },
  { path: '/planning',     icon: Calendar,        label: 'Planning' },
  { path: '/equipes',      icon: Users,           label: 'Équipes' },
  { path: '/hse',          icon: ShieldCheck,     label: 'HSE' },
  { path: '/organigramme', icon: GitBranch,       label: 'Organigramme' },
];

export default function Layout({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin' || user?.role === 'chef_etablissement';

  useEffect(() => {
    const on  = () => { setOnline(true);  handleSync(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const handleSync = async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      const { synced } = await syncOfflineData();
      if (synced > 0) toast.success(`${synced} enregistrement(s) synchronisé(s)`);
    } catch (e) { console.error(e); }
    finally { setSyncing(false); }
  };

  const handleLogoutClick = () => {
    if (confirm('Voulez-vous vous déconnecter ?')) onLogout();
  };

  const Sidebar = ({ mobile = false }) => (
    <aside className={`${mobile ? 'w-72' : 'w-64'} h-full bg-[#161b22] border-r border-[#30363d] flex flex-col`}>
      {/* Logo */}
      <div className="px-5 py-4 border-b border-[#30363d] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Zap size={20} className="text-black" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-rajdhani font-bold text-base text-amber-400 leading-tight tracking-widest">TABELBALA</div>
            <div className="text-[10px] text-[#7d8590] tracking-wide uppercase">Centrale Sonelgaz</div>
          </div>
        </div>
        {mobile && (
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-[#1c2128] text-[#7d8590]">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            onClick={() => mobile && setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm'
                  : 'text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#1c2128] border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon size={17} strokeWidth={isActive ? 2.5 : 2} />
                <span className="font-medium">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        {/* Utilisateurs — admin seulement */}
        {isAdmin && (
          <NavLink
            to="/utilisateurs"
            onClick={() => mobile && setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  : 'text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#1c2128] border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <UserCog size={17} strokeWidth={isActive ? 2.5 : 2} />
                <span className="font-medium">Utilisateurs</span>
              </>
            )}
          </NavLink>
        )}
      </nav>

      {/* Quick Add */}
      <div className="px-3 pb-2">
        <button
          onClick={() => { navigate('/interventions/nouvelle'); mobile && setOpen(false); }}
          className="btn-primary w-full justify-center text-xs"
        >
          <Plus size={15} />
          Nouvelle intervention
        </button>
      </div>

      {/* Footer utilisateur */}
      <div className="px-4 py-3 border-t border-[#30363d] space-y-2">
        <div className="flex items-center justify-between">
          <div className={`flex items-center gap-1.5 text-xs ${online ? 'text-green-400' : 'text-orange-400'}`}>
            {online ? <Wifi size={12} /> : <WifiOff size={12} />}
            <span>{online ? 'En ligne' : 'Hors ligne'}</span>
          </div>
          {online && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="text-xs text-[#7d8590] hover:text-amber-400 transition-colors"
              title="Synchroniser"
            >
              <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
        {/* Info utilisateur + déconnexion */}
        <div className="flex items-center justify-between">
          <div className="text-[11px]">
            <span className="text-amber-500/80 font-semibold">{user?.prenom} {user?.nom}</span>
            <br />
            <span className={`${ROLE_COLORS[user?.role] || 'text-[#7d8590]'} text-[10px]`}>
              {ROLE_LABELS[user?.role] || user?.role}
            </span>
          </div>
          <button
            onClick={handleLogoutClick}
            className="p-1.5 rounded-lg text-[#7d8590] hover:text-red-400 hover:bg-red-400/10 transition-colors"
            title="Se déconnecter"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex fixed left-0 top-0 h-full z-40">
        <Sidebar />
      </div>

      {/* Mobile top bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between px-4 z-40">
        <button onClick={() => setOpen(true)} className="p-2 rounded-lg hover:bg-[#1c2128] text-[#7d8590]">
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-amber-500 rounded flex items-center justify-center">
            <Zap size={13} className="text-black" strokeWidth={3} />
          </div>
          <span className="font-rajdhani font-bold text-amber-400 tracking-widest text-base">TABELBALA OPS</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${online ? 'bg-green-400' : 'bg-orange-400'}`} />
          <button
            onClick={() => navigate('/interventions/nouvelle')}
            className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20"
          >
            <Plus size={16} />
          </button>
        </div>
      </header>

      {/* Mobile sidebar overlay */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative h-full animate-fadeIn">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Content */}
      <main className="lg:ml-64 min-h-screen">
        <div className="pt-14 lg:pt-0 px-4 py-5 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
