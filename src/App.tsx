import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { isConfigured } from './lib/supabase';
import Home from './pages/public/Home';
import RegistrationForm from './pages/public/RegistrationForm';
import Participant from './pages/public/Participant';
import Login from './pages/org/Login';
import OrgLayout from './pages/org/OrgLayout';
import Dashboard from './pages/org/Dashboard';
import Attractions from './pages/org/Attractions';
import RoutesPage from './pages/org/RoutesPage';
import Schedule from './pages/org/Schedule';
import Registrations from './pages/org/Registrations';
import Accommodation from './pages/org/Accommodation';
import Tasks from './pages/org/Tasks';
import QrCodes from './pages/org/QrCodes';
import Settings from './pages/org/Settings';

function NotConfigured() {
  return (
    <div className="center-page">
      <div className="card narrow">
        <h1>Stránka ešte nie je pripojená k databáze</h1>
        <p>
          Chýbajú nastavenia <code>VITE_SUPABASE_URL</code> a <code>VITE_SUPABASE_KEY</code>. Postup je v súbore{' '}
          <code>docs/NASTAVENIE.md</code>.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  if (!isConfigured) return <NotConfigured />;
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/prihlaska" element={<RegistrationForm />} />
          <Route path="/u/:token" element={<Participant />} />
          <Route path="/org/prihlasenie" element={<Login />} />
          <Route path="/org" element={<OrgLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="atrakcie" element={<Attractions />} />
            <Route path="trasy" element={<RoutesPage />} />
            <Route path="harmonogram" element={<Schedule />} />
            <Route path="prihlasky" element={<Registrations />} />
            <Route path="ubytovanie" element={<Accommodation />} />
            <Route path="ulohy" element={<Tasks />} />
            <Route path="qr" element={<QrCodes />} />
            <Route path="nastavenia" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  );
}
