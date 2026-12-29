import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Pause, Play, Timer, X } from 'lucide-react';
import {
  cancelCountdownSession,
  completeCountdownSession,
  formatCountdownMMSS,
  getLiveRemainingSec,
  loadStudyMonitor,
  pauseCountdownSession,
  resumeCountdownSession
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

export default function ActiveSessionBar() {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => loadStudyMonitor().activeSession);
  const [remSec, setRemSec] = useState(() => getLiveRemainingSec(loadStudyMonitor().activeSession));

  useEffect(() => {
    const sync = () => {
      const s = loadStudyMonitor().activeSession;
      setSession(s);
      setRemSec(getLiveRemainingSec(s));
    };
    window.addEventListener('ae-eee-monitor-updated', sync);
    window.addEventListener('ae-eee-account-switched', sync);
    return () => {
      window.removeEventListener('ae-eee-monitor-updated', sync);
      window.removeEventListener('ae-eee-account-switched', sync);
    };
  }, []);

  useEffect(() => {
    if (!session || session.status !== 'running') return undefined;
    const t = setInterval(() => {
      setRemSec(getLiveRemainingSec(session));
    }, 1000);
    return () => clearInterval(t);
  }, [session]);

  if (!session) return null;

  const isRunning = session.status === 'running';
  const totalSec = Math.max(60, Number(session.targetMinutes || 25) * 60);
  const progressPct = Math.min(100, Math.round(((totalSec - remSec) / totalSec) * 100));

  return (
    <div className={`asb-bar ${isRunning ? 'is-running' : 'is-paused'}`} role="region" aria-label="Active study timer">
      <div className="asb-progress" style={{ width: `${progressPct}%` }} />
      <div className="asb-inner">
        <div className="asb-icon">
          <Timer size={16} />
        </div>
        <button
          type="button"
          className="asb-info"
          onClick={() => navigate(session.route || '/monitor')}
          title="Jump back to active study item"
        >
          <span className="asb-title">{session.title}</span>
          <span className="asb-sub">
            {isRunning ? 'Running countdown' : remSec === 0 ? 'Time up — mark done!' : 'Paused — reminders active'}
          </span>
        </button>
        <div className={`asb-clock ${remSec === 0 ? 'is-done' : ''}`}>
          {formatCountdownMMSS(remSec)}
        </div>
        <div className="asb-actions">
          {isRunning ? (
            <button
              type="button"
              className="asb-btn"
              onClick={() => pauseCountdownSession()}
              title="Pause timer"
              aria-label="Pause timer"
            >
              <Pause size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="asb-btn is-primary"
              onClick={() => {
                recordStudyHeartbeat();
                resumeCountdownSession();
              }}
              title="Resume timer"
              aria-label="Resume timer"
            >
              <Play size={14} />
            </button>
          )}
          <button
            type="button"
            className="asb-btn is-success"
            onClick={() => {
              recordStudyHeartbeat();
              completeCountdownSession();
            }}
            title="Complete & log session"
            aria-label="Complete session"
          >
            <CheckCircle2 size={14} />
          </button>
          <button
            type="button"
            className="asb-btn"
            onClick={() => navigate(session.route || '/monitor')}
            title="Open linked study page"
            aria-label="Open study page"
          >
            <ExternalLink size={13} />
          </button>
          <button
            type="button"
            className="asb-btn"
            onClick={() => cancelCountdownSession()}
            title="Dismiss timer"
            aria-label="Dismiss timer"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
