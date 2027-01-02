import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookmarkCheck, Home, X } from 'lucide-react';
import {
  captureAndSaveResumePosition,
  clearResumePosition,
  getResumePosition,
  hasSessionResumeHandled,
  markSessionResumeHandled,
  scrollToResumeAnchor
} from '../utils/resumeTracker';

export default function ResumeWhereLeftOff() {
  const location = useLocation();
  const navigate = useNavigate();
  const [banner, setBanner] = useState(null);
  const routeRef = useRef(`${location.pathname}${location.search}${location.hash}`);
  const restoringRef = useRef(false);
  const bannerTimerRef = useRef(null);
  const cancelScrollRef = useRef(null);

  useEffect(() => {
    routeRef.current = `${location.pathname}${location.search}${location.hash}`;
  }, [location.pathname, location.search, location.hash]);

  const showBanner = useCallback((pos) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBanner(pos);
    bannerTimerRef.current = setTimeout(() => {
      setBanner(null);
    }, 6500);
  }, []);

  const performResume = useCallback(
    (pos, { forceNavigate = false } = {}) => {
      if (!pos?.route) return;
      const currentRoute = routeRef.current;
      const sameRoute = currentRoute === pos.route;
      const isMeaningful = pos.route !== '/' || pos.scrollY > 140 || Boolean(pos.anchorId);
      if (!isMeaningful) return;

      restoringRef.current = true;
      if (cancelScrollRef.current) cancelScrollRef.current();

      if (!sameRoute && (forceNavigate || location.pathname === '/')) {
        navigate(pos.route, { replace: true });
      }
      cancelScrollRef.current = scrollToResumeAnchor(pos, {
        onDone: () => {
          restoringRef.current = false;
        }
      });
      showBanner(pos);
    },
    [location.pathname, navigate, showBanner]
  );

  // 1. Auto-resume on fresh app open / tab reopen (only once per tab session)
  useEffect(() => {
    if (hasSessionResumeHandled()) return;
    markSessionResumeHandled();
    const saved = getResumePosition();
    if (!saved) return;
    // Only auto-redirect if user landed on the root home screen; if they opened a deep link directly, respect it!
    if (location.pathname === '/' && !location.search && !location.hash) {
      performResume(saved, { forceNavigate: true });
    } else if (`${location.pathname}${location.search}${location.hash}` === saved.route && saved.scrollY > 120) {
      performResume(saved, { forceNavigate: false });
    }
  }, []);

  // 2. Auto-resume immediately after signing back in / cloud restore brings a newer position
  useEffect(() => {
    const onCloudRestore = (e) => {
      const pos = e?.detail || getResumePosition();
      if (!pos?.route) return;
      if (location.pathname === '/' || e?.detail?.force === true) {
        performResume(pos, { forceNavigate: true });
      }
    };
    window.addEventListener('ae-eee-restore-resume', onCloudRestore);
    return () => window.removeEventListener('ae-eee-restore-resume', onCloudRestore);
  }, [location.pathname, performResume]);

  // 3. Track scroll, route changes, page hide/close, and tab backgrounding
  useEffect(() => {
    let scrollTimer = null;
    const captureNow = () => {
      if (restoringRef.current) return;
      captureAndSaveResumePosition(routeRef.current);
    };
    const onScroll = () => {
      if (restoringRef.current) return;
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(captureNow, 380);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') captureNow();
    };
    const onPageHide = () => captureNow();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);

    // Save once shortly after arriving at a new route
    const arriveTimer = setTimeout(captureNow, 650);

    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      clearTimeout(arriveTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (cancelScrollRef.current) cancelScrollRef.current();
    };
  }, []);

  if (!banner) return null;

  return (
    <div className="resume-toast-banner no-print" role="status" aria-live="polite">
      <div className="resume-toast-main">
        <BookmarkCheck size={16} />
        <span>
          Resumed: <strong>{banner.label || 'Last Reading Spot'}</strong>
          {banner.anchorType === 'question' ? ' (exact question)' : banner.anchorType === 'paragraph' ? ' (exact paragraph)' : ''}
        </span>
      </div>
      <div className="resume-toast-actions">
        <button
          type="button"
          className="resume-toast-btn"
          onClick={() => {
            clearResumePosition();
            setBanner(null);
            navigate('/');
          }}
        >
          <Home size={13} /> Home
        </button>
        <button
          type="button"
          className="resume-toast-close"
          onClick={() => setBanner(null)}
          aria-label="Dismiss resumed notice"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
