import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppShell } from '@/components/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { SubjectWorkspacePage } from '@/pages/SubjectWorkspacePage';
import { PyqAnalyzerPage } from '@/pages/PyqAnalyzerPage';
import { ImportantTopicsPage } from '@/pages/ImportantTopicsPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { SavedNotesPage } from '@/pages/SavedNotesPage';
import { AdminCmsPage } from '@/pages/AdminCmsPage';

const RequireAuth: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({
  children,
  adminOnly = false,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-obsidian-950 flex items-center justify-center text-sm text-slate-400">
        Verifying session...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <AppShell>{children}</AppShell>;
};

export function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" richColors theme="dark" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/onboarding"
            element={
              <RequireAuth>
                <OnboardingPage />
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/subjects/:subjectId"
            element={
              <RequireAuth>
                <SubjectWorkspacePage />
              </RequireAuth>
            }
          />
          <Route
            path="/pyq-analyzer"
            element={
              <RequireAuth>
                <PyqAnalyzerPage />
              </RequireAuth>
            }
          />
          <Route
            path="/important-topics"
            element={
              <RequireAuth>
                <ImportantTopicsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/assistant"
            element={
              <RequireAuth>
                <AssistantPage />
              </RequireAuth>
            }
          />
          <Route
            path="/saved-notes"
            element={
              <RequireAuth>
                <SavedNotesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminCmsPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
