import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  Zap,
  Play,
  WifiOff,
  RotateCcw,
  BookOpen,
  Sigma
} from 'lucide-react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import {
  buildSmartDailyPlan,
  setSmartPlanDuration,
  toggleSmartPlanBlock
} from '../utils/smartDailyPlan';
import { startCountdownSession } from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

function blockIcon(type) {
  if (type === 'mistakes') return <RotateCcw size={16} />;
  if (type === 'drill') return <Zap size={16} />;
  if (type === 'formulas') return <Sigma size={16} />;
  return <BookOpen size={16} />;
}

export default function SmartDailyPlannerCard({ units = [], recentMocks = [] }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [tick, setTick] = useState(0);
  const [launchingDrill, setLaunchingDrill] = useState(false);

  const plan = useMemo(
    () => buildSmartDailyPlan({ units, recentMocks }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [units, recentMocks, tick]
  );

  const handleDuration = (mins) => {
    setSmartPlanDuration(mins);
    setTick((t) => t + 1);
  };

  const handleToggleBlock = (blockId) => {
    toggleSmartPlanBlock(blockId);
    setTick((t) => t + 1);
  };

  const handleQuickDrill = async (block) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(`Offline mode: opening Unit ${plan.focusUnit?.romanNumeral || block.unitNumber} saved YCT set.`, 'info');
      navigate(block.to);
      return;
    }
    setLaunchingDrill(true);
    try {
      const res = await api.createPracticeExam({
        mode: 'unit',
        unitNumber: block.unitNumber,
        count: block.drillCount || 10,
        sourceMix: 'all_with_yct',
        negativeMarking: 0,
        durationMinutes: Math.max(8, block.drillCount || 10)
      });
      if (res?.attemptId) {
        navigate(`/exam/${res.attemptId}`);
      } else {
        navigate(block.to);
      }
    } catch {
      showToast('Starting offline Unit YCT drill instead.', 'info');
      navigate(block.to);
    } finally {
      setLaunchingDrill(false);
    }
  };

  return (
    <section className="smart-plan-card" aria-label="Smart Daily Revision Planner">
      <div className="smart-plan-head">
        <div className="smart-plan-title-wrap">
          <div className="smart-plan-eyebrow">
            <Zap size={13} /> SMART DAILY SESSION · {plan.remainingMinutes > 0 ? `${plan.remainingMinutes} MIN LEFT` : 'ALL DONE TODAY'}
          </div>
          <h3>Short Phone Revision Plan</h3>
          <p className="muted-text small">
            Focus today: <strong>Unit {plan.focusUnit?.romanNumeral}</strong> — {plan.focusUnit?.title}
          </p>
        </div>

        <div className="smart-plan-durations" role="group" aria-label="Session length">
          {[15, 20, 30].map((m) => (
            <button
              key={m}
              type="button"
              className={`smart-dur-btn ${plan.durationMin === m ? 'active' : ''}`}
              onClick={() => handleDuration(m)}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div className="smart-plan-progress">
        <div className="progress-bar-sm">
          <div className="progress-bar-fill" style={{ width: `${plan.pct}%` }} />
        </div>
        <span className="smart-plan-pct">{plan.completedCount}/{plan.totalCount} done</span>
      </div>

      <div className="smart-plan-list">
        {plan.blocks.map((block) => (
          <div key={block.id} className={`smart-plan-item ${block.done ? 'is-done' : ''}`}>
            <button
              type="button"
              className="smart-check-btn"
              onClick={() => handleToggleBlock(block.id)}
              aria-label={block.done ? `Mark ${block.title} incomplete` : `Mark ${block.title} done`}
            >
              {block.done ? <CheckCircle2 size={22} className="text-success" /> : <Circle size={22} />}
            </button>

            <div className="smart-item-body">
              <div className="smart-item-top">
                <span className="smart-item-icon">{blockIcon(block.type)}</span>
                <span className="smart-item-title">{block.title}</span>
              </div>
              <div className="smart-item-sub">
                <span>{block.subtitle}</span>
              </div>
              <div className="smart-item-meta">
                <span className="smart-min-tag"><Clock size={12} /> {block.minutes} min</span>
                {block.offlineReady && (
                  <span className="smart-offline-tag"><WifiOff size={11} /> Offline ready</span>
                )}
              </div>
            </div>

            {block.type === 'drill' ? (
              <button
                type="button"
                className="btn btn-sm btn-primary smart-launch-btn"
                disabled={launchingDrill}
                onClick={() => {
                  recordStudyHeartbeat();
                  startCountdownSession({
                    id: `sp_${block.id}`,
                    title: block.title,
                    subtitle: block.subtitle,
                    targetMinutes: Math.max(5, Number(block.minutes || 10)),
                    route: block.to,
                    unitNumber: block.unitNumber || null
                  });
                  handleQuickDrill(block);
                }}
              >
                <Play size={13} />
                <span>{launchingDrill ? 'Loading…' : 'Start'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-primary smart-launch-btn"
                onClick={() => {
                  recordStudyHeartbeat();
                  startCountdownSession({
                    id: `sp_${block.id}`,
                    title: block.title,
                    subtitle: block.subtitle,
                    targetMinutes: Math.max(5, Number(block.minutes || 10)),
                    route: block.to,
                    unitNumber: block.unitNumber || null
                  });
                  navigate(block.to);
                }}
              >
                <Play size={13} />
                <span>Start</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
