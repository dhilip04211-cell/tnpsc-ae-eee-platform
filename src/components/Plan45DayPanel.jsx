import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Play, Square } from 'lucide-react';
import { build45DayPlan, loadStudyExtras } from '../utils/studyExtras';
import { setExamDate } from '../utils/studyGoals';
import {
  computeUnitSprintStatus,
  getRunningUnitNumber,
  loadStudyMonitor,
  startCountdownSession,
  startUnitSprint,
  stopUnitSprint
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

export default function Plan45DayPanel({ unitRows = [], examDate = '' }) {
  const navigate = useNavigate();
  const initialDate = examDate || loadStudyExtras().plan45?.examDate || '';
  const [dateInput, setDateInput] = useState(initialDate);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const sync = () => setTick((t) => t + 1);
    window.addEventListener('ae-eee-monitor-updated', sync);
    window.addEventListener('ae-eee-account-switched', sync);
    return () => {
      window.removeEventListener('ae-eee-monitor-updated', sync);
      window.removeEventListener('ae-eee-account-switched', sync);
    };
  }, []);

  const plan = useMemo(() => build45DayPlan(dateInput, unitRows), [dateInput, unitRows]);
  const monSnap = useMemo(() => loadStudyMonitor(), [tick]);
  const sprintsMap = monSnap.unitSprints || {};
  const runningUnitNum = getRunningUnitNumber(monSnap);

  return (
    <section className="mon-card">
      <div className="mon-card-head">
        <div>
          <h3><Calendar size={16} /> 45-Day Countdown Timetable</h3>
          <p className="muted-text small" style={{ margin: '2px 0 0' }}>
            {plan.totalDaysLeft} days to target ({plan.effectiveDateKey}) · Includes {plan.bufferDays}-day final mock &amp; Trap Sheet lock-in.
            {runningUnitNum ? ` Currently running: Unit ${runningUnitNum} (stop it first to switch).` : ' Start one unit manually when ready.'}
          </p>
        </div>
        <div className="mon-row-actions">
          <input
            type="date"
            className="plan45-date-input"
            value={dateInput || plan.effectiveDateKey}
            onChange={(e) => {
              setDateInput(e.target.value);
              setExamDate(e.target.value);
            }}
            aria-label="Exam target date"
          />
        </div>
      </div>

      <div className="plan45-banner">
        <CheckCircle2 size={15} />
        <span>{plan.sundayMockNote}</span>
      </div>

      <div className="plan45-list">
        {plan.blocks.map((b) => {
          const rowMeta = unitRows.find((r) => r.unitNumber === b.unitNumber);
          const rawSprint = sprintsMap[b.unitNumber];
          const sp = rawSprint
            ? computeUnitSprintStatus(rawSprint, Date.now(), rowMeta ? { completionPct: rowMeta.syllabusPct, totalTopics: rowMeta.totalTopics } : null)
            : null;
          const blockedByOther = runningUnitNum !== null && runningUnitNum !== Number(b.unitNumber);
          return (
            <div key={b.unitNumber} className="plan45-row">
              <div className="plan45-day-badge">
                Day {b.startDay}–{b.endDay}
                <small>{b.startLabel} → {b.endLabel}</small>
              </div>
              <div className="plan45-body">
                <div className="plan45-phase">{b.phase}</div>
                <Link to={`/unit/${b.unitNumber}`} className="plan45-title">
                  Unit {b.romanNumeral}: {b.title}
                </Link>
                <small>
                  {sp
                    ? sp.isPaused
                      ? `${sp.studyPct}% studied · Paused at Day ${sp.currentDayNum}${sp.stoppedDateLabel ? ` (${sp.stoppedDateLabel})` : ''}`
                      : `${sp.studyPct}% studied · ${sp.remainingPct}% left · ${sp.remainingDaysLabel}`
                    : `${b.allocatedDays} day(s) · ~${b.dailyMins}m/day · ${b.syllabusPct}% syllabus done`}
                </small>
              </div>
              {sp && !sp.isCompleted ? (
                sp.isPaused ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={blockedByOther}
                    onClick={() => {
                      recordStudyHeartbeat();
                      startUnitSprint(b.unitNumber, b.allocatedDays || 4);
                      navigate(`/unit/${b.unitNumber}`);
                    }}
                    title={blockedByOther ? `Stop Unit ${runningUnitNum} first to resume` : 'Resume from frozen day'}
                  >
                    <Play size={13} /> {blockedByOther ? `Stop U${runningUnitNum} First` : `Resume D${sp.currentDayNum}`}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      recordStudyHeartbeat();
                      stopUnitSprint(b.unitNumber);
                    }}
                    style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                  >
                    <Square size={12} fill="currentColor" /> Stop
                  </button>
                )
              ) : sp?.isCompleted ? (
                <Link to={`/unit/${b.unitNumber}`} className="btn btn-sm btn-secondary">
                  Done (100%)
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={blockedByOther}
                  onClick={() => {
                    recordStudyHeartbeat();
                    startUnitSprint(b.unitNumber, b.allocatedDays || 4);
                    startCountdownSession({
                      id: `p45_u${b.unitNumber}_${Date.now()}`,
                      title: `Unit ${b.romanNumeral}: ${b.title}`,
                      subtitle: `Sprint (${b.allocatedDays || 4}-day block)`,
                      targetMinutes: 45,
                      route: `/unit/${b.unitNumber}`,
                      unitNumber: b.unitNumber
                    });
                    navigate(`/unit/${b.unitNumber}`);
                  }}
                  title={blockedByOther ? `Stop Unit ${runningUnitNum} first to start another unit` : 'Manually start this unit'}
                >
                  <Play size={13} /> {blockedByOther ? `Stop U${runningUnitNum} First` : 'Start'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
