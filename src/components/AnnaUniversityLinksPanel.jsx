import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  GraduationCap,
  Search,
  Sparkles
} from 'lucide-react';
import { ANNA_UNIVERSITY_POWER_LINKS } from '../data/powerSystemLabData';
import { emitSyllabusStateChanged } from '../utils/studyStore';

const BM_KEY = 'ae_eee_au_links_bm_v1';

function loadBookmarks() {
  try {
    const raw = localStorage.getItem(BM_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function AnnaUniversityLinksPanel({ onOpenPowerLab }) {
  const [regFilter, setRegFilter] = useState('all'); // all | Reg 2021 | Reg 2017 | NPTEL | saved
  const [search, setSearch] = useState('');
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks());

  useEffect(() => {
    const sync = () => setBookmarks(loadBookmarks());
    window.addEventListener('ae-eee-account-switched', sync);
    window.addEventListener('ae-eee-state-changed', sync);
    return () => {
      window.removeEventListener('ae-eee-account-switched', sync);
      window.removeEventListener('ae-eee-state-changed', sync);
    };
  }, []);

  const toggleBm = (id) => {
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      try {
        localStorage.setItem(BM_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      emitSyllabusStateChanged('au_links');
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANNA_UNIVERSITY_POWER_LINKS.filter((item) => {
      if (regFilter === 'saved' && !bookmarks[item.id]) return false;
      if (regFilter !== 'all' && regFilter !== 'saved' && item.regulation !== regFilter) return false;
      if (!q) return true;
      const hay = `${item.subjectCode} ${item.title} ${item.provider} ${item.tnpscUnits} ${item.notes}`.toLowerCase();
      return hay.includes(q);
    });
  }, [regFilter, search, bookmarks]);

  const savedCount = Object.keys(bookmarks).length;

  return (
    <div className="au-links-wrap">
      <div className="plab-hero">
        <div>
          <div className="cs-eyebrow">
            <GraduationCap size={14} />
            <span>TAMIL NADU ANNA UNIVERSITY · DIRECT EXTERNAL SOURCES</span>
          </div>
          <h2>Power Systems Notes, Question Banks &amp; NPTEL Links</h2>
          <p className="cs-hero-desc">
            Direct links to verified Anna University <strong>Reg 2021 &amp; Reg 2017</strong> Power System subjects (EE3501, EE3401, EE3601, EE3602, EE3701, ME8792) mapped straight to TNPSC AE Code 400 topics.
          </p>
        </div>
        {onOpenPowerLab && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenPowerLab}>
            <Sparkles size={15} /> Open Power Lab (30/30)
          </button>
        )}
      </div>

      {/* TNPSC -> AU Study Roadmap */}
      <div className="cs-table-block au-roadmap-card">
        <div className="cs-table-caption">Fastest 30/30 Reading Order (Anna University → TNPSC Code 400)</div>
        <div className="table-scroll">
          <table className="cs-table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>AU Subject Code</th>
                <th>Target TNPSC Topics</th>
                <th>Expected Qs</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="cs-td-key">1st</td>
                <td>EE3501 / EE8501</td>
                <td>Per-Unit, Y-Bus/Z-Bus, Load Flow, Faults, Stability</td>
                <td><strong>9–10 Qs</strong></td>
              </tr>
              <tr>
                <td className="cs-td-key">2nd</td>
                <td>EE3401 / EE8402</td>
                <td>Line L/C, ABCD, Ferranti, Corona, Sag, Insulators, Cables</td>
                <td><strong>6–7 Qs</strong></td>
              </tr>
              <tr>
                <td className="cs-td-key">3rd</td>
                <td>EE3601 / EE8602</td>
                <td>Circuit Breakers, RRRV, Distance Relays, Buchholz, Differential</td>
                <td><strong>6–7 Qs</strong></td>
              </tr>
              <tr>
                <td className="cs-td-key">4th</td>
                <td>EE3602 / EE8702 &amp; ME8792</td>
                <td>Load Curve, Diversity Factor, Economic Dispatch, ALFC/AVR, Plants</td>
                <td><strong>5–6 Qs</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="cs-toolbar">
        <div className="search-input-wrap cs-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search subject code (EE3501, EE3601, ME8792...) or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="cs-filter-group">
          {[
            { id: 'all', label: `All (${ANNA_UNIVERSITY_POWER_LINKS.length})` },
            { id: 'Reg 2021', label: 'Reg 2021' },
            { id: 'Reg 2017', label: 'Reg 2017' },
            { id: 'NPTEL', label: 'NPTEL Video' },
            { id: 'saved', label: `Saved (${savedCount})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`cs-filter-btn ${regFilter === f.id ? 'active' : ''}`}
              onClick={() => setRegFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Link Cards Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">No Anna University resources matched your filter.</div>
      ) : (
        <div className="au-links-grid">
          {filtered.map((item) => {
            const isSaved = Boolean(bookmarks[item.id]);
            return (
              <article key={item.id} className="au-link-card">
                <div className="au-link-top">
                  <div className="au-code-group">
                    <span className="au-code">{item.subjectCode}</span>
                    <span className="cs-unit-tag">{item.regulation}</span>
                    <span className="au-provider">{item.provider}</span>
                  </div>
                  <button
                    type="button"
                    className={`au-bm-btn ${isSaved ? 'active' : ''}`}
                    onClick={() => toggleBm(item.id)}
                    title={isSaved ? 'Remove bookmark' : 'Save link'}
                  >
                    <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <h3>{item.title}</h3>
                <p className="au-link-notes">{item.notes}</p>
                <div className="au-link-meta">
                  <span><strong>TNPSC Map:</strong> {item.tnpscUnits}</span>
                </div>
                <div className="au-link-foot">
                  <span className="au-priority">{item.priority}</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    Open Direct Link <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
