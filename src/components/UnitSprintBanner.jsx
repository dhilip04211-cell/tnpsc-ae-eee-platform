import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  PauseCircle,
  Play,
  Square,
  Timer
} from 'lucide-react';
import {
  DEFAULT_UNIT_SPRINT_DAYS,
  computeUnitSprintStatus,
  extendUnitSprintDays,
  formatMinutesReadable,
  getRunningUnitNumber,
  getUnitSubTabDefinitions,
  loadStudyMonitor,
  startCountdownSession,
  startUnitSprint,
  stopUnitSprint,
  toggleUnitSprintSubTab
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

export default function UnitSprintBanner({ unitNumber, unitRoman, unitTitle, unitMeta = null, onSwitchTab }) {
  const num = Number(unitNumber);
  const [tick, setTick] = useState(0);
  const [daysInput, setDaysInput] = useState(DEFAULT_UNIT_SPRINT_DAYS[num] || 4);

  useEffect(() => {
    setDaysInput(DEFAULT_UNIT_SPRINT_DAYS[num] || 4);
  }, [num]);

  useEffect(() => {
    const sync = () => setTick((t) => t + 1);
    window.addEventListener('ae-eee-monitor-updated', sync);
    window.addEventListener('ae-eee-account-switched', sync);
    return () => {
      window.removeEventListener('ae-eee-monitor-updated', sync);
      window.removeEventListener('ae-eee-account-switched', sync);
    };
  }, []);

  const { sprint, runningUnitNum } = useMemo(() => {
    const mon = loadStudyMonitor();
    const raw = mon.unitSprints?.[num];
    return {
      sprint: raw ? computeUnitSprintStatus(raw, Date.now(), unitMeta) : null,
      runningUnitNum: getRunningUnitNumber(mon)
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [num, tick, unitMeta]);

  const blockedByOther = runningUnitNum !== null && runningUnitNum !== num;
  const defs = useMemo(() => getUnitSubTabDefinitions(num), [num]);

  const handleStartSprint = () => {
    if (blockedByOther) return;
    recordStudyHeartbeat();
    startUnitSprint(num, daysInput);
  };

  const handleStopSprint = () => {
    recordStudyHeartbeat();
    stopUnitSprint(num);
  };

  const handleExtendDays = (addDays) => {
    recordStudyHeartbeat();
    extendUnitSprintDays(num, addDays);
  };

  const handleStartSubTab = (tab) => {
    recordStudyHeartbeat();
    // Never auto-start a unit sprint when clicking a sub-tab
    startCountdownSession({
      id: `unit_${num}_${tab.id}`,
      title: `Unit ${unitRoman}: ${tab.label}`,
      subtitle: 'Complete this sub-tab inside your sprint deadline',
      targetMinutes: Math.min(60, Math.max(20, Math.round(tab.estMinutes / 2))),
      route: tab.route,
      unitNumber: num,
      subTab: tab.id
    });
    if (onSwitchTab) onSwitchTab(tab.id === 'syllabus' ? 'syllabus' : tab.id);
  };

  if (!sprint) {
    return (
      <section className="usprint-card is-idle" aria-label={`Start Unit ${unitRoman} 4-Day Sprint`}>
        <div className="usprint-idle-row">
          <div className="usprint-idle-copy">
            <div className="usprint-eyebrow">
              <Timer size={13} /> MANUAL START · STRICT ONE UNIT AT A TIME
            </div>
            <h3>Start Unit {unitRoman} ({daysInput}-Day Target Across All {defs.length} Sub-Tabs)</h3>
            <p>
              {blockedByOther ? (
                <>
                  <strong>Unit {runningUnitNum} is currently running.</strong> Stop Unit {runningUnitNum} first before starting Unit {unitRoman}.
                </>
              ) : (
                <>
                  This unit will <strong>not</strong> start automatically. Click Start when ready, and click <strong>Stop</strong> anytime to freeze your exact day count and resume later.
                </>
              )}
            </p>
          </div>
          <div className="usprint-start-ctrl">
            <label className="usprint-days-label">
              <span>Target Days</span>
              <input
                type="number"
                min={1}
                max={14}
                disabled={blockedByOther}
                value={daysInput}
                onChange={(e) => setDaysInput(Math.max(1, Math.min(14, Number(e.target.value || 4))))}
                className="usprint-days-input"
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={blockedByOther}
              onClick={handleStartSprint}
              title={blockedByOther ? `Stop Unit ${runningUnitNum} first to start another unit` : `Start ${daysInput}-day sprint`}
            >
              <Play size={15} /> {blockedByOther ? `Stop Unit ${runningUnitNum} First` : `Start ${daysInput}-Day Unit`}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`usprint-card is-${sprint.urgency}`}
      aria-label={`Unit ${unitRoman} Sprint Progress`}
    >
      <div className="usprint-head">
        <div>
          <div className="usprint-eyebrow">
            {sprint.isPaused ? (
              <PauseCircle size={13} />
            ) : sprint.urgency === 'critical' ? (
              <AlertTriangle size={13} />
            ) : (
              <CalendarClock size={13} />
            )}
            <span>
              DAY {sprint.currentDayNum} OF {sprint.totalDays}
              {sprint.extendedDays > 0 ? ` (+${sprint.extendedDays}D EXTENDED)` : ''} · {sprint.remainingDaysLabel.toUpperCase()} · {sprint.statusLabel.toUpperCase()}
            </span>
          </div>
          <h3>
            Unit {unitRoman} Progress ({unitTitle}) — {sprint.studyPct}% Studied · {sprint.remainingPct}% Remaining
          </h3>
          <p className="usprint-msg">
            {sprint.compressionMessage}
            {sprint.isPaused && blockedByOther && (
              <> <strong>Unit {runningUnitNum} is currently running</strong> — stop Unit {runningUnitNum} first to resume this unit.</>
            )}
          </p>
        </div>

        <div className="usprint-pace-box" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
          <div className="usprint-pace-num">
            {sprint.isCompleted ? '100%' : sprint.isPaused ? `Day ${sprint.currentDayNum}` : formatMinutesReadable(sprint.requiredMinutesPerDay)}
            {!sprint.isCompleted && !sprint.isPaused && <span>/day</span>}
          </div>
          <div className="usprint-pace-sub">
            {sprint.isCompleted
              ? `${sprint.subTabsDone}/${sprint.subTabsTotal} sub-tabs done`
              : sprint.isPaused
              ? (sprint.stoppedDateLabel ? `Stopped ${sprint.stoppedDateLabel}` : 'Timer frozen')
              : sprint.extraMinutesPerDay > 0
              ? `Push up from ${formatMinutesReadable(sprint.baseMinutesPerDay)}/day`
              : `Planned: ${formatMinutesReadable(sprint.baseMinutesPerDay)}/day`}
          </div>
          {!sprint.isCompleted && (
            sprint.isPaused ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={blockedByOther}
                onClick={handleStartSprint}
                title={blockedByOther ? `Stop Unit ${runningUnitNum} first to resume` : 'Resume from frozen day'}
              >
                <Play size={13} /> {blockedByOther ? `Stop Unit ${runningUnitNum} First` : `Resume Day ${sprint.currentDayNum}`}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleStopSprint}
                title="Stop this unit and freeze today's progress so you can resume later or start another unit"
                style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
              >
                <Square size={12} fill="currentColor" /> Stop Unit
              </button>
            )
          )}
        </div>
      </div>

      {/* 4-Metric Live Progress Strip */}
      <div className="usprint-stats-strip">
        <div className="usprint-stat-pill">
          <span>Studied</span>
          <strong className="text-success">{sprint.studyPct}%</strong>
        </div>
        <div className="usprint-stat-pill">
          <span>Remaining</span>
          <strong className={sprint.remainingPct > 0 ? 'text-danger' : 'text-success'}>{sprint.remainingPct}%</strong>
        </div>
        <div className="usprint-stat-pill">
          <span>Time Left</span>
          <strong>{sprint.remainingDaysLabel}</strong>
        </div>
        <div className="usprint-stat-pill">
          <span>Sub-Tabs</span>
          <strong>{sprint.subTabsDone}/{sprint.subTabsTotal} Done</strong>
        </div>
      </div>

      {/* Study Fast Push Alert & Extension Option */}
      {(sprint.needsStudyFast || sprint.canExtend || !sprint.isCompleted) && (
        <div className={`usprint-fast-bar ${sprint.needsStudyFast ? 'is-urgent' : ''}`}>
          <div className="usprint-fast-copy">
            <Flame size={15} />
            <span>
              <strong>{sprint.needsStudyFast ? 'Study Fast!' : 'Stay On Pace:'}</strong> {sprint.studyFastMessage}
            </span>
          </div>
          {!sprint.isCompleted && (
            <div className="usprint-extend-actions">
              <span className="usprint-extend-label">
                <CalendarPlus size={13} /> {sprint.isOverdue || sprint.remainingDaysExact <= 1.5 ? 'Not completed? Extend:' : 'Extend days:'}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExtendDays(1)}>
                +1 Day
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExtendDays(2)}>
                +2 Days
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExtendDays(4)}>
                +4 Days
              </button>
            </div>
          )}
        </div>
      )}

      <div className="usprint-bar-wrap" title={`${sprint.studyPct}% Studied · ${sprint.remainingPct}% Remaining`}>
        <div className="usprint-bar-fill" style={{ width: `${sprint.studyPct}%` }} />
      </div>

      <div className="usprint-tabs-grid">
        {sprint.tabs.map((tab) => (
          <div key={tab.id} className={`usprint-sub-item ${tab.done ? 'is-done' : ''}`}>
            <button
              type="button"
              className="snc-check-btn"
              onClick={() => toggleUnitSprintSubTab(num, tab.id)}
              aria-label={tab.done ? `Mark ${tab.label} incomplete` : `Mark ${tab.label} complete`}
            >
              {tab.done ? <CheckCircle2 size={18} className="text-success" /> : <Circle size={18} />}
            </button>
            <div className="usprint-sub-body">
              <strong>{tab.label}</strong>
              <span>
                <Clock size={11} /> ~{tab.estMinutes}m
                {tab.minutesSpent > 0 ? ` · Logged ${tab.minutesSpent}m` : ''}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-secondary usprint-sub-start"
              onClick={() => handleStartSubTab(tab)}
            >
              <Play size={12} /> {tab.done ? 'Revise' : 'Study'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
