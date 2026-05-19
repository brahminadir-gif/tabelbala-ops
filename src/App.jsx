import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useState } from 'react';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Interventions from './pages/Interventions.jsx';
import NouvelleIntervention from './pages/NouvelleIntervention.jsx';
import InterventionDetail from './pages/InterventionDetail.jsx';
import Equipes from './pages/Equipes.jsx';
import Planning from './pages/Planning.jsx';
import HSE from './pages/HSE.jsx';
import Organigramme from './pages/Organigramme.jsx';
import Utilisateurs from './pages/Utilisateurs.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { getSession, logout } from './lib/auth.js';

export default function App() {
  const [user, setUser] = useState(() => getSession());

  const handleLogin  = (userData) => setUser(userData);
  const handleLogout = () => { logout(); setUser(null); };

  const toastConfig = {
    position: "top-center",
    toastOptions: {
      style: { background: '#1c2128', color: '#e6edf3', border: '1px solid #30363d' },
      success: { iconTheme: { primary: '#22c55e', secondary: '#0d1117' } },
      error:   { iconTheme: { primary: '#ef4444', secondary: '#0d1117' } },
    }
  };

  if (!user) return (
    <>
      <Toaster {...toastConfig} />
      <LoginPage onLogin={handleLogin} />
    </>
  );

  const isAdmin = user.role === 'admin' || user.role === 'chef_etablissement';

  return (
    <BrowserRouter>
      <Toaster {...toastConfig} />
      <Routes>
        <Route path="/" element={<Layout user={user} onLogout={handleLogout} />}>
          <Route index element={<Dashboard />} />
          <Route path="interventions" element={<Interventions />} />
          <Route path="interventions/nouvelle" element={<NouvelleIntervention />} />
          <Route path="interventions/:id" element={<InterventionDetail />} />
          <Route path="equipes" element={<Equipes />} />
          <Route path="planning" element={<Planning />} />
          <Route path="hse" element={<HSE />} />
          <Route path="organigramme" element={<Organigramme />} />
          {isAdmin && <Route path="utilisateurs" element={<Utilisateurs currentUser={user} />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
