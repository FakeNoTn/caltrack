import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { useProfileStore } from './store/profileStore';
import { usePwaStore } from './store/pwaStore';

import './themes/signal.css';
import './themes/bloom.css';
import './styles/base.css';

import Onboarding from './pages/Onboarding';
import Dashboard  from './pages/Dashboard';
import PhotoLog   from './pages/PhotoLog';
import ManualLog  from './pages/ManualLog';
import History    from './pages/History';
import Settings   from './pages/Settings';
import Layout     from './components/Layout';
import ToastContainer from './components/Toast';

function AppRoutes() {
  const { profile } = useProfileStore();

  if (!profile?.onboarded) {
    return (
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route element={<Layout />}>
        <Route path="/dashboard"  element={<Dashboard />} />
        <Route path="/log/photo"  element={<PhotoLog />} />
        <Route path="/log/manual" element={<ManualLog />} />
        <Route path="/history"    element={<History />} />
        <Route path="/settings"   element={<Settings />} />
      </Route>
      <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  const { setDeferredPrompt } = usePwaStore();

  React.useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [setDeferredPrompt]);

  return (
    <BrowserRouter>
      <AppRoutes />
      <ToastContainer />
    </BrowserRouter>
  );
}
