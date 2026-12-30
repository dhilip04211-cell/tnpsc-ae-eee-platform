import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { GoogleWorkspaceProvider } from './context/GoogleWorkspaceContext';
import { ToastProvider } from './context/ToastContext';
import GoogleAuthGate from './components/GoogleAuthGate';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UnitPage from './pages/UnitPage';
import TopicPage from './pages/TopicPage';
import PyqBankPage from './pages/PyqBankPage';
import PracticePage from './pages/PracticePage';
import ExamRunnerPage from './pages/ExamRunnerPage';
import RevisionPage from './pages/RevisionPage';
import DriveLibraryPage from './pages/DriveLibraryPage';
import ReaderPage from './pages/ReaderPage';
import AnimatedVideosPage from './pages/AnimatedVideosPage';
import ExtraAnimatedVideosPage from './pages/ExtraAnimatedVideosPage';
import MonitorPage from './pages/MonitorPage';

function UnitAnimatedVideoRouter() {
  const { unitNumber } = useParams();
  const n = Number(unitNumber);
  if (n === 5) return <AnimatedVideosPage />;
  if (n >= 1 && n <= 10) return <ExtraAnimatedVideosPage />;
  return <AnimatedVideosPage />;
}

export default function App() {
  return (
    <ToastProvider>
      <GoogleWorkspaceProvider>
        <GoogleAuthGate>
          <BrowserRouter>
            <Layout>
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
            </Layout>
          </BrowserRouter>
        </GoogleAuthGate>
      </GoogleWorkspaceProvider>
    </ToastProvider>
  );
}

