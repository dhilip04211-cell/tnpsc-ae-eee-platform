import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, RotateCcw, Sparkles, Sun, Volume2, VolumeX } from 'lucide-react';
import { loadMistakesStore, isMistakeMastered } from '../utils/mistakeNotebook';
import { buildFormulaDeck, loadStudyExtras } from '../utils/studyExtras';
import { startCountdownSession } from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';
import { speakLinesHandsFree, stopAudioRevision } from '../utils/audioRevision';

export default function MorningWakeupCard() {
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);

  const summary = useMemo(() => {
    const mistakeItems = Object.values(loadMistakesStore().items || {})
      .filter((m) => m && !isMistakeMastered(m))
      .slice(0, 3);
    const extras = loadStudyExtras();
    const deck = buildFormulaDeck('all');
    const shaky = deck
      .filter((c) => ['again', 'shaky'].includes(extras.flashcards?.[c.id]?.rating))
      .slice(0, 3);
    const core = deck.filter((c) => [1, 4, 5, 6, 7].includes(c.unitNumber)).slice(0, 2);
    const traps = (extras.traps || []).slice(0, 2);
    return { mistakeItems, shaky: shaky.length ? shaky : deck.slice(0, 3), core, traps };
  }, []);

  const handleStart = () => {
    setExpanded(true);
    recordStudyHeartbeat();
    startCountdownSession({
      id: `wakeup_${Date.now()}`,
      title: 'Morning 5-Min Wake-Up Drill',
      subtitle: '3 mistakes + 3 formulas + 2 core equations',
      targetMinutes: 5,
      route: '/'
    });
  };

  const handleSpeak = () => {
    if (playing) {
      stopAudioRevision();
      setPlaying(false);
      return;
    }
    const lines = [
      'Good morning! Here is your 5-minute Code 400 wake-up revision.',
      ...summary.shaky.map((c) => `${c.label}. ${c.shortcut || ''} ${c.trap ? `Trap: ${c.trap}` : ''}`),
      ...summary.traps.map((t) => `Saved trap: ${t.note}`)
    ];
    setPlaying(true);
    speakLinesHandsFree(lines, { language: 'english', onDone: () => setPlaying(false) });
  };

  return (
    <section className="wakeup-card">
      <div className="wakeup-head">
        <div>
          <div className="wakeup-eyebrow">
            <Sun size={13} /> MORNING 5-MIN WAKE-UP DRILL
          </div>
          <h3>Quick Recall Before Office: 3 Mistakes · 3 Formulas · 2 Core Rules</h3>
          <p>
            {summary.mistakeItems.length > 0
              ? `${summary.mistakeItems.length} pending mistake(s) queued today alongside high-ROI formulas.`
              : 'Review 3 priority Code 400 formulas & traps in 5 focused minutes.'}
          </p>
        </div>
        <div className="wakeup-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleStart}>
            <Play size={13} /> Start 5m Drill
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSpeak}>
            {playing ? <><VolumeX size={13} /> Stop</> : <><Volume2 size={13} /> Listen</>}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Hide' : 'Preview'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="wakeup-grid">
          <div className="wakeup-col">
            <strong><RotateCcw size={13} /> Mistakes to Re-Solve</strong>
            {summary.mistakeItems.length === 0 ? (
              <p className="muted-text small">Zero pending mistakes! Jump to PYQs to keep sharp.</p>
            ) : (
              <ul>
                {summary.mistakeItems.map((m) => (
                  <li key={m.key}>{m.questionText.slice(0, 95)}{m.questionText.length > 95 ? '…' : ''}</li>
                ))}
              </ul>
            )}
            <Link to="/revision?tab=mistakes&focus=1" className="wakeup-link">
              Fix Mistakes <ArrowRight size={12} />
            </Link>
          </div>

          <div className="wakeup-col">
            <strong><Sparkles size={13} /> Priority Formulas</strong>
            <ul>
              {summary.shaky.map((c) => (
                <li key={c.id}><strong>U{c.unitNumber}:</strong> {c.label}{c.unit ? ` (${c.unit})` : ''}</li>
              ))}
            </ul>
            <Link to="/monitor?tab=extras" className="wakeup-link">
              Open Flashcard Sprint <ArrowRight size={12} />
            </Link>
          </div>

          <div className="wakeup-col">
            <strong><Sun size={13} /> Quick Trap Reminders</strong>
            <ul>
              {summary.traps.length > 0
                ? summary.traps.map((t) => <li key={t.id}>[{t.tag}] {t.note}</li>)
                : summary.core.map((c) => <li key={c.id}>{c.trap || c.shortcut || c.label}</li>)}
            </ul>
            <Link to="/monitor?tab=target150" className="wakeup-link">
              150+ Blueprint <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
