import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import katex from 'katex';
import { buildFormulaDeck, loadStudyExtras, rateFlashcard } from '../utils/studyExtras';
import { startCountdownSession } from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';
import { speakLinesHandsFree, stopAudioRevision } from '../utils/audioRevision';

function FormulaMath({ latex }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(String(latex || ''), { throwOnError: false, displayMode: true });
    } catch {
      return '';
    }
  }, [latex]);
  if (!latex) return null;
  if (!html) return <code>{latex}</code>;
  return <div className="ulab-katex" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function FormulaFlashcardSprint({ revision = 0 }) {
  const [unitFilter, setUnitFilter] = useState('all');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);

  useEffect(() => () => stopAudioRevision(), []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ratings = useMemo(() => loadStudyExtras().flashcards || {}, [revision]);
  const deck = useMemo(() => buildFormulaDeck(unitFilter), [unitFilter]);

  const prioritizedDeck = useMemo(() => {
    const rank = { again: 0, '': 1, shaky: 2, mastered: 3 };
    return [...deck].sort((a, b) => (rank[ratings[a.id]?.rating || ''] ?? 1) - (rank[ratings[b.id]?.rating || ''] ?? 1));
  }, [deck, ratings]);

  const masteredCount = deck.filter((c) => ratings[c.id]?.rating === 'mastered').length;
  const shakyCount = deck.filter((c) => ratings[c.id]?.rating === 'shaky' || ratings[c.id]?.rating === 'again').length;
  const card = prioritizedDeck[index % Math.max(1, prioritizedDeck.length)] || null;

  const handleRate = (rating) => {
    if (!card) return;
    rateFlashcard(card.id, rating);
    setFlipped(false);
    setIndex((i) => (i + 1) % Math.max(1, prioritizedDeck.length));
  };

  const start10MinSprint = () => {
    recordStudyHeartbeat();
    startCountdownSession({
      id: `flash_${unitFilter}_${Date.now()}`,
      title: unitFilter === 'all' ? '10-Min Formula Flashcard Sprint (All Units)' : `10-Min Formula Sprint (Unit ${unitFilter})`,
      subtitle: 'Recall formula + unit + exam trap before flipping',
      targetMinutes: 10,
      route: '/monitor?tab=extras'
    });
  };

  const toggleListenDeck = () => {
    if (playingAudio) {
      stopAudioRevision();
      setPlayingAudio(false);
      return;
    }
    const items = prioritizedDeck.slice(0, 10);
    if (!items.length) return;
    setPlayingAudio(true);
    speakLinesHandsFree(
      items.map((c) => `${c.label}. Unit ${c.unit || 'check'}. ${c.shortcut || ''} ${c.trap ? `Trap: ${c.trap}` : ''}`),
      { language: 'english', onDone: () => setPlayingAudio(false) }
    );
  };

  return (
    <section className="mon-card">
      <div className="mon-card-head">
        <h3><Sparkles size={16} /> Rapid 10-Min Formula Flashcard Sprint</h3>
        <div className="mon-row-actions">
          <button type="button" className={`btn btn-sm ${playingAudio ? 'btn-primary' : 'btn-secondary'}`} onClick={toggleListenDeck}>
            {playingAudio ? <><VolumeX size={13} /> Stop</> : <><Volume2 size={13} /> Audio Mode</>}
          </button>
          <select
            className="fc-unit-select"
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setIndex(0);
              setFlipped(false);
            }}
            aria-label="Filter flashcards by unit"
          >
            <option value="all">All 10 Units ({deck.length})</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((u) => (
              <option key={u} value={String(u)}>Unit {u}</option>
            ))}
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={start10MinSprint}>
            <Play size={13} /> Start 10m Timer
          </button>
        </div>
      </div>

      <div className="fc-stats-line">
        <span><Flame size={13} /> Deck: <strong>{prioritizedDeck.length}</strong> formulas</span>
        <span className="text-success">Mastered: <strong>{masteredCount}</strong></span>
        <span className="text-amber">Review Soon: <strong>{shakyCount}</strong></span>
      </div>

      {!card ? (
        <div className="mon-empty-inline">No formulas available in this selection.</div>
      ) : (
        <div className={`fc-card ${flipped ? 'is-flipped' : ''}`}>
          <div className="fc-card-meta">
            <span>Unit {card.romanNumeral} · {card.sectionTitle}</span>
            <span>Card {(index % prioritizedDeck.length) + 1} / {prioritizedDeck.length}</span>
          </div>
          <h4>{card.label}</h4>
          {!flipped ? (
            <div className="fc-front">
              <p>Try recalling the exact equation, SI unit ({card.unit || 'check'}), and any Code 400 trap in your head first.</p>
              <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>
                <RotateCcw size={15} /> Flip Card to Check
              </button>
            </div>
          ) : (
            <div className="fc-back">
              <FormulaMath latex={card.latex} />
              {card.unit && <div className="ulab-unit-line">Unit: <strong>{card.unit}</strong></div>}
              {card.shortcut && <p className="ulab-shortcut"><strong>Shortcut:</strong> {card.shortcut}</p>}
              {card.trap && <p className="ulab-trap"><span><strong>Trap:</strong> {card.trap}</span></p>}
              {card.tamil && <p className="ulab-tamil">{card.tamil}</p>}
              <div className="fc-rate-row">
                <button type="button" className="fc-rate-btn is-again" onClick={() => handleRate('again')}>
                  Again (Weak)
                </button>
                <button type="button" className="fc-rate-btn is-shaky" onClick={() => handleRate('shaky')}>
                  Shaky (Review)
                </button>
                <button type="button" className="fc-rate-btn is-mastered" onClick={() => handleRate('mastered')}>
                  Mastered ✓
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
