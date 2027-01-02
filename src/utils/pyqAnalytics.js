/**
 * Shared analytics engine for TNPSC / TNEB AE Code 400 (all 10 papers):
 * - Near-duplicate & repeated-concept cluster detection
 * - Unit x Year repeat-frequency heatmap
 * - Adaptive Top 3 Score-Booster Topics recommender
 * - Predicted Code 400 score (out of 300) & category cut-off comparison
 */

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'of', 'to', 'and', 'a', 'an', 'for', 'on', 'with', 'by', 'as', 'at', 'be',
  'from', 'that', 'this', 'which', 'are', 'was', 'were', 'it', 'its', 'or', 'if', 'then', 'than',
  'what', 'when', 'where', 'following', 'given', 'figure', 'below', 'shown', 'find', 'calculate',
  'determine', 'value', 'values', 'used', 'using', 'called', 'known', 'into', 'will', 'can', 'has',
  'have', 'had', 'not', 'only', 'both', 'all', 'one', 'two', 'three', 'four', 'between', 'about'
]);

export function normalizeStem(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractKeyTokens(text) {
  const words = normalizeStem(text).split(' ').filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

/**
 * Computes exact-stem + token-similarity repeat clusters across Core & Drive PYQs.
 * Returns Map<questionKey, { count, peers: [{ key, label, year, unitNumber, slug }] }>
 */
export function buildRepeatClusters(driveQuestions = [], coreQuestions = []) {
  const records = [];
  for (const q of coreQuestions || []) {
    if (!q?.id) continue;
    const text = q.questionText || q.question_text || '';
    const tokens = extractKeyTokens(text);
    const stemKey = normalizeStem(text).slice(0, 72);
    const firstSrc = q.sources?.[0];
    records.push({
      key: `core:${q.id}`,
      label: firstSrc ? `${firstSrc.exam_year} Q.${firstSrc.question_number}` : `Core #${q.id}`,
      year: firstSrc?.exam_year || 2024,
      unitNumber: Number(q.unitNumber || q.mappings?.[0]?.unit_number || 0),
      stemKey,
      tokens
    });
  }
  for (const q of driveQuestions || []) {
    if (!q?.id || q.inSyllabus === false) continue;
    const text = q.questionText || '';
    const tokens = extractKeyTokens(text);
    const stemKey = normalizeStem(text).slice(0, 72);
    records.push({
      key: `drive:${q.id}`,
      label: `${q.paperLabel || q.examYear || 'Drive'} Q.${q.questionNumber || ''}`,
      year: Number(q.examYear || 2024),
      unitNumber: Number(q.unitNumber || 0),
      stemKey,
      tokens
    });
  }

  // Group fast via stemKey AND inverted token buckets (only compare inside same unit)
  const byStem = new Map();
  const byUnit = new Map();
  for (const r of records) {
    if (r.stemKey.length >= 18) {
      if (!byStem.has(r.stemKey)) byStem.set(r.stemKey, []);
      byStem.get(r.stemKey).push(r);
    }
    const u = r.unitNumber || 0;
    if (!byUnit.has(u)) byUnit.set(u, []);
    byUnit.get(u).push(r);
  }

  const peersMap = new Map();
  const linkPair = (a, b) => {
    if (a.key === b.key) return;
    if (!peersMap.has(a.key)) peersMap.set(a.key, new Map());
    if (!peersMap.has(b.key)) peersMap.set(b.key, new Map());
    peersMap.get(a.key).set(b.key, { key: b.key, label: b.label, year: b.year, unitNumber: b.unitNumber });
    peersMap.get(b.key).set(a.key, { key: a.key, label: a.label, year: a.year, unitNumber: a.unitNumber });
  };

  // Exact stem matches across ALL papers
  for (const list of byStem.values()) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        linkPair(list[i], list[j]);
      }
    }
  }

  // High-similarity concept twins within the same unit (Jaccard >= 0.72, >=5 tokens)
  for (const list of byUnit.values()) {
    if (list.length > 260) continue; // keep client-side clustering instant (<25ms)
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.tokens.size < 5) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.tokens.size < 5) continue;
        // Quick length-bound pruning
        const maxS = Math.max(a.tokens.size, b.tokens.size);
        const minS = Math.min(a.tokens.size, b.tokens.size);
        if (minS / maxS < 0.65) continue;
        let inter = 0;
        for (const t of a.tokens) {
          if (b.tokens.has(t)) inter++;
        }
        const union = a.tokens.size + b.tokens.size - inter;
        if (union > 0 && inter / union >= 0.72) {
          linkPair(a, b);
        }
      }
    }
  }

  const out = new Map();
  for (const [k, m] of peersMap.entries()) {
    out.set(k, {
      count: m.size + 1,
      peers: Array.from(m.values()).slice(0, 4)
    });
  }
  return out;
}

