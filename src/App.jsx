import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleWorkspaceProvider } from './context/GoogleWorkspaceContext';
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

export default function App() {
  return (
    <GoogleWorkspaceProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/unit/:unitNumber" element={<UnitPage />} />
            <Route path="/unit/:unitNumber/animated-videos" element={<AnimatedVideosPage />} />
            <Route path="/unit/:unitNumber/animated-videos/:lessonSlug" element={<AnimatedVideosPage />} />
            <Route path="/topic/:slug" element={<TopicPage />} />
            <Route path="/pyq-bank" element={<PyqBankPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/exam/:attemptId" element={<ExamRunnerPage />} />
            <Route path="/revision" element={<RevisionPage />} />
            <Route path="/library" element={<DriveLibraryPage />} />
            <Route path="/reader/:fileId" element={<ReaderPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </GoogleWorkspaceProvider>
  );
}
