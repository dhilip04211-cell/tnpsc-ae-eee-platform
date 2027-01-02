import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { GoogleWorkspaceProvider } from './context/GoogleWorkspaceContext';
import { ToastProvider } from './context/ToastContext';
import GoogleAuthGate from './components/GoogleAuthGate';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import ResumeWhereLeftOff from './components/ResumeWhereLeftOff';
import DashboardPage from './pages/DashboardPage';

// Lazy-loaded routes for faster initial load (Code Splitting)
const UnitPage = lazy(() => import('./pages/UnitPage'));
const TopicPage = lazy(() => import('./pages/TopicPage'));
const PyqBankPage = lazy(() => import('./pages/PyqBankPage'));
const PracticePage = lazy(() => import('./pages/PracticePage'));
const ExamRunnerPage = lazy(() => import('./pages/ExamRunnerPage'));
const RevisionPage = lazy(() => import('./pages/RevisionPage'));
const DriveLibraryPage = lazy(() => import('./pages/DriveLibraryPage'));
const ReaderPage = lazy(() => import('./pages/ReaderPage'));
const AnimatedVideosPage = lazy(() => import('./pages/AnimatedVideosPage'));
const ExtraAnimatedVideosPage = lazy(() => import('./pages/ExtraAnimatedVideosPage'));
const MonitorPage = lazy(() => import('./pages/MonitorPage'));

function UnitAnimatedVideoRouter() {
  const { unitNumber } = useParams();
  const n = Number(unitNumber);
  if (n === 5) return <AnimatedVideosPage />;
  if (n >= 1 && n <= 10) return <ExtraAnimatedVideosPage />;
  return <AnimatedVideosPage />;
}

function GuardedRoutes() {
  const location = useLocation();
  return (
    <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<div className="loading-state">Loading page...</div>}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/unit/:unitNumber" element={<UnitPage />} />
          <Route path="/unit/:unitNumber/animated-videos" element={<UnitAnimatedVideoRouter />} />
          <Route path="/unit/:unitNumber/animated-videos/:lessonSlug" element={<UnitAnimatedVideoRouter />} />
          <Route path="/topic/:slug" element={<TopicPage />} />
          <Route path="/pyq-bank" element={<PyqBankPage />} />
          <Route path="/pyq-bank/drive" element={<Navigate to="/pyq-bank?tab=drive" replace />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/exam/:attemptId" element={<ExamRunnerPage />} />
          <Route path="/revision" element={<RevisionPage />} />
          <Route path="/mistakes" element={<Navigate to="/revision?tab=mistakes&focus=1" replace />} />
          <Route path="/formulas" element={<Navigate to="/revision?tab=formulas" replace />} />
          <Route path="/notes" element={<Navigate to="/revision?tab=yct-notes" replace />} />
          <Route path="/library" element={<DriveLibraryPage />} />
          <Route path="/reader/:fileId" element={<ReaderPage />} />
          <Route path="/monitor" element={<MonitorPage />} />
          <Route path="/notifications" element={<Navigate to="/monitor?tab=notifications" replace />} />
          <Route path="/wellbeing" element={<Navigate to="/monitor?tab=wellbeing" replace />} />
          <Route path="/sprints" element={<Navigate to="/monitor?section=sprints" replace />} />
          <Route path="/blueprint" element={<Navigate to="/monitor?tab=target150" replace />} />
          <Route path="/progress" element={<Navigate to="/monitor?tab=progress" replace />} />
          <Route path="/schedule" element={<Navigate to="/?attView=schedule#office-planner" replace />} />
          <Route path="/calendar" element={<Navigate to="/?attView=calendar#office-planner" replace />} />
          <Route path="/holidays" element={<Navigate to="/?attView=holidays#office-planner" replace />} />
          <Route path="/units" element={<Navigate to="/#units-section" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <GoogleWorkspaceProvider>
        <GoogleAuthGate>
          <BrowserRouter>
            <ResumeWhereLeftOff />
            <Layout>
              <GuardedRoutes />
            </Layout>
          </BrowserRouter>
        </GoogleAuthGate>
      </GoogleWorkspaceProvider>
    </ToastProvider>
  );
}