/**
 * Builds Unit x Year frequency heatmap + Top Repeated Topics + Adaptive Top 3 Score Boosters.
 */
export function buildPyqTrendHeatmap({ units = [], driveMatched = [], driveAttempts = {}, repeatClusters = null }) {
  const years = [2022, 2024, 2025, 2026];
  const unitRows = new Map();
  const topicStats = new Map();

  for (let u = 1; u <= 10; u++) {
    const meta = (units || []).find((x) => Number(x.unitNumber) === u) || {};
    const countsByYear = {};
    years.forEach((y) => { countsByYear[y] = 0; });
    unitRows.set(u, {
      unitNumber: u,
      romanNumeral: meta.romanNumeral || String(u),
      title: meta.title || `Unit ${u}`,
      weightage: Number(meta.questionWeightage || 20),
      accuracyPct: meta.accuracyPct ?? null,
      countsByYear,
      totalDrive: 0,
      attemptedDrive: 0,
      correctDrive: 0
    });
  }

  let maxCellCount = 1;
  for (const q of driveMatched || []) {
    if (!q || q.inSyllabus === false) continue;
    const u = Number(q.unitNumber || 0);
    const row = unitRows.get(u);
    const yr = Number(q.examYear || 0);
    if (row) {
      row.totalDrive++;
      if (yr in row.countsByYear) {
        row.countsByYear[yr]++;
        if (row.countsByYear[yr] > maxCellCount) maxCellCount = row.countsByYear[yr];
      }
      const att = driveAttempts?.[q.id];
      if (att) {
        row.attemptedDrive++;
        if (att.isCorrect) row.correctDrive++;
      }
    }
    const slug = q.topicSlug || '';
    if (slug) {
      if (!topicStats.has(slug)) {
        topicStats.set(slug, {
          slug,
          title: q.topicTitle || slug,
          unitNumber: u,
          count: 0,
          attempted: 0,
          correct: 0,
          repeatedHits: 0
        });
      }
      const ts = topicStats.get(slug);
      ts.count++;
      const att = driveAttempts?.[q.id];
      if (att) {
        ts.attempted++;
        if (att.isCorrect) ts.correct++;
      }
      if (repeatClusters?.has(`drive:${q.id}`)) {
        ts.repeatedHits++;
      }
    }
  }

  const allTopics = Array.from(topicStats.values()).map((t) => {
    const acc = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : null;
    const gap = acc === null ? 55 : Math.max(0, 100 - acc);
    const boosterScore = Math.round(t.count * (0.6 + gap / 100) + t.repeatedHits * 3);
    return { ...t, accuracyPct: acc, boosterScore };
  });

  const topRepeatedTopics = [...allTopics]
    .sort((a, b) => b.count - a.count || b.repeatedHits - a.repeatedHits)
    .slice(0, 8);

  const adaptiveBoosters = [...allTopics]
    .sort((a, b) => b.boosterScore - a.boosterScore)
    .slice(0, 3);

  return {
    years,
    rows: Array.from(unitRows.values()),
    maxCellCount,
    topRepeatedTopics,
    adaptiveBoosters
  };
}

/**
 * Historical indicative TNPSC / TNEB AE EEE (Code 400) technical cut-off bands out of 300 marks
 * (200 Qs x 1.5 marks per Q). Displayed strictly as guidance estimates.
 */
export const CODE_400_CUTOFF_BANDS = [
  { key: 'OC', label: 'OC / General', range: '215 – 235', min: 215 },
  { key: 'BC', label: 'BC', range: '205 – 225', min: 205 },
  { key: 'BCM', label: 'BCM', range: '192 – 212', min: 192 },
  { key: 'MBC', label: 'MBC / DNC', range: '198 – 218', min: 198 },
  { key: 'SC', label: 'SC / SCA', range: '175 – 195', min: 175 },
  { key: 'ST', label: 'ST', range: '160 – 180', min: 160 }
];

export function computePredictedScore300(attempt) {
  const totalQ = Number(attempt?.totalQuestions || 0);
  if (totalQ <= 0) {
    return { predicted300: 0, rawScore300: 0, isFullMock: false, pct: 0, verdict: 'Take a test to estimate' };
  }
  const net = Number(attempt?.score || 0);
  const ratio = Math.max(0, Math.min(1, net / totalQ));
  const rawScore300 = Math.round(net * 1.5 * 10) / 10;
  const predicted300 = Math.round(ratio * 300);
  const isFullMock = totalQ >= 180;
  const pct = Math.round(ratio * 100);
  let verdict = 'Building Base (<175)';
  if (predicted300 >= 225) verdict = 'Strong Top-Rank Pace (225+)';
  else if (predicted300 >= 205) verdict = 'Competitive Selection Zone (205–224)';
  else if (predicted300 >= 175) verdict = 'Borderline — Push Weak Units (175–204)';
  return { predicted300, rawScore300, isFullMock, pct, verdict };
}
