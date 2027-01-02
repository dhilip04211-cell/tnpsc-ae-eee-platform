import { getApiBase, isApiAvailable } from './runtimeEnv';

let cachedBank = null;
let inflightPromise = null;

async function fetchJsonSafe(targetUrl, cacheMode = 'no-cache') {
  const r = await fetch(targetUrl, { cache: cacheMode });
  if (!r.ok) return null;
  const ct = (r.headers.get('content-type') || '').toLowerCase();
  const txt = await r.text();
  if (!ct.includes('application/json') && !txt.trim().startsWith('{')) {
    return null;
  }
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

/**
 * Loads the 7 Drive PYQs question bank once and caches it in memory.
 * Automatically picks up any newly added PYQs from /api/pyq/extra or /data/tnpsc-extra-pyqs.json.
 */
export async function loadExtraDrivePyqs({ forceRefresh = false } = {}) {
  if (!forceRefresh && cachedBank?.questions?.length) {
    return cachedBank;
  }
  if (!forceRefresh && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    let json = null;
    if (isApiAvailable()) {
      json = await fetchJsonSafe(`${getApiBase()}/pyq/extra`, 'no-store').catch(() => null);
    }
    if (!json || !Array.isArray(json.questions) || json.questions.length === 0) {
      json = await fetchJsonSafe('/data/tnpsc-extra-pyqs.json', 'no-cache').catch(() => null);
    }
    if (!json || !Array.isArray(json.questions) || json.questions.length === 0) {
      json = await fetchJsonSafe(`/data/tnpsc-extra-pyqs.json?v=${Date.now()}`, 'reload').catch(() => null);
    }
    if (json && Array.isArray(json.questions) && json.questions.length > 0) {
      cachedBank = {
        generatedAt: json.generatedAt || null,
        papers: json.papers && !Array.isArray(json.papers) ? json.papers : {},
        unmatchedPapers:
          json.unmatchedPapers && !Array.isArray(json.unmatchedPapers) ? json.unmatchedPapers : {},
        questions: json.questions
      };
      return cachedBank;
    }
    return { generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] };
  })().finally(() => {
    inflightPromise = null;
  });

  return inflightPromise;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'under',
  'basic', 'basics', 'general', 'introduction', 'study', 'analysis', 'system',
  'systems', 'theory', 'principles', 'principle', 'concept', 'concepts', 'type',
  'types', 'method', 'methods', 'power', 'electrical', 'circuit', 'circuits'
]);

/**
 * Returns matched 7 Drive PYQs for a given unit & topic, ranked so the most
 * topic-relevant Drive PYQs appear first, while keeping all unit matches accessible.
 */
export function selectDrivePyqsForTopic(
  allQuestions = [],
  unitNumber,
  topicTitle = '',
  limit = null,
  topicSlug = ''
) {
  if (!Array.isArray(allQuestions) || !unitNumber) return [];
  const uNum = Number(unitNumber);
  const unitMatches = allQuestions.filter(
    (q) => q && q.inSyllabus !== false && Number(q.unitNumber) === uNum
  );
  if (!unitMatches.length) return [];

  const normSlug = String(topicSlug || '').trim().toLowerCase();
  const normTitle = String(topicTitle || '').trim().toLowerCase();

  const tokens = normTitle
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const applyLimit = (arr) =>
    Number.isFinite(limit) && limit > 0 ? arr.slice(0, limit) : arr;

  const scored = unitMatches.map((q) => {
    let score = 0;
    if (normSlug && q.topicSlug && String(q.topicSlug).toLowerCase() === normSlug) {
      score += 100;
    } else if (normTitle && q.topicTitle && String(q.topicTitle).toLowerCase() === normTitle) {
      score += 90;
    }
    const hay = `${q.questionText || ''} ${q.topicTitle || ''} ${q.paperLabel || ''} ${q.explanation || ''}`.toLowerCase();
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 1;
    }
    if (q.verificationStatus === 'verified') score += 0.25;
    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return applyLimit(scored.map((s) => s.q));
}
