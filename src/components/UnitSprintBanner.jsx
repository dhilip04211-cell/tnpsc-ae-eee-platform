import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Play,
  RotateCcw,
  Timer
} from 'lucide-react';
import {
  DEFAULT_UNIT_SPRINT_DAYS,
  computeUnitSprintStatus,
  formatMinutesReadable,
  getUnitSubTabDefinitions,
  loadStudyMonitor,
  resetUnitSprint,
  startCountdownSession,
  startUnitSprint,
  toggleUnitSprintSubTab
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

export default function UnitSprintBanner({ unitNumber, unitRoman, unitTitle, onSwitchTab }) {
  const num = Number(unitNumber);
  const [tick, setTick] = useState(0);
  const [daysInput, setDaysInput] = useState(DEFAULT_UNIT_SPRINT_DAYS[num] || 3);

  useEffect(() => {
    setDaysInput(DEFAULT_UNIT_SPRINT_DAYS[num] || 3);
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

  const sprint = useMemo(() => {
    const mon = loadStudyMonitor();
    const raw = mon.unitSprints?.[num];
    return raw ? computeUnitSprintStatus(raw) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [num, tick]);

  const defs = useMemo(() => getUnitSubTabDefinitions(num), [num]);

  const handleStartSprint = () => {
    recordStudyHeartbeat();
    startUnitSprint(num, daysInput);
  };

  const handleStartSubTab = (tab) => {
    recordStudyHeartbeat();
    if (!sprint) startUnitSprint(num, daysInput);
    startCountdownSession({
      id: `unit_${num}_${tab.id}`,
      title: `Unit ${unitRoman}: ${tab.label}`,
      subtitle: 'Complete this sub-tab inside your fixed sprint deadline',
      targetMinutes: Math.min(60, Math.max(20, Math.round(tab.estMinutes / 2))),
      route: tab.route,
      unitNumber: num,
      subTab: tab.id
    });
    if (onSwitchTab) onSwitchTab(tab.id === 'syllabus' ? 'syllabus' : tab.id);
  };

  if (!sprint) {
    return (
      <section className="usprint-card is-idle" aria-label={`Start Unit ${unitRoman} Fixed-Day Sprint`}>
        <div className="usprint-idle-row">
          <div className="usprint-idle-copy">
            <div className="usprint-eyebrow">
              <Timer size={13} /> FIXED-DEADLINE UNIT SPRINT
            </div>
            <h3>Finish ALL {defs.length} Sub-Tabs in Unit {unitRoman} on a Fixed Schedule</h3>
            <p>
              Once you click <strong>Start Sprint</strong>, days are locked—if you fall behind, daily study hours automatically increase so you finish <em>all notes &amp; questions</em> without adding extra days.
            </p>
          </div>
          <div className="usprint-start-ctrl">
            <label className="usprint-days-label">
              <span>Target Days</span>
              <input
                type="number"
                min={1}
                max={14}
                value={daysInput}
                onChange={(e) => setDaysInput(Math.max(1, Math.min(14, Number(e.target.value || 1))))}
                className="usprint-days-input"
              />
            </label>
            <button type="button" className="btn btn-primary" onClick={handleStartSprint}>
              <Play size={15} /> Start {daysInput}-Day Sprint
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`usprint-card is-${sprint.urgency}`}
      aria-label={`Unit ${unitRoman} Fixed-Day Sprint Progress`}
    >
      <div className="usprint-head">
        <div>
          <div className="usprint-eyebrow">
            {sprint.urgency === 'critical' ? <AlertTriangle size={13} /> : <CalendarClock size={13} />}
            <span>
              DAY {sprint.currentDayNum} OF {sprint.totalDays} · {sprint.remainingDaysLabel.toUpperCase()} · {sprint.statusLabel.toUpperCase()}
            </span>
          </div>
          <h3>
            Unit {unitRoman} Sprint ({unitTitle}) — {sprint.subTabsDone}/{sprint.subTabsTotal} Sub-Tabs Done
          </h3>
          <p className="usprint-msg">{sprint.compressionMessage}</p>
        </div>

        <div className="usprint-pace-box">
          <div className="usprint-pace-num">
            {formatMinutesReadable(sprint.requiredMinutesPerDay)}
            <span>/day</span>
          </div>
          <div className="usprint-pace-sub">
            {sprint.extraMinutesPerDay > 0
              ? `Up from ${formatMinutesReadable(sprint.baseMinutesPerDay)}/day (no extra days)`
              : `Planned: ${formatMinutesReadable(sprint.baseMinutesPerDay)}/day`}
          </div>
          <button
            type="button"
            className="usprint-reset-btn"
            onClick={() => resetUnitSprint(num)}
            title="Reset sprint"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>

      <div className="usprint-bar-wrap">
        <div className="usprint-bar-fill" style={{ width: `${sprint.completionPct}%` }} />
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
              <Play size={12} /> {tab.done ? 'Revise' : 'Start'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
