import React, { useState, useEffect } from 'react';
import {
  Download,
  X,
  Smartphone,
  WifiOff,
  Zap,
  Share,
  PlusSquare,
  MoreVertical,
  CheckCircle2
} from 'lucide-react';

export function PWAInstallModal({ open, onClose, pwa }) {
  const [installing, setInstalling] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!open) {
      setStatusMessage('');
      setInstalling(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleInstallClick = async () => {
    if (!pwa.isInstallable) return;
    setInstalling(true);
    const result = await pwa.install();
    setInstalling(false);
    if (result.outcome === 'accepted') {
      setStatusMessage('App installed! Launch it anytime from your home screen.');
      setTimeout(() => onClose(), 1200);
    } else if (result.outcome === 'dismissed') {
      setStatusMessage('Installation cancelled. You can install anytime from the menu.');
    }
  };

  return (
    <div className="install-backdrop" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title" onClick={onClose}>
      <div className="install-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab-handle" aria-hidden="true" />

        <button type="button" className="install-close-btn" onClick={onClose} aria-label="Close install dialog">
          <X size={18} />
        </button>

        <div className="install-sheet-header">
          <div className="install-app-icon-wrap">
            <img src="/pwa-192x192.png" alt="AE EEE Prep app icon" className="install-app-icon" />
          </div>
          <div className="install-app-meta">
            <h2 id="pwa-install-title">AE EEE Prep</h2>
            <p className="install-app-sub">TNPSC / TNEB Assistant Engineer · Code 400</p>
            <div className="install-app-stats">
              <span>10 Units</span>
              <span aria-hidden="true">·</span>
              <span>88 Topics</span>
              <span aria-hidden="true">·</span>
              <span>600 PYQs</span>
            </div>
          </div>
        </div>

        <div className="install-features">
          <div className="install-feature-row">
            <div className="install-feature-icon"><Smartphone size={18} /></div>
            <div>
              <strong>Native Android App Feel</strong>
              <span>Opens full-screen from your home screen without browser bars.</span>
            </div>
          </div>
          <div className="install-feature-row">
            <div className="install-feature-icon"><WifiOff size={18} /></div>
            <div>
              <strong>Study Offline Anytime</strong>
              <span>Visited topics, formulas, diagrams, and PYQs stay cached on your device.</span>
            </div>
          </div>
          <div className="install-feature-row">
            <div className="install-feature-icon"><Zap size={18} /></div>
            <div>
              <strong>Fast Shortcuts & Lightweight</strong>
              <span>Jump straight into PYQ Bank, Mock Exam, or Revision in one tap.</span>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="install-status-note">
            <CheckCircle2 size={16} />
            <span>{statusMessage}</span>
          </div>
        )}

        {pwa.isInstallable ? (
          <div className="install-actions">
            <button type="button" className="install-btn-secondary" onClick={onClose}>
              Not now
            </button>
            <button
              type="button"
              className="install-btn-primary"
              onClick={handleInstallClick}
              disabled={installing}
            >
              <Download size={17} />
              <span>{installing ? 'Installing...' : 'Install App'}</span>
            </button>
          </div>
        ) : pwa.isIOS ? (
          <div className="install-guide-box">
            <div className="install-guide-title">Install on iPhone / iPad</div>
            <ol className="install-steps">
              <li>
                <Share size={15} />
                <span>Tap the <strong>Share</strong> icon in the Safari toolbar.</span>
              </li>
              <li>
                <PlusSquare size={15} />
                <span>Scroll down and select <strong>Add to Home Screen</strong>.</span>
              </li>
              <li>
                <CheckCircle2 size={15} />
                <span>Tap <strong>Add</strong> in the top-right corner to finish.</span>
              </li>
            </ol>
            <button type="button" className="install-btn-primary install-btn-full" onClick={onClose}>
              Got it
            </button>
          </div>
        ) : (
          <div className="install-guide-box">
            <div className="install-guide-title">
              {pwa.isAndroid ? 'Install on Android' : 'Add to Home Screen / Desktop'}
            </div>
            <ol className="install-steps">
              <li>
                <MoreVertical size={15} />
                <span>Tap the browser menu icon (<strong>⋮</strong>) in the top corner.</span>
              </li>
              <li>
                <Download size={15} />
                <span>Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
              </li>
              <li>
                <CheckCircle2 size={15} />
                <span>Confirm <strong>Install</strong> to place <strong>AE EEE Prep</strong> on your device.</span>
              </li>
            </ol>
            <button type="button" className="install-btn-primary install-btn-full" onClick={onClose}>
              Got it
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PWAInstallBanner({ pwa, onOpenModal }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || pwa.isInstalled || pwa.bannerDismissed) return null;

  return (
    <div className="install-floating-banner" role="region" aria-label="Install app prompt">
      <button type="button" className="install-banner-main" onClick={onOpenModal}>
        <img src="/pwa-192x192.png" alt="" className="install-banner-icon" />
        <div className="install-banner-text">
          <strong>Install AE EEE Prep</strong>
          <span>Get the full Android app experience</span>
        </div>
        <span className="install-banner-cta">
          <Download size={15} />
          <span>Install</span>
        </span>
      </button>
      <button
        type="button"
        className="install-banner-dismiss"
        onClick={pwa.dismissBanner}
        aria-label="Dismiss install prompt"
      >
        <X size={16} />
      </button>
    </div>
  );
}
