import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Plus, Trash2, AlertTriangle } from 'lucide-react';
import {
  deleteMockPostMortem,
  getAggregatePostMortem,
  saveMockPostMortem
} from '../utils/studyExtras';
import { getLocalDateKey } from '../utils/studyGoals';
import { useToast } from '../context/ToastContext';

export default function MockPostMortemPanel({ recentMocks = [], revision = 0 }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('Sunday Full Mock (200 Qs)');
  const [score200, setScore200] = useState('');
  const [conceptGap, setConceptGap] = useState('0');
  const [sillySign, setSillySign] = useState('0');
  const [unitConv, setUnitConv] = useState('0');
  const [timePressure, setTimePressure] = useState('0');
  const [unattempted, setUnattempted] = useState('0');
  const [notes, setNotes] = useState('');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const agg = useMemo(() => getAggregatePostMortem(), [revision]);

  const handleSave = (e) => {
    e.preventDefault();
    const sumLost =
      Number(conceptGap || 0) +
      Number(sillySign || 0) +
      Number(unitConv || 0) +
      Number(timePressure || 0) +
      Number(unattempted || 0);
    if (!score200 && sumLost === 0) {
      showToast('Enter your mock score or lost-mark counts first.', 'error');
      return;
    }
    saveMockPostMortem({
      attemptId: `pm_${Date.now()}`,
      title: title.trim() || 'Mock Exam',
      dateKey: getLocalDateKey(),
      score200: Number(score200 || 0),
      conceptGap: Number(conceptGap || 0),
      sillySign: Number(sillySign || 0),
      unitConv: Number(unitConv || 0),
      timePressure: Number(timePressure || 0),
      unattempted: Number(unattempted || 0),
      notes
    });
    setScore200('');
    setConceptGap('0');
    setSillySign('0');
    setUnitConv('0');
    setTimePressure('0');
    setUnattempted('0');
    setNotes('');
    showToast('Mock post-mortem saved & analyzed!', 'success');
  };

  const prefillFromAttempt = (m) => {
    const tot = Number(m.total_questions || m.totalQuestions || 0);
    const cor = Number(m.correct_count || m.correctCount || 0);
    const wrong = Number(m.wrong_count || m.incorrect_count || 0);
    const blank = Number(m.unanswered_count || 0);
    const scaled = tot > 0 ? Math.round((cor / tot) * 200) : cor;
    setTitle(m.title || `Mock Attempt #${m.id}`);
    setScore200(String(scaled));
    setConceptGap(String(Math.round(wrong * 0.5)));
    setSillySign(String(wrong - Math.round(wrong * 0.5)));
    setUnattempted(String(blank));
    showToast('Prefilled score from your mock attempt — adjust categories and save!', 'info');
  };

  return (
    <section className="mon-card">
      <div className="mon-card-head">
        <h3><BarChart3 size={16} /> Sunday Full-Mock Post-Mortem Analyzer</h3>
        <span className="muted-text small">{agg.count} mock(s) analyzed</span>
      </div>

      {recentMocks.length > 0 && (
        <div className="pm-recent-strip">
          <span className="muted-text small">Prefill from recent attempt:</span>
          {recentMocks.slice(0, 4).map((m) => (
            <button
              key={m.id}
              type="button"
              className="nbell-filter-btn"
              onClick={() => prefillFromAttempt(m)}
            >
              {m.title ? m.title.slice(0, 22) : `Mock #${m.id}`} ({m.correct_count || 0}/{m.total_questions || 0})
            </button>
          ))}
        </div>
      )}

      {/* Breakdown Diagram */}
      {agg.totalLost > 0 ? (
        <div className="pm-chart-box">
          {agg.topCause && (
            <div className="pm-top-alert">
              <AlertTriangle size={15} />
              <span>
                <strong>#1 Score Leak: {agg.topCause.label} ({agg.topCause.count} Qs · {agg.topCause.pct}%).</strong>{' '}
                {agg.topCause.tip}
              </span>
            </div>
          )}
          <div className="pm-bars">
            {agg.buckets.map((b) => (
              <div key={b.id} className="pm-bar-row">
                <div className="pm-bar-label">
                  <span>{b.label}</span>
                  <strong>{b.count} Qs ({b.pct}%)</strong>
                </div>
                <div className="pm-bar-track">
                  <div className="pm-bar-fill" style={{ width: `${Math.max(b.count > 0 ? 4 : 0, b.pct)}%`, background: b.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mon-empty-inline">
          Log your last mock exam below to visualize where you lose marks (*Concept Gap vs Silly/Sign vs Unit Conversion vs Time Pressure*).
        </div>
      )}

      {/* Input Form */}
      <form className="pm-form" onSubmit={handleSave}>
        <div className="pm-form-row">
          <label>
            Mock Name
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sunday Mock #1" />
          </label>
          <label>
            Score (/200)
            <input type="number" min="0" max="200" value={score200} onChange={(e) => setScore200(e.target.value)} placeholder="e.g. 138" />
          </label>
        </div>
        <div className="pm-loss-grid">
          <label>Concept Gap<input type="number" min="0" value={conceptGap} onChange={(e) => setConceptGap(e.target.value)} /></label>
          <label>Silly / Sign<input type="number" min="0" value={sillySign} onChange={(e) => setSillySign(e.target.value)} /></label>
          <label>Unit Conv<input type="number" min="0" value={unitConv} onChange={(e) => setUnitConv(e.target.value)} /></label>
          <label>Time Pressure<input type="number" min="0" value={timePressure} onChange={(e) => setTimePressure(e.target.value)} /></label>
          <label>Left Blank<input type="number" min="0" value={unattempted} onChange={(e) => setUnattempted(e.target.value)} /></label>
        </div>
        <div className="pm-form-foot">
          <input
            type="text"
            className="pm-notes-input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key lesson from this mock (optional, e.g. 'Confused Star vs Delta on 3 Qs')"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> Save Post-Mortem
          </button>
        </div>
      </form>

      {agg.list.length > 0 && (
        <div className="pm-history">
          {agg.list.slice(0, 6).map((item) => (
            <div key={item.attemptId} className="pm-hist-row">
              <div>
                <strong>{item.title} · {item.score200}/200</strong>
                <small>
                  {item.dateKey} · Concept {item.conceptGap} · Silly {item.sillySign} · Units {item.unitConv} · Time {item.timePressure} · Blank {item.unattempted}
                  {item.notes ? ` — “${item.notes}”` : ''}
                </small>
              </div>
              <button
                type="button"
                className="nbell-del-btn"
                onClick={() => deleteMockPostMortem(item.attemptId)}
                aria-label="Delete post-mortem"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
