import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  RotateCcw,
  XCircle
} from 'lucide-react';
import { TNPSC_PS_QUIZ } from '../data/powerSystemLabData';
import { STABILITY_FACTS_DRILL } from '../data/powerSystemExtrasData';
import { TeacherExplainBox } from './TeacherExplanationView.jsx';

const PILLAR_LABELS = {
  generation: 'Generation & Economics',
  transmission: 'Transmission, FACTS & Cables',
  loadflow: 'Per-Unit & Load Flow',
  faults: 'Fault Analysis',
  stability: 'Stability, AVR & ALFC',
  protection: 'Switchgear & Relays'
};

function buildMockDeck() {
  // Exact 30-question Code 400 weighted mix across all 6 pillars (18 quiz + 12 stability/FACTS blind-spot Qs!)
  const pool = [...TNPSC_PS_QUIZ, ...STABILITY_FACTS_DRILL.slice(0, 12)];
  // Deterministic gentle interleave so pillars are mixed like a real TNPSC paper
  const buckets = {};
  pool.forEach((q) => {
    if (!buckets[q.pillar]) buckets[q.pillar] = [];
    buckets[q.pillar].push(q);
  });
  const ordered = [];
  const keys = Object.keys(buckets);
  let remaining = true;
  while (remaining && ordered.length < 30) {
    remaining = false;
    for (const k of keys) {
      if (buckets[k].length) {
        ordered.push(buckets[k].shift());
        remaining = true;
      }
      if (ordered.length >= 30) break;
    }
  }
  return ordered;
}

