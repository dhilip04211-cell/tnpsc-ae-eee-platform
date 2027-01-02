import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  Languages,
  LayoutList,
  Lightbulb,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Zap
} from 'lucide-react';
import { getUnitCheatSheet } from '../data/unitCheatSheets';
import { FormulaBlock } from './MathText';
import InteractiveUnitVisuals from './InteractiveUnitVisuals';
import {
  MASTERY_STATUSES,
  loadCheatMastery,
  setCheatSectionMastery
} from '../utils/cheatSheetMastery';

export default function UnitCheatSheetPanel({ unitNumber, onOpenNotes }) {
  const sheet = getUnitCheatSheet(unitNumber);
  const [showTamil, setShowTamil] = useState(true);
  const [compactScan, setCompactScan] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | unread | read | revision | mastered
  const [masteryMap, setMasteryMap] = useState(() => loadCheatMastery());

  useEffect(() => {
    const onAccountSwitch = () => {
      setMasteryMap(loadCheatMastery());
    };
    const onStateChanged = (e) => {
      if (e?.detail?.kind === 'restore' || e?.detail?.kind === 'cheat_mastery') {
        setMasteryMap(loadCheatMastery());
      }
    };
    window.addEventListener('ae-eee-account-switched', onAccountSwitch);
    window.addEventListener('ae-eee-state-changed', onStateChanged);
    return () => {
      window.removeEventListener('ae-eee-account-switched', onAccountSwitch);
      window.removeEventListener('ae-eee-state-changed', onStateChanged);
    };
  }, []);

  useEffect(() => {
    setSearch('');
    setStatusFilter('all');
  }, [unitNumber]);

  const sections = sheet?.sections || [];

  const counts = useMemo(() => {
    const c = { total: sections.length, mastered: 0, revision: 0, read: 0, unread: 0 };
    sections.forEach((sec) => {
      const st = masteryMap[sec.id] || '';
      if (st === 'mastered') c.mastered++;
      else if (st === 'revision') c.revision++;
      else if (st === 'read') c.read++;
      else c.unread++;
    });
    return c;
  }, [sections, masteryMap]);

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sections.filter((sec) => {
      const st = masteryMap[sec.id] || '';
      if (statusFilter === 'unread' && st) return false;
      if (statusFilter !== 'all' && statusFilter !== 'unread' && st !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        sec.title,
        sec.subtitle,
        sec.summaryEn,
        sec.summaryTa,
        ...(sec.formulas || []).flatMap((f) => [f.label, f.unit, f.trap, f.shortcut, f.tamil]),
        ...(sec.tables || []).flatMap((t) => [t.caption, ...t.headers, ...t.rows.flat()]),
        ...(sec.traps || []).flatMap((t) => [t.en, t.ta])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sections, masteryMap, statusFilter, search]);

  if (!sheet) {
    return (
      <div className="empty-state">
        Cheat sheet notes are not available for Unit {unitNumber} yet.
      </div>
    );
  }

  const handleSetStatus = (sectionId, status) => {
    const next = setCheatSectionMastery(sectionId, status);
    setMasteryMap(next);
  };

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(`cs-sec-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const progressPct = counts.total ? Math.round(((counts.mastered + counts.read) / counts.total) * 100) : 0;

  return (
    <div className={`cs-wrap ${compactScan ? 'cs-compact' : ''}`}>
      {/* Header Summary Card */}
      <div className="cs-hero-card">
        <div className="cs-hero-top">
          <div>
            <div className="cs-eyebrow">
              <Sparkles size={13} />
              <span>
                1-PAGE REVISION SHEET · UNIT {sheet.romanNumeral}
                {sheet.isThinUnit ? ' · EXPANDED NOTES' : ''}
              </span>
            </div>
            <h2>Unit {sheet.romanNumeral} — {sheet.title}</h2>
            <p className="cs-hero-desc">{sheet.overviewEn}</p>
            {showTamil && sheet.overviewTa && (
              <p className="cs-hero-desc-ta">{sheet.overviewTa}</p>
            )}
          </div>
          <div className="cs-hero-actions">
            <button
              type="button"
              className={`cs-action-btn ${showTamil ? 'active' : ''}`}
              onClick={() => setShowTamil((v) => !v)}
            >
              <Languages size={15} />
              <span>{showTamil ? 'Tamil + EN' : 'English Only'}</span>
            </button>
            <button
              type="button"
              className={`cs-action-btn ${compactScan ? 'active' : ''}`}
              onClick={() => setCompactScan((v) => !v)}
            >
              <LayoutList size={15} />
              <span>{compactScan ? 'Expanded View' : 'Quick Scan'}</span>
            </button>
            <button
              type="button"
              className="cs-action-btn no-print"
              onClick={() => window.print()}
              title="Print this cheat sheet or save it as PDF"
            >
              <Printer size={15} />
              <span>Print / Save PDF</span>
            </button>
            {onOpenNotes && (
              <button
                type="button"
                className="btn btn-secondary btn-sm no-print"
                onClick={onOpenNotes}
              >
                <FileText size={15} />
                <span>YCT PDF ({sheet.yctPageCount}p)</span>
              </button>
            )}
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="cs-mastery-bar-wrap">
          <div className="cs-mastery-meta">
            <span>
              <strong>{counts.mastered}</strong> Mastered · <strong>{counts.read}</strong> Read ·{' '}
              <strong>{counts.revision}</strong> Needs Revision · <strong>{counts.unread}</strong> Unread
            </span>
            <strong>{progressPct}% Reviewed</strong>
          </div>
          <div className="progress-bar-lg">
            <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Jump Links — especially helpful for Unit 6's 6 sub-sections */}
        <div className="cs-jump-strip" aria-label="Jump to section">
          {sections.map((sec) => {
            const st = masteryMap[sec.id] || '';
            return (
              <button
                key={sec.id}
                type="button"
                className={`cs-jump-btn ${st ? `status-${st}` : ''}`}
                onClick={() => scrollToSection(sec.id)}
              >
                {st === 'mastered' ? (
                  <CheckCircle2 size={13} />
                ) : st === 'revision' ? (
                  <RotateCcw size={13} />
                ) : st === 'read' ? (
                  <BookOpen size={13} />
                ) : null}
                <span>{sec.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Unit Waveform / Curve */}
      {!compactScan && <InteractiveUnitVisuals unitNumber={unitNumber} />}

      {/* Toolbar: Search + Mastery Filter */}
      <div className="cs-toolbar">
        <div className="search-input-wrap cs-search">
          <Search size={16} />
          <input
            type="text"
            placeholder={`Search formulas, tables, traps in Unit ${sheet.romanNumeral}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="cs-filter-group" role="group" aria-label="Filter by mastery status">
          {[
            { key: 'all', label: `All (${counts.total})` },
            { key: 'revision', label: `Revision (${counts.revision})` },
            { key: 'mastered', label: `Mastered (${counts.mastered})` },
            { key: 'unread', label: `Unread (${counts.unread})` }
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              className={`cs-filter-btn ${statusFilter === f.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sections */}
      {filteredSections.length === 0 ? (
        <div className="empty-state">
          No sections match your current filter or search.
        </div>
      ) : (
        <div className="cs-sections-stack">
          {filteredSections.map((sec) => {
            const curStatus = masteryMap[sec.id] || '';
            return (
              <article
                key={sec.id}
                id={`cs-sec-${sec.id}`}
                className={`cs-section-card ${curStatus ? `cs-sec-${curStatus}` : ''}`}
              >
                <header className="cs-section-head">
                  <div>
                    <h3>{sec.title}</h3>
                    {sec.subtitle && <p className="cs-section-sub">{sec.subtitle}</p>}
                  </div>
                  <div className="cs-status-controls" role="group" aria-label={`Mark status for ${sec.title}`}>
                    {MASTERY_STATUSES.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        className={`cs-status-btn status-${m.key} ${curStatus === m.key ? 'active' : ''}`}
                        onClick={() => handleSetStatus(sec.id, m.key)}
                        title={`Mark as ${m.label} (click again to clear)`}
                      >
                        {m.key === 'mastered' && <CheckCircle2 size={13} />}
                        {m.key === 'revision' && <RotateCcw size={13} />}
                        {m.key === 'read' && <BookOpen size={13} />}
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </header>

                {!compactScan && (sec.summaryEn || (showTamil && sec.summaryTa)) && (
                  <div className="cs-section-summary">
                    {sec.summaryEn && <p>{sec.summaryEn}</p>}
                    {showTamil && sec.summaryTa && <p className="cs-ta-line">{sec.summaryTa}</p>}
                  </div>
                )}

                {/* Comparison Tables */}
                {(sec.tables || []).map((tbl, ti) => (
                  <div key={ti} className="cs-table-block">
                    {tbl.caption && <div className="cs-table-caption">{tbl.caption}</div>}
                    <div className="table-scroll">
                      <table className="cs-table">
                        <thead>
                          <tr>
                            {tbl.headers.map((h, hi) => (
                              <th key={hi}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className={ci === 0 ? 'cs-td-key' : ''}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {/* Formulas + SI Unit + Exam Trap + Shortcut */}
                {(sec.formulas || []).length > 0 && (
                  <div className="cs-formulas-grid">
                    {sec.formulas.map((f, fi) => (
                      <div key={fi} className="cs-formula-card">
                        <div className="cs-formula-top">
                          <span className="cs-formula-label">{f.label}</span>
                          {f.unit && <span className="cs-unit-tag">SI: {f.unit}</span>}
                        </div>
                        <div className="cs-formula-math">
                          <FormulaBlock latex={f.latex} />
                        </div>
                        {f.shortcut && (
                          <div className="cs-callout cs-callout-shortcut">
                            <Lightbulb size={14} />
                            <span><strong>Shortcut:</strong> {f.shortcut}</span>
                          </div>
                        )}
                        {f.trap && (
                          <div className="cs-callout cs-callout-trap">
                            <AlertTriangle size={14} />
                            <span><strong>Exam Trap:</strong> {f.trap}</span>
                          </div>
                        )}
                        {showTamil && f.tamil && (
                          <div className="cs-callout cs-callout-ta">
                            <Languages size={14} />
                            <span>{f.tamil}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Extra High-Yield Traps & Mnemonics */}
                {(sec.traps || []).length > 0 && (
                  <div className="cs-traps-list">
                    {sec.traps.map((t, ti) => (
                      <div key={ti} className="cs-trap-row">
                        <Zap size={15} className="cs-trap-icon" />
                        <div>
                          <div className="cs-trap-en">{t.en}</div>
                          {showTamil && t.ta && <div className="cs-trap-ta">{t.ta}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
