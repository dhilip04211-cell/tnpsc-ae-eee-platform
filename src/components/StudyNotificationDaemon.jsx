import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, AlertTriangle, X, ArrowRight } from 'lucide-react';
import { loadOfficeAttendance, resolveDayStatus, buildDailyTimetable } from '../utils/officeAttendance';
import { loadStudyGoals, getLocalDateKey } from '../utils/studyGoals';
import { checkAndTriggerDueNotifications, getPyqBatchProgress } from '../utils/studyNotifications';

export default function StudyNotificationDaemon() {
  const navigate = useNavigate();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const onAlert = (e) => {
      const payload = e?.detail;
      if (!payload?.title) return;
      setBanner(payload);
    };
    window.addEventListener('ae-eee-study-alert', onAlert);
    return () => window.removeEventListener('ae-eee-study-alert', onAlert);
  }, []);

  // Auto-hide non-avoidance banners after 18s (keep avoidance warning until dismissed/clicked!)
  useEffect(() => {
    if (!banner || banner.kind === 'avoidance') return;
    const t = setTimeout(() => setBanner(null), 18000);
    return () => clearTimeout(t);
  }, [banner]);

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
        }).catch(() => {});
      } catch {
        // ignore transient errors
      }
    };

    const initial = setTimeout(runCheck, 4000);
    const interval = setInterval(runCheck, 30000);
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

  const isWarn = banner.kind === 'avoidance';

  return (
    <div className={`snc-floating-banner ${isWarn ? 'is-avoid' : ''}`} role="status" aria-live="polite">
      <div className="snc-fb-icon">
        {isWarn ? <AlertTriangle size={18} /> : <BellRing size={18} />}
      </div>
      <div className="snc-fb-content">
        <strong>{banner.title}</strong>
        <p>{banner.body}</p>
        {banner.answer && (
          <div className="snc-fb-ans"><strong>Answer:</strong> {banner.answer}</div>
        )}
        <div className="snc-fb-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              const target = banner.route || '/';
              setBanner(null);
              navigate(target);
            }}
          >
            Study Now <ArrowRight size={13} />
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