function formatTimer(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function PowerSystemGrandMock({ onJumpToNotes, showTamil = true }) {
  const [phase, setPhase] = useState('intro'); // intro | running | result
  const [deck, setDeck] = useState(() => buildMockDeck());
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setPhase('result');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const startMock = () => {
    setDeck(buildMockDeck());
    setAnswers({});
    setSecondsLeft(30 * 60);
    setCurrentIdx(0);
    setPhase('running');
  };

  const report = useMemo(() => {
    const byPillar = {};
    let correct = 0;
    let answered = 0;
    deck.forEach((q) => {
      if (!byPillar[q.pillar]) byPillar[q.pillar] = { total: 0, correct: 0 };
      byPillar[q.pillar].total++;
      const pick = answers[q.id];
      if (pick) {
        answered++;
        if (pick === q.correctKey) {
          correct++;
          byPillar[q.pillar].correct++;
        }
      }
    });
    const pillarRows = Object.entries(byPillar)
      .map(([pillar, st]) => ({
        pillar,
        label: PILLAR_LABELS[pillar] || pillar,
        ...st,
        pct: st.total ? Math.round((st.correct / st.total) * 100) : 0
      }))
      .sort((a, b) => a.pct - b.pct);
    return { total: deck.length, answered, correct, pct: Math.round((correct / deck.length) * 100), pillarRows };
  }, [deck, answers]);

  if (phase === 'intro') {
    return (
      <div className="plab-card">
        <div className="plab-mock-intro">
          <div>
            <h3>Timed 30-Question Power Systems Grand Mock (Code 400 Pattern)</h3>
            <p className="cs-hero-desc">
              30 minutes · 30 weighted questions across Generation, Transmission, Per-Unit &amp; Load Flow, Faults, Stability &amp; FACTS (filling the YCT blind spot), and Protection &amp; Relays. Finish to unlock your <strong>Weak-Pillar Score Report</strong>.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={startMock}>
            <Play size={16} /> Start 30-Min Grand Mock
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    const weakest = report.pillarRows[0];
    return (
      <div className="plab-notes-stack">
        <div className="plab-card">
          <div className="plab-mock-intro">
            <div>
              <h3>Grand Mock Result: {report.correct} / {report.total} ({report.pct}%)</h3>
              <p className="cs-hero-desc">
                Answered {report.answered}/{report.total} · Time left: {formatTimer(secondsLeft)}.{' '}
                {report.correct >= 26
                  ? 'Excellent! You are hitting TNPSC 30/30 mastery pace.'
                  : report.correct >= 20
                  ? 'Strong foundation — review the weakest pillar below to push past 26+.'
                  : 'Good baseline — study the red/amber pillars below and retake.'}
              </p>
            </div>
            <div className="plab-solver-actions">
              {weakest && onJumpToNotes && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onJumpToNotes}>
                  Revise Weak Pillar: {weakest.label}
                </button>
              )}
              <button type="button" className="btn btn-primary btn-sm" onClick={startMock}>
                <RotateCcw size={14} /> Retake Mock
              </button>
            </div>
          </div>

          <div className="plab-bars-wrap">
            {report.pillarRows.map((row) => (
              <div key={row.pillar} className="plab-bar-row">
                <span className="plab-bar-name">{row.label}</span>
                <div className="plab-bar-track">
                  <div
                    className={`plab-bar-fill ${row.pct >= 80 ? 'bar-success' : row.pct >= 50 ? 'bar-amber' : 'bar-danger'}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <strong className="plab-bar-val">{row.correct}/{row.total} ({row.pct}%)</strong>
              </div>
            ))}
          </div>
        </div>

        {/* Review All 30 Answers */}
        {deck.map((q, idx) => {
          const picked = answers[q.id];
          const ok = picked === q.correctKey;
          return (
            <article key={q.id} className="plab-q-card">
              <div className="plab-q-meta">
                <span className="plab-q-num">Q{idx + 1}</span>
                <span className="cs-unit-tag">{q.type}</span>
                <span className="plab-q-pillar">{PILLAR_LABELS[q.pillar] || q.pillar}</span>
              </div>
              <p className="plab-q-stem">{q.question}</p>
              <div className={`plab-exp-box ${ok ? 'right' : 'wrong'}`}>
                <div className="plab-exp-title">
                  {ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                  <strong>
                    {ok
                      ? `Correct (${q.correctKey})`
                      : picked
                      ? `Your Answer: ${picked} · Correct: ${q.correctKey}`
                      : `Skipped · Correct: ${q.correctKey}`}
                  </strong>
                </div>
                <p>{q.whyCorrect}</p>
                {showTamil && q.tamil && <p className="plab-why-ta"><strong>தமிழ்:</strong> {q.tamil}</p>}
                <TeacherExplainBox
                  q={{
                    id: `psmock-${q.id}`,
                    question: q.question,
                    options: q.options || {},
                    correctKey: q.correctKey || '',
                    explanation: q.whyCorrect || ''
                  }}
                  unitTitle="Power Systems"
                  topicTitle={PILLAR_LABELS[q.pillar] || q.pillar || ''}
                />
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  // RUNNING
  const curQ = deck[currentIdx];
  const picked = answers[curQ.id];
  return (
    <div className="plab-card">
      <div className="plab-mock-bar">
        <div className="plab-mock-timer">
          <Clock size={16} />
          <strong>{formatTimer(secondsLeft)}</strong>
        </div>
        <span>Question <strong>{currentIdx + 1}</strong> / {deck.length} · Answered {report.answered}/{deck.length}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPhase('result')}>
          <ClipboardCheck size={15} /> Submit Mock
        </button>
      </div>

      {/* Compact Question Palette */}
      <div className="plab-palette">
        {deck.map((q, idx) => (
          <button
            key={q.id}
            type="button"
            className={`plab-pal-btn ${idx === currentIdx ? 'current' : ''} ${answers[q.id] ? 'done' : ''}`}
            onClick={() => setCurrentIdx(idx)}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <div className="plab-q-meta">
        <span className="plab-q-num">Q{currentIdx + 1}</span>
        <span className="cs-unit-tag">{curQ.type}</span>
        <span className="plab-q-pillar">{PILLAR_LABELS[curQ.pillar] || curQ.pillar}</span>
      </div>
      <p className="plab-q-stem">{curQ.question}</p>
      <div className="plab-opts-grid">
        {Object.entries(curQ.options).map(([k, val]) => (
          <button
            key={k}
            type="button"
            className={`plab-opt-btn ${picked === k ? 'selected' : ''}`}
            onClick={() => setAnswers((prev) => ({ ...prev, [curQ.id]: k }))}
          >
            <span className="plab-opt-key">{k}</span>
            <span>{val}</span>
          </button>
        ))}
      </div>

      <div className="plab-mock-nav">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            if (currentIdx + 1 < deck.length) setCurrentIdx((i) => i + 1);
            else setPhase('result');
          }}
        >
          {currentIdx + 1 < deck.length ? 'Next Question' : 'Finish & View Report'}
        </button>
      </div>
    </div>
  );
}
