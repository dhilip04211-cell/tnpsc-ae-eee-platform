import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Plus, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import { speakLinesHandsFree, stopAudioRevision } from '../utils/audioRevision';
import {
  TRAP_TAGS,
  addStarterTraps,
  addTrap,
  deleteTrap,
  loadStudyExtras,
  markTrapReviewed
} from '../utils/studyExtras';
import { useToast } from '../context/ToastContext';

export default function TrapNotebookPanel({ revision = 0 }) {
  const { showToast } = useToast();
  const [tag, setTag] = useState(TRAP_TAGS[0]);
  const [unitNumber, setUnitNumber] = useState(1);
  const [note, setNote] = useState('');
  const [filterTag, setFilterTag] = useState('all');
  const [playingAudio, setPlayingAudio] = useState(false);

  useEffect(() => () => stopAudioRevision(), []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const traps = useMemo(() => loadStudyExtras().traps || [], [revision]);

  const filtered = useMemo(
    () => (filterTag === 'all' ? traps : traps.filter((t) => t.tag === filterTag)),
    [traps, filterTag]
  );

  const togglePlayTraps = () => {
    if (playingAudio) {
      stopAudioRevision();
      setPlayingAudio(false);
      return;
    }
    const list = filtered.length ? filtered : traps;
    if (!list.length) {
      showToast('Add a trap note first to play audio.', 'info');
      return;
    }
    setPlayingAudio(true);
    speakLinesHandsFree(
      list.slice(0, 15).map((t, i) => `Trap ${i + 1}, Unit ${t.unitNumber}, ${t.tag}. ${t.note}`),
      { language: 'english', onDone: () => setPlayingAudio(false) }
    );
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!note.trim()) {
      showToast('Write a short 1-line exam trap note first.', 'error');
      return;
    }
    addTrap({ tag, unitNumber: Number(unitNumber), note });
    setNote('');
    showToast('Trap added to your Pre-Exam Sheet!', 'success');
  };

  const handleCopySheet = async () => {
    if (!traps.length) {
      showToast('Add traps before copying your sheet.', 'info');
      return;
    }
    const text = traps
      .map((t, i) => `${i + 1}. [U${t.unitNumber} · ${t.tag}] ${t.note}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(`TNPSC AE Code 400 — Pre-Exam 1-Line Trap Sheet\n\n${text}`);
      showToast('Copied your full Trap Sheet to clipboard!', 'success');
    } catch {
      showToast('Clipboard copy unavailable — select text to copy.', 'error');
    }
  };

  return (
    <section className="mon-card">
      <div className="mon-card-head">
        <h3><AlertTriangle size={16} /> Personal 1-Line Trap Notebook ({traps.length})</h3>
        <div className="mon-row-actions">
          <button type="button" className={`btn btn-sm ${playingAudio ? 'btn-primary' : 'btn-secondary'}`} onClick={togglePlayTraps}>
            {playingAudio ? <><VolumeX size={13} /> Stop Audio</> : <><Volume2 size={13} /> Listen Aloud</>}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { addStarterTraps(); showToast('Loaded 6 classic Code 400 traps!', 'success'); }}>
            <Sparkles size={13} /> Load 6 Classic Traps
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopySheet}>
            <Copy size={13} /> Copy 5-Min Sheet
          </button>
        </div>
      </div>

      <form className="trap-form" onSubmit={handleAdd}>
        <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Trap category">
          {TRAP_TAGS.map((tg) => (
            <option key={tg} value={tg}>{tg}</option>
          ))}
        </select>
        <select value={unitNumber} onChange={(e) => setUnitNumber(e.target.value)} aria-label="Unit number">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((u) => (
            <option key={u} value={u}>Unit {u}</option>
          ))}
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="1-line rule (e.g. 'Delta IL = √3·Iph; Star VL = √3·Vph')"
        />
        <button type="submit" className="btn btn-primary btn-sm">
          <Plus size={14} /> Add Trap
        </button>
      </form>

      <div className="nbell-filters">
        <button
          type="button"
          className={`nbell-filter-btn ${filterTag === 'all' ? 'active' : ''}`}
          onClick={() => setFilterTag('all')}
        >
          All ({traps.length})
        </button>
        {TRAP_TAGS.map((tg) => {
          const count = traps.filter((t) => t.tag === tg).length;
          if (!count) return null;
          return (
            <button
              key={tg}
              type="button"
              className={`nbell-filter-btn ${filterTag === tg ? 'active' : ''}`}
              onClick={() => setFilterTag(tg)}
            >
              {tg} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mon-empty-inline">
          No traps logged yet. Click <strong>Load 6 Classic Traps</strong> above or record every silly error you catch during practice!
        </div>
      ) : (
        <div className="trap-list">
          {filtered.map((item) => (
            <div key={item.id} className="trap-row">
              <div className="trap-body">
                <div className="trap-badges">
                  <span className="trap-unit-badge">Unit {item.unitNumber}</span>
                  <span className="trap-tag-badge">{item.tag}</span>
                  {item.reviewCount > 0 && (
                    <span className="trap-rev-badge">Reviewed {item.reviewCount}×</span>
                  )}
                </div>
                <p>{item.note}</p>
              </div>
              <div className="trap-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => markTrapReviewed(item.id)}
                  title="Mark reviewed"
                >
                  <CheckCircle2 size={13} /> Got it
                </button>
                <button
                  type="button"
                  className="nbell-del-btn"
                  onClick={() => deleteTrap(item.id)}
                  aria-label="Delete trap"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
