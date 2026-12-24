import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UniverseProvider, useUniverse } from './context/UniverseContext';
import AmbientUniverse from './components/AmbientUniverse';
import StorageAlertBanner from './components/StorageAlertBanner';
import WelcomeExperience from './components/WelcomeExperience';
import Layout from './components/Layout';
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

export default function App() {
  return (
    <UniverseProvider>
      <BrowserRouter>
        <AmbientUniverse />
        <StorageAlertBanner />
        <AppRoutes />
      </BrowserRouter>
    </UniverseProvider>
  );
}
