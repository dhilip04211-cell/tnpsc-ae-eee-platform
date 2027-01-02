import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Pause, Play, SkipBack, SkipForward, Square, Volume2 } from 'lucide-react';
import { speakLinesHandsFree, stopAudioRevision } from '../utils/audioRevision';
import { getPreferredLanguage, setPreferredLanguage, subscribePreferredLanguage } from '../utils/languagePref';

function stripLatexForSpeech(raw) {
  return String(raw || '')
    .replace(/\$\$?/g, ' ')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\times/g, ' times ')
    .replace(/\\cdot/g, ' dot ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\omega/g, ' omega ')
    .replace(/\\theta/g, ' theta ')
    .replace(/\\phi/g, ' phi ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function AudioRevisionPlayer({
  dueMistakes = [],
  formulas = [],
  notes = []
}) {
  const [playlistKey, setPlaylistKey] = useState('mistakes'); // 'mistakes' | 'formulas' | 'notes'
  const [lang, setLang] = useState(() => getPreferredLanguage());
  const [playing, setPlaying] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const unsub = subscribePreferredLanguage((next) => setLang(next));
    return () => {
      mountedRef.current = false;
      unsub();
      stopAudioRevision();
    };
  }, []);

  const tracks = useMemo(() => {
    if (playlistKey === 'formulas') {
      return (formulas || []).slice(0, 25).map((f, i) => ({
        id: f.id || i,
        title: f.title || `Formula ${i + 1}`,
        sub: f.unit_title || (f.unit_number ? `Unit ${f.unit_number}` : ''),
        line: `${f.title || 'Formula'}. ${stripLatexForSpeech(f.formula_latex || f.formulaLatex || '')}. ${stripLatexForSpeech(f.variables_note || f.exam_note || '')}`
      }));
    }
    if (playlistKey === 'notes') {
      return (notes || []).slice(0, 25).map((n, i) => ({
        id: n.id || i,
        title: n.topic_title || n.title || `Concept Note ${i + 1}`,
        sub: n.unit_title || (n.unit_number ? `Unit ${n.unit_number}` : ''),
        line: `${n.topic_title || n.title || ''}. ${stripLatexForSpeech(n.note_text || n.content || n.summary || '')}`.slice(0, 380)
      }));
    }
    return (dueMistakes || []).slice(0, 25).map((m, i) => {
      const optText = m.correctOption && m.options?.[m.correctOption]
        ? stripLatexForSpeech(m.options[m.correctOption])
        : '';
      const qShort = stripLatexForSpeech(m.questionText || '').slice(0, 200);
      const expShort = stripLatexForSpeech(m.explanation || '').slice(0, 180);
      return {
        id: m.key || m.id || i,
        title: `Mistake ${i + 1}${m.unitNumber ? ` · Unit ${m.unitNumber}` : ''}`,
        sub: m.topicTitle || 'Due Revision',
        line: `${qShort}. Correct answer: Option ${m.correctOption || ''}, ${optText}. ${expShort}`
      };
    });
  }, [playlistKey, dueMistakes, formulas, notes]);

  const stopPlayback = () => {
    stopAudioRevision();
    if (mountedRef.current) {
      setPlaying(false);
    }
  };

  const startFromIndex = (startIdx = 0) => {
    if (!tracks.length) return;
    const safeStart = Math.max(0, Math.min(tracks.length - 1, startIdx));
    const slice = tracks.slice(safeStart).map((t) => t.line);
    setPlaying(true);
    setCurrentIdx(safeStart);
    setCurrentText(tracks[safeStart]?.line || '');
    const ttsLang = lang === 'ta' ? 'tamil' : lang === 'ta-en' ? 'tamil' : 'english';
    speakLinesHandsFree(slice, {
      language: ttsLang,
      onLine: (offset, line) => {
        if (!mountedRef.current) return;
        setCurrentIdx(safeStart + offset);
        setCurrentText(line);
      },
      onDone: () => {
        if (!mountedRef.current) return;
        setPlaying(false);
      }
    });
  };

  const handlePlaylistChange = (key) => {
    stopPlayback();
    setPlaylistKey(key);
    setCurrentIdx(0);
    setCurrentText('');
  };

  const handleLangChange = (nextLang) => {
    setLang(nextLang);
    setPreferredLanguage(nextLang);
    if (playing) {
      stopPlayback();
    }
  };

  const activeTrack = tracks[currentIdx] || tracks[0] || null;

  return (
    <section className="panel-card audio-player-card">
      <div className="section-title-bar" style={{ marginBottom: 12 }}>
        <div>
          <h2><Headphones size={19} /> Hands-Free Audio Revision Playlist</h2>
          <p className="muted-text small">
            Commute-friendly voice readout for due mistakes, high-yield formulas, and quick notes. Works online &amp; offline via browser speech fallback.
          </p>
        </div>
        <div className="audio-lang-row">
          {[
            { id: 'en', label: 'English' },
            { id: 'ta-en', label: 'தமிழ் + Eng' },
            { id: 'ta', label: 'தமிழ்' }
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`chip-toggle ${lang === opt.id ? 'active' : ''}`}
              onClick={() => handleLangChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="audio-playlist-tabs">
        <button
          type="button"
          className={`filter-tab ${playlistKey === 'mistakes' ? 'active' : ''}`}
          onClick={() => handlePlaylistChange('mistakes')}
        >
          Due Mistakes ({Math.min(25, dueMistakes.length)})
        </button>
        <button
          type="button"
          className={`filter-tab ${playlistKey === 'formulas' ? 'active' : ''}`}
          onClick={() => handlePlaylistChange('formulas')}
        >
          High-Yield Formulas ({Math.min(25, formulas.length)})
        </button>
        <button
          type="button"
          className={`filter-tab ${playlistKey === 'notes' ? 'active' : ''}`}
          onClick={() => handlePlaylistChange('notes')}
        >
          Quick Notes ({Math.min(25, notes.length)})
        </button>
      </div>

      {tracks.length === 0 ? (
        <div className="empty-mini mt-12">
          No items available in this playlist yet. Add mistakes, bookmark formulas, or select topics above.
        </div>
      ) : (
        <>
          <div className="audio-now-playing">
            <div className="audio-now-meta">
              <span className="badge badge-blue">
                <Volume2 size={12} /> {playing ? 'Playing' : 'Ready'} · {currentIdx + 1} / {tracks.length}
              </span>
              <strong>{activeTrack?.title}</strong>
              {activeTrack?.sub && <span className="muted-text small">{activeTrack.sub}</span>}
            </div>
            <p className="audio-transcript">
              {currentText || activeTrack?.line}
            </p>
            <div className="audio-controls">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentIdx <= 0}
                onClick={() => startFromIndex(currentIdx - 1)}
              >
                <SkipBack size={15} /> Prev
              </button>
              {playing ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={stopPlayback}>
                  <Pause size={15} /> Pause
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => startFromIndex(currentIdx)}>
                  <Play size={15} /> {currentIdx > 0 ? 'Resume' : 'Play Playlist'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentIdx >= tracks.length - 1}
                onClick={() => startFromIndex(currentIdx + 1)}
              >
                Next <SkipForward size={15} />
              </button>
              {playing && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={stopPlayback}>
                  <Square size={14} /> Stop
                </button>
              )}
            </div>
          </div>

          <div className="audio-track-list">
            {tracks.map((tr, idx) => (
              <button
                key={tr.id}
                type="button"
                className={`audio-track-row ${idx === currentIdx ? 'is-active' : ''}`}
                onClick={() => startFromIndex(idx)}
              >
                <span className="audio-track-num">{idx + 1}</span>
                <span className="audio-track-info">
                  <strong>{tr.title}</strong>
                  {tr.sub && <span className="muted-text small">{tr.sub}</span>}
                </span>
                <span className="audio-track-play">
                  {idx === currentIdx && playing ? 'Playing' : 'Play'}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
