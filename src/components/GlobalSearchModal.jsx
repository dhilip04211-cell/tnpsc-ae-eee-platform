import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  FileQuestion,
  FileText,
  Film,
  Cpu,
  X,
  CornerDownLeft
} from 'lucide-react';
import { api } from '../utils/api';
import { getAllExtraVideoSearchItems } from '../data/extraUnitsAnimatedLectures';
import { UNIT5_VIDEO_LESSONS } from '../data/unit5AnimatedVideos';
import { loadExtraDrivePyqs } from '../utils/extraPyqLoader';

let cachedTopics = null;
let cachedNotesIdx = null;
let cachedYctIdx = null;
let cachedDrivePyqs = null;

export default function GlobalSearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [topicsData, setTopicsData] = useState(cachedTopics || { topics: [], subtopics: [] });
  const [notesIdx, setNotesIdx] = useState(cachedNotesIdx);
  const [yctIdx, setYctIdx] = useState(cachedYctIdx);
  const [drivePyqs, setDrivePyqs] = useState(cachedDrivePyqs || []);
  const [pyqResults, setPyqResults] = useState([]);
  const [searchingPyqs, setSearchingPyqs] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);

    if (!cachedTopics) {
      api.getTopicsIndex().then((d) => {
        cachedTopics = d || { topics: [], subtopics: [] };
        setTopicsData(cachedTopics);
      }).catch(() => {});
    }
    if (!cachedNotesIdx) {
      fetch('/data/yct-notes/index.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          cachedNotesIdx = d;
          setNotesIdx(d);
        })
        .catch(() => {});
    }
    if (!cachedYctIdx) {
      fetch('/data/yct/index.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          cachedYctIdx = d;
          setYctIdx(d);
        })
        .catch(() => {});
    }
    if (!cachedDrivePyqs) {
      loadExtraDrivePyqs()
        .then((bank) => {
          const matched = (bank?.questions || []).filter((item) => item && item.inSyllabus !== false);
          cachedDrivePyqs = matched;
          setDrivePyqs(matched);
        })
        .catch(() => {});
    }
  }, [open]);

  // Debounced PYQ search against backend
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setPyqResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setSearchingPyqs(true);
      api.getPyqs({ q: trimmed, limit: 6 })
        .then((res) => setPyqResults(res?.items || []))
        .catch(() => setPyqResults([]))
        .finally(() => setSearchingPyqs(false));
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  const videoItems = useMemo(() => {
    const unit5 = (UNIT5_VIDEO_LESSONS || []).map((l) => ({
      unitNumber: 5,
      unitTitle: 'Electrical Machines',
      slug: l.slug,
      title: l.title,
      category: l.category || 'Electrical Machines',
      url: `/unit/5/animated-videos/${l.slug}`
    }));
    return [...getAllExtraVideoSearchItems(), ...unit5];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];

    // 1. Syllabus Topics
    const topicHits = (topicsData.topics || [])
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.unit_title.toLowerCase().includes(q))
      .slice(0, q ? 8 : 5)
      .map((t) => ({
        key: `topic-${t.slug}`,
        group: 'Syllabus Topics',
        title: t.title,
        sub: `Unit ${t.roman_numeral}: ${t.unit_title}`,
        url: `/topic/${t.slug}`,
        icon: BookOpen
      }));
    out.push(...topicHits);

    // 2. Tamil Animated Videos
    const vidHits = videoItems
      .filter((v) => !q || v.title.toLowerCase().includes(q) || v.category.toLowerCase().includes(q) || v.unitTitle.toLowerCase().includes(q))
      .slice(0, q ? 6 : 4)
      .map((v) => ({
        key: `vid-${v.unitNumber}-${v.slug}`,
        group: 'Tamil Animated Videos',
        title: v.title,
        sub: `Unit ${v.unitNumber} · ${v.unitTitle} · ${v.category}`,
        url: v.url,
        icon: Film
      }));
    out.push(...vidHits);

    // 3. YCT Question Bank Units / Topics
    if (yctIdx?.units) {
      for (const u of yctIdx.units) {
        if (!q || u.title?.toLowerCase().includes(q) || `unit ${u.unitNumber}`.includes(q) || 'yct'.includes(q)) {
          out.push({
            key: `yct-u-${u.unitNumber}`,
            group: 'YCT Question Bank',
            title: `Unit ${u.unitNumber}: ${u.title}`,
            sub: `${(u.totalQuestions || 0).toLocaleString()} extracted MCQs from YCT Vol-I & II`,
            url: `/practice?tab=yct1&unit=${u.unitNumber}`,
            icon: Cpu
          });
        }
        if (q) {
          for (const t of u.topics || []) {
            if (t.title?.toLowerCase().includes(q)) {
              out.push({
                key: `yct-t-${u.unitNumber}-${t.slug}`,
                group: 'YCT Question Bank',
                title: t.title,
                sub: `Unit ${u.unitNumber} · ${t.total} YCT MCQs`,
                url: `/unit/${u.unitNumber}?tab=yct&topic=${t.slug}`,
                icon: Cpu
              });
            }
          }
        }
      }
    }

    // 4. YCT Notes Pages
    if (notesIdx?.units && q) {
      const pageNum = Number(q.replace(/^p\.?\s*/i, ''));
      for (const u of notesIdx.units) {
        const hitUnit = u.title?.toLowerCase().includes(q) || `unit ${u.unitNumber}`.includes(q) || 'notes'.includes(q);
        const hitPage = Number.isInteger(pageNum) && pageNum > 0 && (u.pages || []).includes(pageNum);
        if (hitUnit || hitPage) {
          out.push({
            key: `note-u-${u.unitNumber}-${hitPage ? pageNum : 'top'}`,
            group: 'YCT Notes (174 Pages)',
            title: hitPage ? `YCT Notes — Page ${pageNum} (Unit ${u.unitNumber})` : `YCT Notes — Unit ${u.unitNumber}: ${u.title}`,
            sub: `${u.pages?.length || 0} exact PDF pages`,
            url: `/unit/${u.unitNumber}?tab=notes`,
            icon: FileText
          });
        }
      }
    }

    // 5. Official Core PYQs
    for (const p of pyqResults) {
      const src = p.sources?.[0];
      out.push({
        key: `pyq-${p.id}`,
        group: 'Official 2024–2026 PYQs',
        title: String(p.questionText || '').slice(0, 95) + (String(p.questionText || '').length > 95 ? '…' : ''),
        sub: src ? `${src.exam_year} Paper · Q#${src.question_number}` : 'Official PYQ',
        url: `/pyq-bank?tab=all&q=${encodeURIComponent(query.trim())}`,
        icon: FileQuestion
      });
    }

    // 6. 7 Drive PYQs (matched to Code 400 Units I–X)
    if (q.length >= 2 && drivePyqs.length > 0) {
      const isNum = /^\d+$/.test(q);
      const driveHits = drivePyqs
        .filter((item) => {
          if (isNum && String(item.questionNumber) === q) return true;
          const hay = `${item.questionText || ''} ${item.paperLabel || ''} ${item.topicTitle || ''} ${item.questionNumber || ''}`.toLowerCase();
          return hay.includes(q);
        })
        .slice(0, 6);
      for (const item of driveHits) {
        out.push({
          key: `drive-${item.id}`,
          group: '7 Drive PYQs (Matched)',
          title: String(item.questionText || '').slice(0, 95) + (String(item.questionText || '').length > 95 ? '…' : ''),
          sub: `${item.paperLabel || 'Drive PYQ'} · Q#${item.questionNumber} · Unit ${item.unitNumber}${item.topicTitle ? ` · ${item.topicTitle}` : ''}`,
          url: item.topicSlug ? `/topic/${item.topicSlug}#section-pyqs` : `/unit/${item.unitNumber}?tab=drive`,
          icon: FileQuestion
        });
      }
    }

    return out.slice(0, 32);
  }, [query, topicsData, videoItems, yctIdx, notesIdx, pyqResults, drivePyqs]);

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  if (!open) return null;

  const goTo = (url) => {
    onClose();
    setQuery('');
    navigate(url);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      goTo(results[activeIdx].url);
    }
  };

  return (
    <div className="gsearch-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Global search">
      <div className="gsearch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="gsearch-input-row">
          <Search size={18} className="text-primary" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search syllabus topics, PYQs, YCT notes page #, or Tamil videos..."
            aria-label="Search across all study content"
          />
          <button type="button" className="gsearch-close" onClick={onClose} aria-label="Close search">
            <X size={18} />
          </button>
        </div>

        <div className="gsearch-results">
          {searchingPyqs && <div className="gsearch-hint">Searching official PYQs...</div>}
          {results.length === 0 ? (
            <div className="gsearch-empty">No matching topics, PYQs, notes, or videos found.</div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`gsearch-item ${idx === activeIdx ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => goTo(item.url)}
                >
                  <span className="gsearch-item-icon"><Icon size={16} /></span>
                  <span className="gsearch-item-text">
                    <span className="gsearch-item-title">{item.title}</span>
                    <span className="gsearch-item-sub">{item.group} · {item.sub}</span>
                  </span>
                  <CornerDownLeft size={14} className="gsearch-enter" />
                </button>
              );
            })
          )}
        </div>

        <div className="gsearch-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}
