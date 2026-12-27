import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Zap,
  Layers,
  Shuffle
} from 'lucide-react';
import MathText, { FormulaBlock } from './MathText';

export default function FormulaFlashcards({ formulas = [] }) {
  const [mode, setMode] = useState('flashcards'); // 'flashcards' | 'quiz'
  const [unitFilter, setUnitFilter] = useState('all');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState({});

  // Quick 10-Q Rapid Quiz state
  const [quizDeck, setQuizDeck] = useState([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const units = useMemo(() => {
    const map = new Map();
    for (const f of formulas) {
      if (f.romanNumeral && !map.has(f.romanNumeral)) {
        map.set(f.romanNumeral, { roman: f.romanNumeral, num: f.unitNumber || f.romanNumeral });
      }
    }
    return Array.from(map.values());
  }, [formulas]);

  const deck = useMemo(() => {
    const base = unitFilter === 'all'
      ? formulas
      : formulas.filter(f => String(f.romanNumeral) === String(unitFilter));
    return base;
  }, [formulas, unitFilter]);

  const safeIdx = Math.min(cardIdx, Math.max(0, deck.length - 1));
  const curCard = deck[safeIdx];

  const startRapidQuiz = () => {
    const pool = deck.length >= 4 ? deck : formulas;
    if (pool.length < 4) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(10, pool.length));
    const qItems = shuffled.map((item) => {
      const distractors = pool
        .filter((other) => other.id !== item.id && other.formulaLatex !== item.formulaLatex)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const opts = [item, ...distractors]
        .sort(() => Math.random() - 0.5)
        .map((opt, idx) => ({
          key: ['A', 'B', 'C', 'D'][idx],
          latex: opt.formulaLatex,
          correct: opt.id === item.id
        }));
      return {
        id: item.id,
        title: item.title,
        romanNumeral: item.romanNumeral,
        topicTitle: item.topicTitle,
        shortcutTip: item.shortcutTip,
        unitsNote: item.unitsNote,
        options: opts
      };
    });
    setQuizDeck(qItems);
    setQuizIdx(0);
    setQuizSelected(null);
    setQuizScore(0);
    setQuizDone(false);
    setMode('quiz');
  };

  if (!formulas.length) {
    return <div className="empty-state">No formulas available yet for flashcards.</div>;
  }

  return (
    <div className="fc-wrap">
      <div className="fc-toolbar">
        <div className="fc-mode-btns">
          <button
            type="button"
            className={`btn btn-sm ${mode === 'flashcards' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('flashcards')}
          >
            <Layers size={15} /> Flip Flashcards
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'quiz' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={startRapidQuiz}
          >
            <Zap size={15} /> 10-Q Rapid Formula Quiz
          </button>
        </div>

        <div className="fc-filter-row">
          <select
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setCardIdx(0);
              setFlipped(false);
            }}
            aria-label="Filter formulas by unit"
          >
            <option value="all">All Units ({formulas.length})</option>
            {units.map((u) => (
              <option key={u.roman} value={u.roman}>Unit {u.roman}</option>
            ))}
          </select>
          <span className="badge badge-green">
            {Object.values(masteredIds).filter(Boolean).length} Got It
          </span>
        </div>
      </div>

      {mode === 'flashcards' && curCard && (
        <div className="fc-stage">
          <button
            type="button"
            className={`fc-card ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? 'Hide formula' : 'Tap to reveal formula'}
          >
            <div className="fc-card-top">
              <span className="badge badge-blue">Unit {curCard.romanNumeral} • {curCard.topicTitle}</span>
              <span className="muted-text small">{safeIdx + 1} / {deck.length}</span>
            </div>

            {!flipped ? (
              <div className="fc-front">
                <div className="fc-prompt-label">Active Recall — What is the formula for:</div>
                <h2>{curCard.title}</h2>
                {curCard.unitsNote && <p className="muted-text small">{curCard.unitsNote}</p>}
                <div className="fc-tap-hint"><RotateCw size={15} /> Tap card to reveal formula</div>
              </div>
            ) : (
              <div className="fc-back">
                <h3>{curCard.title}</h3>
                <div className="formula-display-box">
                  <FormulaBlock latex={curCard.formulaLatex} />
                </div>
                {curCard.shortcutTip && (
                  <div className="formula-shortcut">
                    <MathText text={curCard.shortcutTip} />
                  </div>
                )}
              </div>
            )}
          </button>

          <div className="fc-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCardIdx((i) => Math.max(0, i - 1));
                setFlipped(false);
              }}
              disabled={safeIdx === 0}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setMasteredIds((prev) => ({ ...prev, [curCard.id]: false }));
                setFlipped(false);
                setCardIdx((i) => (i + 1) % deck.length);
              }}
            >
              <XCircle size={15} className="text-danger" /> Review Again
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setMasteredIds((prev) => ({ ...prev, [curCard.id]: true }));
                setFlipped(false);
                setCardIdx((i) => (i + 1) % deck.length);
              }}
            >
              <CheckCircle2 size={15} /> Got It
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCardIdx((i) => Math.min(deck.length - 1, i + 1));
                setFlipped(false);
              }}
              disabled={safeIdx >= deck.length - 1}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
          {curCard.topicSlug && (
            <div className="fc-link-row">
              <Link to={`/topic/${curCard.topicSlug}`} className="btn-link">
                Open full topic lesson →
              </Link>
            </div>
          )}
        </div>
      )}

      {mode === 'quiz' && (
        <div className="fc-quiz-wrap panel-card">
          {quizDone ? (
            <div className="fc-quiz-done">
              <Zap size={32} className="text-primary" />
              <h2>Rapid Formula Quiz Complete!</h2>
              <p className="muted-text">
                You scored <strong>{quizScore} / {quizDeck.length}</strong> ({Math.round((quizScore / Math.max(1, quizDeck.length)) * 100)}%).
              </p>
              <div className="fc-quiz-done-btns">
                <button type="button" className="btn btn-primary" onClick={startRapidQuiz}>
                  <Shuffle size={15} /> Run Another 10-Q Drill
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setMode('flashcards')}>
                  Back to Flashcards
                </button>
              </div>
            </div>
          ) : quizDeck[quizIdx] ? (
            <>
              <div className="fc-card-top">
                <span className="badge badge-blue">
                  Q {quizIdx + 1} / {quizDeck.length} · Unit {quizDeck[quizIdx].romanNumeral}
                </span>
                <span className="badge badge-green">Score: {quizScore}</span>
              </div>
              <h3 className="fc-quiz-title">Select the correct formula for: {quizDeck[quizIdx].title}</h3>
              <div className="fc-quiz-grid">
                {quizDeck[quizIdx].options.map((opt) => {
                  let cls = 'fc-quiz-opt';
                  if (quizSelected) {
                    if (opt.correct) cls += ' is-correct';
                    else if (quizSelected === opt.key && !opt.correct) cls += ' is-wrong';
                  }
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      className={cls}
                      disabled={Boolean(quizSelected)}
                      onClick={() => {
                        setQuizSelected(opt.key);
                        if (opt.correct) setQuizScore((s) => s + 1);
                      }}
                    >
                      <span className="option-key">{opt.key}</span>
                      <div className="fc-quiz-math"><FormulaBlock latex={opt.latex} /></div>
                    </button>
                  );
                })}
              </div>
              {quizSelected && (
                <div className="fc-quiz-next">
                  {quizDeck[quizIdx].shortcutTip && (
                    <div className="formula-shortcut">
                      <MathText text={quizDeck[quizIdx].shortcutTip} />
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      if (quizIdx + 1 >= quizDeck.length) setQuizDone(true);
                      else {
                        setQuizIdx((i) => i + 1);
                        setQuizSelected(null);
                      }
                    }}
                  >
                    {quizIdx + 1 >= quizDeck.length ? 'View Score' : 'Next Formula →'}
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
