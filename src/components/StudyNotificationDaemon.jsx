import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, AlertTriangle, X, ArrowRight, HeartPulse, Clock } from 'lucide-react';
import { loadOfficeAttendance, resolveDayStatus, buildDailyTimetable } from '../utils/officeAttendance';
import { loadStudyGoals, getLocalDateKey } from '../utils/studyGoals';
import {
  checkAndTriggerDueNotifications,
  getPyqBatchProgress,
  markNotificationRead
} from '../utils/studyNotifications';
import {
  checkMonitorAndWellbeingAlerts,
  loadStudyMonitor,
  recordActiveStudyMinute
} from '../utils/studyMonitor';

export default function StudyNotificationDaemon() {
  const navigate = useNavigate();
  const [banner, setBanner] = useState(null);
  const lastInteractRef = useRef(Date.now());

  useEffect(() => {
    const touch = () => { lastInteractRef.current = Date.now(); };
    window.addEventListener('pointerdown', touch, { passive: true });
    window.addEventListener('keydown', touch, { passive: true });
    window.addEventListener('scroll', touch, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.removeEventListener('scroll', touch);
    };
  }, []);

  useEffect(() => {
    const onAlert = (e) => {
      const payload = e?.detail;
      if (!payload?.title) return;
      setBanner(payload);
    };
    window.addEventListener('ae-eee-study-alert', onAlert);
    return () => window.removeEventListener('ae-eee-study-alert', onAlert);
  }, []);

  // Auto-hide banners cleanly so nothing lingers across study sessions
  useEffect(() => {
    if (!banner) return undefined;
    const ms = ['avoidance', 'sprint'].includes(banner.kind) ? 20000 : 10000;
    const t = setTimeout(() => setBanner(null), ms);
    return () => clearTimeout(t);
  }, [banner]);

  // Active usage & wellbeing minute tracker (runs every 60s when visible + active or timer running)
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const mon = loadStudyMonitor();
      const recentlyActive = Date.now() - lastInteractRef.current < 3 * 60 * 1000;
      const runningTimer = mon.activeSession?.status === 'running';
      if (recentlyActive || runningTimer) {
        recordActiveStudyMinute();
      }
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Background check every 30s + when tab becomes visible
  useEffect(() => {
    const runCheck = () => {
      try {
        const att = loadOfficeAttendance();
        const goals = loadStudyGoals();
        const todayKey = getLocalDateKey();
        const dayInfo = resolveDayStatus(todayKey, att);
        const table = buildDailyTimetable(dayInfo.status, att.settings);
        const doneMap = att.slotProgressByDate?.[todayKey] || {};
        const studySlots = table.slots.filter((s) => s.kind !== 'office');
        const doneSlots = studySlots.filter((s) => doneMap[s.id]).length;
        const unfinishedSlotsToday = Math.max(0, studySlots.length - doneSlots);
        const carriedOverCount = (att.rescheduledQueue || []).filter((q) => !q.done && q.targetDate <= todayKey).length;
        const pyqProg = getPyqBatchProgress(todayKey);

        let examDaysLeft = null;
        if (goals.examDate) {
          const targetMs = new Date(`${goals.examDate}T00:00:00`).getTime();
          if (Number.isFinite(targetMs)) {
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            const diff = Math.ceil((targetMs - todayStart) / 86400000);
            if (diff >= 0) examDaysLeft = diff;
          }
        }

        const progressText = `Today: ${doneSlots}/${studySlots.length} blocks · ${pyqProg.pyqsDone}/25 PYQs`;
        checkAndTriggerDueNotifications({
          progressText,
          examDaysLeft,
          unfinishedSlotsToday,
          carriedOverCount
        })
          .then((fired) => {
            if (!fired) return checkMonitorAndWellbeingAlerts();
            return null;
          })
          .catch(() => {});
      } catch {
        // ignore transient errors
      }
    };

    const initial = setTimeout(runCheck, 8000);
    const interval = setInterval(runCheck, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') runCheck();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  if (!banner) return null;

  const isWarn = banner.kind === 'avoidance' || banner.kind === 'sprint';
  const isWell = banner.kind === 'wellbeing';
  const isTimer = banner.kind === 'countdown';

  const handleOpen = () => {
    const target = banner.route || '/monitor';
    if (banner.inboxId) markNotificationRead(banner.inboxId, true);
    setBanner(null);
    navigate(target);
  };

  return (
    <div
      className={`snc-floating-banner ${isWarn ? 'is-avoid' : isWell ? 'is-well' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="snc-fb-icon">
        {isWarn ? (
          <AlertTriangle size={18} />
        ) : isWell ? (
          <HeartPulse size={18} />
        ) : isTimer ? (
          <Clock size={18} />
        ) : (
          <BellRing size={18} />
        )}
      </div>
      <div className="snc-fb-content">
        <div className="snc-fb-top">
          <strong>{banner.title}</strong>
          {banner.timeLabel && <span className="snc-fb-time">{banner.timeLabel}</span>}
        </div>
        <p>{banner.body}</p>
        {banner.answer && (
          <div className="snc-fb-ans"><strong>Answer:</strong> {banner.answer}</div>
        )}
        <div className="snc-fb-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleOpen}>
            {banner.actionLabel || 'Study Now'} <ArrowRight size={13} />
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setBanner(null)}>
            Dismiss
          </button>
        </div>
      </div>
      <button
        type="button"
        className="snc-fb-close"
        aria-label="Close notification"
        onClick={() => setBanner(null)}
      >
        <X size={16} />
      </button>
    </div>
  );
}
