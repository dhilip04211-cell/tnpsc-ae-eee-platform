import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FileQuestion,
  ClipboardCheck,
  RotateCcw,
  Menu,
  X,
  Sun,
  Moon,
  ChevronRight,
  Download,
  Layers,
  Home,
  FolderOpen,
  Cloud,
  Search,
  Activity
} from 'lucide-react';
import { api } from '../utils/api';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { PWAInstallModal, PWAInstallBanner } from './PWAInstallPrompt';
import OfflineIndicator from './OfflineIndicator';
import GlobalSearchModal from './GlobalSearchModal';
import AccountProfilePopover from './AccountProfilePopover';
import StudyNotificationDaemon from './StudyNotificationDaemon';
import NotificationBellPopover from './NotificationBellPopover';
import ActiveSessionBar from './ActiveSessionBar';

function getMobileTitle(pathname) {
  if (pathname === '/') return 'AE EEE Prep';
  if (pathname.includes('/animated-videos')) return 'Animated Videos';
  if (pathname.startsWith('/unit/')) {
    const num = pathname.split('/')[2];
    return `Unit ${num} Syllabus`;
  }
  if (pathname.startsWith('/topic/')) return 'Topic Study';
  if (pathname.startsWith('/pyq-bank')) return 'PYQ Bank';
  if (pathname.startsWith('/practice')) return 'Practice & Mock';
  if (pathname.startsWith('/exam/')) return 'Mock Exam';
  if (pathname.startsWith('/revision')) return 'Revision';
  if (pathname.startsWith('/library')) return 'Drive Library';
  if (pathname.startsWith('/reader/')) return 'Reader';
  if (pathname.startsWith('/monitor')) return 'Study Monitor';
  return 'AE EEE Prep';
}

