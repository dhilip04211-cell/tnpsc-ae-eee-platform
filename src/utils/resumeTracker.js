/**
 * Exact "Resume Where You Left Off" tracker.
 * Saves the exact route (with query params/hash), scroll position, exact paragraph or
 * question card anchor ID, and a short text snippet so reopening the app or signing
 * back in (including across devices via Firebase) auto-opens and scrolls right back.
 */

export const RESUME_POS_KEY = 'ae_eee_resume_position_v1';
const LAST_ATTENDED_KEY = 'ae_eee_last_attended_anchor_v1';
const SESSION_RESUMED_KEY = 'ae_eee_resume_done_session_v1';

let lastAttendedMemory = null;
let highlightTimer = null;

function safeParse(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeText(raw, maxLen = 90) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isTrackableRoute(route) {
  const r = String(route || '');
  if (!r || !r.startsWith('/')) return false;
  return true;
}

export function getResumePosition() {
  try {
    const parsed = safeParse(localStorage.getItem(RESUME_POS_KEY));
    if (!parsed || !isTrackableRoute(parsed.route)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveResumePosition(pos) {
  if (!pos || !isTrackableRoute(pos.route)) return null;
  const clean = {
    route: String(pos.route).slice(0, 320),
    scrollY: Math.max(0, Math.round(Number(pos.scrollY || 0))),
    anchorId: String(pos.anchorId || '').slice(0, 140),
    anchorType: ['question', 'paragraph', 'section'].includes(pos.anchorType)
      ? pos.anchorType
      : 'section',
    anchorIndex: Number.isFinite(Number(pos.anchorIndex)) ? Math.max(0, Math.round(Number(pos.anchorIndex))) : -1,
    snippet: normalizeText(pos.snippet || '', 72),
    label: normalizeText(pos.label || '', 80),
    updatedAt: pos.updatedAt || new Date().toISOString()
  };
  try {
    localStorage.setItem(RESUME_POS_KEY, JSON.stringify(clean));
  } catch {
    // ignore quota errors
  }
  return clean;
}

export function clearResumePosition() {
  lastAttendedMemory = null;
  try {
    localStorage.removeItem(RESUME_POS_KEY);
    localStorage.removeItem(LAST_ATTENDED_KEY);
  } catch {
    // ignore
  }
}

export function markSessionResumeHandled() {
  try {
    sessionStorage.setItem(SESSION_RESUMED_KEY, '1');
  } catch {
    // ignore
  }
}

export function hasSessionResumeHandled() {
  try {
    return sessionStorage.getItem(SESSION_RESUMED_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearSessionResumeHandled() {
  try {
    sessionStorage.removeItem(SESSION_RESUMED_KEY);
  } catch {
    // ignore
  }
}

function getReadablePageLabel(route) {
  const path = String(route || '').split('?')[0].split('#')[0];
  const h1 = typeof document !== 'undefined' ? document.querySelector('main h1, .topic-hero h1, .unit-hero h1, h1') : null;
  const h1Text = normalizeText(h1?.textContent || '', 48);
  if (h1Text) return h1Text;
  if (path.startsWith('/topic/')) return 'Topic Study';
  if (path.startsWith('/unit/')) return `Unit ${path.split('/')[2]}`;
  if (path.startsWith('/pyq-bank')) return 'PYQ Bank';
  if (path.startsWith('/practice')) return 'Practice';
  if (path.startsWith('/revision')) return 'Revision';
  if (path.startsWith('/exam/')) return 'Mock Exam';
  if (path.startsWith('/library')) return 'Drive Library';
  if (path.startsWith('/reader/')) return 'PDF Reader';
  if (path.startsWith('/monitor')) return 'Study Monitor';
  return 'Dashboard';
}

/**
 * Called whenever a user clicks/answers a question card so that exact question is
 * guaranteed to be the resume target even if they immediately close or sign out.
 */
export function markQuestionAttended({ anchorId = '', snippet = '', label = '' } = {}) {
  if (typeof window === 'undefined') return;
  const route = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const info = {
    route,
    anchorId: String(anchorId || '').slice(0, 140),
    anchorType: 'question',
    snippet: normalizeText(snippet, 72),
    label: normalizeText(label || getReadablePageLabel(route), 80),
    at: Date.now()
  };
  lastAttendedMemory = info;
  try {
    localStorage.setItem(LAST_ATTENDED_KEY, JSON.stringify(info));
  } catch {
    // ignore
  }
  const saved = saveResumePosition({
    route,
    scrollY: window.scrollY || 0,
    anchorId: info.anchorId,
    anchorType: 'question',
    snippet: info.snippet,
    label: info.label,
    updatedAt: new Date().toISOString()
  });
  window.dispatchEvent(new CustomEvent('ae-eee-resume-updated', { detail: saved }));
}

function getAnchorCandidates() {
  if (typeof document === 'undefined') return [];
  const selectors = [
    '[data-resume-id]',
    'article.pyq-card',
    '.mistake-card',
    '.concept-block p',
    '.concept-block h3',
    '.tamil-callout p',
    '.formula-card',
    '.rev-topic-card',
    '.example-card',
    'section.learning-section > h2',
    'main section p'
  ];
  const seen = new Set();
  const nodes = [];
  for (const sel of selectors) {
    document.querySelectorAll(sel).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      const rect = el.getBoundingClientRect();
      if (rect.height < 18 || rect.width < 40) return;
      nodes.push({ el, rect, sel });
    });
  }
  return nodes;
}

/**
 * Detects the exact question or paragraph currently at the user's reading line and persists it.
 */
export function captureAndSaveResumePosition(routeOverride = '') {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const route =
    routeOverride ||
    `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (!isTrackableRoute(route)) return null;

  const scrollY = Math.max(0, Math.round(window.scrollY || document.documentElement.scrollTop || 0));
  const pageLabel = getReadablePageLabel(route);

  // If the user interacted with a question very recently on this route AND it's still near viewport, prefer it!
  const recent = lastAttendedMemory || safeParse(localStorage.getItem(LAST_ATTENDED_KEY));
  if (recent && recent.route === route && Date.now() - Number(recent.at || 0) < 90_000 && recent.anchorId) {
    const qEl =
      document.querySelector(`[data-resume-id="${CSS.escape ? CSS.escape(recent.anchorId) : recent.anchorId}"]`) ||
      document.getElementById(recent.anchorId);
    if (qEl) {
      const r = qEl.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight + 120) {
        return saveResumePosition({
          route,
          scrollY,
          anchorId: recent.anchorId,
          anchorType: 'question',
          snippet: recent.snippet,
          label: recent.label || pageLabel,
          updatedAt: new Date().toISOString()
        });
      }
    }
  }

  // Otherwise locate the exact question/paragraph closest to the reading line (~110px below top)
  const readingLine = 110;
  const candidates = getAnchorCandidates();
  let best = null;
  let bestScore = Infinity;

  candidates.forEach((item, idx) => {
    const { el, rect } = item;
    // Skip elements fully above the header or way below viewport
    if (rect.bottom < 64 || rect.top > window.innerHeight * 0.85) return;
    const dist = Math.abs(rect.top - readingLine);
    // Slightly prioritize explicit question cards with data-resume-id
    const isQuestion = el.hasAttribute('data-resume-id') || el.classList.contains('pyq-card') || el.classList.contains('mistake-card');
    const weighted = isQuestion ? dist * 0.82 : dist;
    if (weighted < bestScore) {
      bestScore = weighted;
      best = { el, idx, isQuestion };
    }
  });

  if (best) {
    const el = best.el;
    const anchorId = el.getAttribute('data-resume-id') || el.id || '';
    const rawText = el.querySelector('.pyq-question-body, p, h3, h4')?.textContent || el.textContent || '';
    const snippet = normalizeText(rawText, 72);
    const qPill = el.querySelector('.q-index-pill')?.textContent?.trim() || '';
    const label = best.isQuestion && qPill ? `${pageLabel} · ${qPill}` : pageLabel;
    return saveResumePosition({
      route,
      scrollY,
      anchorId,
      anchorType: best.isQuestion ? 'question' : el.tagName === 'P' ? 'paragraph' : 'section',
      anchorIndex: best.idx,
      snippet,
      label,
      updatedAt: new Date().toISOString()
    });
  }

  // Even on top of a page, save the route so reopening brings them right back to this page
  return saveResumePosition({
    route,
    scrollY,
    anchorId: '',
    anchorType: 'section',
    anchorIndex: -1,
    snippet: '',
    label: pageLabel,
    updatedAt: new Date().toISOString()
  });
}

function findTargetElement(pos) {
  if (!pos || typeof document === 'undefined') return null;

  // 1. Exact data-resume-id or DOM id
  if (pos.anchorId) {
    try {
      const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(pos.anchorId) : pos.anchorId;
      const byData = document.querySelector(`[data-resume-id="${escaped}"]`);
      if (byData) return byData;
    } catch {
      // ignore selector error
    }
    const byId = document.getElementById(pos.anchorId);
    if (byId) return byId;
  }

  // 2. Exact snippet match among paragraphs / questions
  if (pos.snippet && pos.snippet.length >= 16) {
    const needle = pos.snippet.toLowerCase().replace(/\s+/g, ' ').slice(0, 42);
    const pool = document.querySelectorAll(
      '[data-resume-id], article.pyq-card, .mistake-card, .concept-block p, .tamil-callout p, .formula-card, .rev-topic-card, .example-card, main p'
    );
    for (const el of pool) {
      const txt = String(el.textContent || '').toLowerCase().replace(/\s+/g, ' ');
      if (txt.includes(needle)) return el;
    }
  }

  return null;
}

function pulseHighlight(el) {
  if (!el) return;
  if (highlightTimer) {
    clearTimeout(highlightTimer);
    document.querySelectorAll('.resume-highlight-pulse').forEach((n) => n.classList.remove('resume-highlight-pulse'));
  }
  el.classList.add('resume-highlight-pulse');
  highlightTimer = setTimeout(() => {
    el.classList.remove('resume-highlight-pulse');
  }, 3200);
}

/**
 * Waits for lazy page content / API fetches to render, then auto-scrolls smoothly
 * to the exact paragraph or question card and briefly highlights it.
 */
export function scrollToResumeAnchor(pos, { onDone, maxWaitMs = 5500 } = {}) {
  if (!pos || typeof window === 'undefined') {
    onDone?.(false);
    return () => {};
  }
  let cancelled = false;
  const startedAt = Date.now();
  let timer = null;

  const attempt = () => {
    if (cancelled) return;
    const elapsed = Date.now() - startedAt;

    const targetEl = findTargetElement(pos);
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      const top = Math.max(0, Math.round(rect.top + window.scrollY - 88));
      window.scrollTo({ top, behavior: 'smooth' });
      pulseHighlight(targetEl);
      onDone?.(true);
      return;
    }

    const docHeight = document.documentElement.scrollHeight || 0;
    const wantY = Number(pos.scrollY || 0);
    if (wantY > 0 && docHeight >= wantY + window.innerHeight * 0.35 && elapsed >= 650) {
      window.scrollTo({ top: wantY, behavior: 'smooth' });
      onDone?.(true);
      return;
    }

    if (elapsed >= maxWaitMs) {
      if (wantY > 0) {
        window.scrollTo({ top: wantY, behavior: 'smooth' });
      }
      onDone?.(wantY > 0);
      return;
    }

    timer = setTimeout(attempt, 180);
  };

  timer = setTimeout(attempt, 260);
  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
}
