import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UniverseProvider, useUniverse } from './context/UniverseContext';
import AmbientUniverse from './components/AmbientUniverse';
import StorageAlertBanner from './components/StorageAlertBanner';
import WelcomeExperience from './components/WelcomeExperience';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import MyDiaries from './pages/MyDiaries';
import DiaryEditor from './pages/DiaryEditor';
import TodayPlanner from './pages/TodayPlanner';
import TomorrowPlan from './pages/TomorrowPlan';
import HabitsPage from './pages/HabitsPage';
import MoodTracker from './pages/MoodTracker';
import MemoriesPage from './pages/MemoriesPage';
import GoalsPage from './pages/GoalsPage';
import SettingsPage from './pages/SettingsPage';

function AppRoutes() {
  const { state } = useUniverse();

  if (!state.hasOnboarded) {
    return <WelcomeExperience />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/diaries" element={<MyDiaries />} />
        <Route path="/diaries/:notebookId" element={<DiaryEditor />} />
        <Route path="/today" element={<TodayPlanner />} />
        <Route path="/tomorrow" element={<TomorrowPlan />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/mood" element={<MoodTracker />} />
        <Route path="/memories" element={<MemoriesPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

function AuthenticatedShell() {
  const { user, loading, recoveryMode } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 16,
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--accent-glow)',
          }}
        >
          <Sparkles size={26} color="#fff" />
        </div>
        <p className="font-display" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          Entering your universe...
        </p>
      </div>
    );
  }

  if (!user || recoveryMode) {
    return <AuthPage />;
  }

  const defaultDisplayName = user.user_metadata?.display_name || 'Traveler';

  return (
    <UniverseProvider key={user.id} userId={user.id} defaultDisplayName={defaultDisplayName}>
      <StorageAlertBanner />
      <AppRoutes />
    </UniverseProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AmbientUniverse />
        <AuthenticatedShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