export default function Layout({ children }) {
  const [units, setUnits] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('ae_theme') === 'dark');
  const location = useLocation();
  const pwa = usePWAInstall();
  const workspace = useGoogleWorkspace();

  const isExamRoute = location.pathname.startsWith('/exam/');
  const isReaderRoute = location.pathname.startsWith('/reader/');
  const isFullFocusRoute = isExamRoute || isReaderRoute;
  const isUnitsActive =
    location.pathname.startsWith('/unit/') || location.pathname.startsWith('/topic/');
  const mobileTitle = getMobileTitle(location.pathname);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('ae_theme', darkMode ? 'dark' : 'light');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', darkMode ? '#0b1220' : '#1e3a8a');
    }
  }, [darkMode]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const loadUnits = () => api.getUnits().then(d => setUnits(d.units || [])).catch(() => {});
    loadUnits();
    window.addEventListener('ae-eee-account-switched', loadUnits);
    return () => window.removeEventListener('ae-eee-account-switched', loadUnits);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleInstallTrigger = () => {
    setInstallModalOpen(true);
  };

  const overallPct = units.length
    ? Math.round(units.reduce((sum, u) => sum + Number(u.completionPct || 0), 0) / units.length)
    : 0;

  return (
    <div className={`app-shell ${isFullFocusRoute ? 'exam-route-shell' : ''} ${isReaderRoute ? 'reader-route-shell' : ''}`}>
      <StudyNotificationDaemon />
      <ActiveSessionBar />
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand-link">
            <img src="/pwa-192x192.png" alt="AE EEE Prep" className="brand-app-img" />
            <div>
              <div className="brand-title">TNEB / TNPSC AE</div>
              <div className="brand-subtitle">Code 400 · Electrical Engg</div>
            </div>
          </Link>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Preparation Hub</div>
          <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/pyq-bank" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <FileQuestion size={17} />
            <span>PYQ Question Bank</span>
          </NavLink>
          <NavLink to="/practice" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <ClipboardCheck size={17} />
            <span>Practice & Mock Exam</span>
          </NavLink>
          <NavLink to="/revision" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <RotateCcw size={17} />
            <span>Revision System</span>
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <FolderOpen size={17} />
            <span>Drive Library &amp; Sync</span>
          </NavLink>
          <NavLink to="/monitor" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Activity size={17} />
            <span>Monitor &amp; Progress</span>
          </NavLink>

          <div className="nav-section-label">Official Syllabus (10 Units)</div>
          <div className="unit-nav-list">
            {units.map(u => (
              <NavLink
                key={u.unitNumber}
                to={`/unit/${u.unitNumber}`}
                className={({ isActive }) => `nav-unit-item ${isActive ? 'active' : ''}`}
              >
                <div className="nav-unit-top">
                  <span className="unit-roman">Unit {u.romanNumeral}</span>
                  <span className="unit-qs-badge">{u.questionWeightage} Qs</span>
                </div>
                <div className="nav-unit-name">{u.title}</div>
                <div className="nav-unit-bar-wrap">
                  <div className="nav-unit-bar" style={{ width: `${u.completionPct || 0}%` }} />
                </div>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          {!pwa.isInstalled && (
            <button
              type="button"
              className="drawer-install-btn"
              onClick={() => {
                setMobileOpen(false);
                handleInstallTrigger();
              }}
            >
              <Download size={16} />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setDarkMode(d => !d)}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            <span>{darkMode ? 'Light Study Mode' : 'Dark Study Mode'}</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>
            <div className="mobile-appbar-title">{mobileTitle}</div>
            <div className="topbar-breadcrumb">
              <BookOpen size={16} className="text-primary" />
              <span>TNPSC Assistant Engineer (EEE) · Degree Standard Code 400</span>
              <ChevronRight size={14} className="muted-icon" />
              <span className="muted-text">200 Questions · 10 Units · 2024–2026 PYQs</span>
            </div>
          </div>

          <div className="topbar-right">
            <Link
              to="/monitor?tab=progress"
              className="topbar-prog-btn"
              title="Open Whole-App Diagrammatic Progress"
              aria-label={`Overall progress ${overallPct}%. Open Progress Diagrams.`}
            >
              <div className="topbar-prog-meta">
                <span>Progress</span>
                <strong>{overallPct}%</strong>
              </div>
              <div className="topbar-prog-track">
                <div className="topbar-prog-fill" style={{ width: `${overallPct}%` }} />
              </div>
            </Link>
            <NotificationBellPopover />
            <button
              type="button"
              className="gsearch-trigger-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search (Ctrl+K)"
              title="Search syllabus, PYQs, YCT notes & videos (Ctrl+K)"
            >
              <Search size={15} />
              <span className="gsearch-trigger-label">Search…</span>
              <kbd className="gsearch-kbd">Ctrl K</kbd>
            </button>
            <Link
              to="/library"
              className={`sync-topbar-btn sync-state-${
                workspace.isSignedIn ? workspace.syncStatus : 'offline'
              }`}
              title={
                workspace.isSignedIn
                  ? `Signed in as ${workspace.user?.email || 'Google User'} — Firebase backup ${workspace.backedUpToday ? 'done today' : 'ready'}`
                  : 'Sign in with Google for Firebase backup'
              }
            >
              <Cloud size={15} />
              <span className="sync-topbar-label">
                {workspace.isSignedIn
                  ? workspace.syncStatus === 'syncing'
                    ? 'Backing up…'
                    : workspace.backedUpToday
                      ? 'Backed Up'
                      : workspace.isOnline
                        ? 'Backup'
                        : 'Offline'
                  : 'Sign In'}
              </span>
            </Link>
            {!pwa.isInstalled && (
              <button
                type="button"
                className="install-topbar-btn"
                onClick={handleInstallTrigger}
                aria-label="Install web app"
                title="Install AE EEE Prep App"
              >
                <Download size={17} />
                <span className="install-topbar-label">Install App</span>
              </button>
            )}
            <Link to="/practice" className="btn btn-sm btn-primary desktop-mock-btn">
              Start 200-Q Mock
            </Link>
            <button
              type="button"
              className="mobile-theme-btn"
              onClick={() => setDarkMode(d => !d)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <AccountProfilePopover />
          </div>
        </header>

        <main className={`page-content ${isReaderRoute ? 'reader-page-content' : ''}`}>{children}</main>
      </div>

      {/* Android Material 3 Bottom Navigation Bar (hidden on desktop, exam, and reader) */}
      {!isFullFocusRoute && (
        <nav className="bottom-nav" aria-label="Bottom navigation">
          <NavLink to="/" end className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-pill">
              <Home size={20} />
            </span>
            <span className="bottom-nav-label">Home</span>
          </NavLink>

          <NavLink to="/library" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-pill">
              <FolderOpen size={20} />
            </span>
            <span className="bottom-nav-label">Library</span>
          </NavLink>

          <NavLink to="/pyq-bank" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-pill">
              <FileQuestion size={20} />
            </span>
            <span className="bottom-nav-label">PYQs</span>
          </NavLink>

          <NavLink to="/monitor" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-pill">
              <Activity size={20} />
            </span>
            <span className="bottom-nav-label">Monitor</span>
          </NavLink>

          <NavLink to="/practice" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-pill">
              <ClipboardCheck size={20} />
            </span>
            <span className="bottom-nav-label">Mock</span>
          </NavLink>

          <button
            type="button"
            className={`bottom-nav-item ${isUnitsActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(true)}
            aria-label="Browse 10 syllabus units"
          >
            <span className="bottom-nav-icon-pill">
              <Layers size={20} />
            </span>
            <span className="bottom-nav-label">Units</span>
          </button>
        </nav>
      )}

      {!isFullFocusRoute && (
        <PWAInstallBanner pwa={pwa} onOpenModal={handleInstallTrigger} />
      )}
      <PWAInstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        pwa={pwa}
      />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <OfflineIndicator />
    </div>
  );
}
