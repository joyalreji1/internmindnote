import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { AppProvider, useAppContext } from '@/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingView } from '@/components/OnboardingView';
import { Button } from '@/components/ui/primitives';

const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AcademicsPage = lazy(() =>
  import('@/pages/AcademicsPage').then((m) => ({ default: m.AcademicsPage }))
);
const AttendancePage = lazy(() =>
  import('@/pages/AttendancePage').then((m) => ({ default: m.AttendancePage }))
);
const GpaCalculatorPage = lazy(() =>
  import('@/pages/GpaCalculatorPage').then((m) => ({ default: m.GpaCalculatorPage }))
);
const ActivityPointsPage = lazy(() =>
  import('@/pages/ActivityPointsPage').then((m) => ({ default: m.ActivityPointsPage }))
);
const CertificatesPage = lazy(() =>
  import('@/pages/CertificatesPage').then((m) => ({ default: m.CertificatesPage }))
);
const ProjectsPage = lazy(() =>
  import('@/pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const InternshipsSkillsPage = lazy(() =>
  import('@/pages/InternshipsSkillsPage').then((m) => ({ default: m.InternshipsSkillsPage }))
);
const BacklogsPage = lazy(() =>
  import('@/pages/BacklogsPage').then((m) => ({ default: m.BacklogsPage }))
);
const PlannerPage = lazy(() =>
  import('@/pages/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);
const DocumentsPage = lazy(() =>
  import('@/pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const PwaUpdatePrompt: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-5 z-50 max-w-sm rounded-xl border border-border bg-card p-4 shadow-elevated flex items-center justify-between gap-3">
      <div className="text-xs">
        <p className="font-semibold text-foreground">App Update Ready</p>
        <p className="text-muted-foreground mt-0.5">Reload to use the latest offline build.</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
          Later
        </Button>
        <Button size="sm" onClick={() => updateServiceWorker(true)}>
          Reload
        </Button>
      </div>
    </div>
  );
};

const PageLoader: React.FC = () => (
  <div className="py-16 text-center text-sm text-muted-foreground">Loading module...</div>
);

const AppRoutes: React.FC = () => {
  const { profile, dbReady, resolvedTheme } = useAppContext();

  if (!dbReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Initializing local IndexedDB workspace...
      </div>
    );
  }

  return (
    <>
      <Toaster position="top-right" richColors theme={resolvedTheme} />
      <PwaUpdatePrompt />
      {!profile?.onboardingCompleted ? (
        <OnboardingView />
      ) : (
        <AppShell>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/academics" element={<AcademicsPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/gpa" element={<GpaCalculatorPage />} />
              <Route path="/activity-points" element={<ActivityPointsPage />} />
              <Route path="/certificates" element={<CertificatesPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/internships-skills" element={<InternshipsSkillsPage />} />
              <Route path="/backlogs" element={<BacklogsPage />} />
              <Route path="/planner" element={<PlannerPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      )}
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
