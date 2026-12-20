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
  Zap,
  ChevronRight
} from 'lucide-react';
import { api } from '../utils/api';

export default function Layout({ children }) {
  const [units, setUnits] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('ae_theme') === 'dark');
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('ae_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api.getUnits().then(d => setUnits(d.units || [])).catch(() => {});
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" className="brand-link">
            <div className="brand-icon">
              <Zap size={20} />
            </div>
            <div>
              <div className="brand-title">TNEB / TNPSC AE</div>
              <div className="brand-subtitle">Code 400 • Electrical Engg</div>
            </div>
          </Link>
          <button type="button" className="mobile-close-btn" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
            <X size={18} />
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
            <button type="button" className="mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={20} />
            </button>
            <div className="topbar-breadcrumb">
              <BookOpen size={16} className="text-primary" />
              <span>TNPSC Assistant Engineer (EEE) • Degree Standard Code 400</span>
              <ChevronRight size={14} className="muted-icon" />
              <span className="muted-text">200 Questions • 10 Units • 2024–2026 PYQs</span>
            </div>
          </div>
          <div className="topbar-right">
            <Link to="/practice" className="btn btn-sm btn-primary">
              Start 200-Q Mock
            </Link>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
