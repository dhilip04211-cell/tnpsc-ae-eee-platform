import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, ExternalLink, GraduationCap, Search, Sparkles } from 'lucide-react';
import { UNIT_AU_LINKS } from '../data/unitAuLinksData';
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

export default function UnitAuLinksPanel({ unitNumber, unitRoman, unitTitle, onOpenLab }) {
  const links = UNIT_AU_LINKS[Number(unitNumber)] || [];
  const [regFilter, setRegFilter] = useState('all');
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
        // ignore storage errors
      }
      emitSyllabusStateChanged('au_links');
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links.filter((item) => {
      if (regFilter === 'saved' && !bookmarks[item.id]) return false;
      if (regFilter !== 'all' && regFilter !== 'saved' && item.regulation !== regFilter) return false;
      if (!q) return true;
      return `${item.subjectCode} ${item.title} ${item.provider} ${item.tnpscUnits} ${item.notes}`.toLowerCase().includes(q);
    });
  }, [links, regFilter, search, bookmarks]);

  const savedCount = links.filter((l) => bookmarks[l.id]).length;

  return (
    <div className="au-links-wrap">
      <div className="plab-hero">
        <div>
          <div className="cs-eyebrow">
            <GraduationCap size={14} />
            <span>ANNA UNIVERSITY · UNIT {unitRoman} EXTERNAL SOURCES</span>
          </div>
          <h2>{unitTitle} — AU Notes, Question Banks &amp; NPTEL Links</h2>
          <p className="cs-hero-desc">
            Direct references to Anna University <strong>Reg 2021 &amp; Reg 2017</strong> subjects and NPTEL IIT lecture courses mapped to TNPSC Code 400 Unit {unitRoman}.
          </p>
        </div>
        {onOpenLab && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenLab}>
            <Sparkles size={15} /> Open Unit {unitRoman} Lab
          </button>
        )}
      </div>

      <div className="cs-toolbar">
        <div className="search-input-wrap cs-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search subject code or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="cs-filter-group">
          {[
            { id: 'all', label: `All (${links.length})` },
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

      {filtered.length === 0 ? (
        <div className="empty-state">No resources matched your filter for Unit {unitRoman}.</div>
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
