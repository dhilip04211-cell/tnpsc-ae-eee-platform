import fs from 'node:fs';
import path from 'node:path';

let cachedIndex = null;
const topicCache = new Map();
const allowedTopicFiles = new Map(); // topicSlug -> { unitNumber, romanNumeral, title, fileName }

function loadIndex(rootDir) {
  if (cachedIndex) return cachedIndex;
  const idxPath = path.join(rootDir, 'public', 'data', 'yct', 'index.json');
  if (!fs.existsSync(idxPath)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
    cachedIndex = data;
    allowedTopicFiles.clear();
    for (const u of data?.units || []) {
      for (const t of u?.topics || []) {
        const slug = String(t?.slug || '').trim();
        const fileName = path.basename(String(t?.file || `${slug}.json`));
        if (!slug || !fileName.endsWith('.json')) continue;
        allowedTopicFiles.set(slug, {
          unitNumber: Number(u.unitNumber),
          romanNumeral: String(u.romanNumeral || ''),
          unitTitle: String(u.title || ''),
          topicTitle: String(t.title || slug),
          fileName
        });
      }
    }
    return cachedIndex;
  } catch {
    return null;
  }
}

function loadTopicFile(rootDir, topicSlug) {
  if (topicCache.has(topicSlug)) return topicCache.get(topicSlug);
  loadIndex(rootDir);
  const meta = allowedTopicFiles.get(topicSlug);
  if (!meta) return null;
  const yctDir = path.resolve(rootDir, 'public', 'data', 'yct');
  const fullPath = path.resolve(yctDir, meta.fileName);
  if (!fullPath.startsWith(yctDir + path.sep) || !fs.existsSync(fullPath)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    const entry = { meta, questions: Array.isArray(data?.questions) ? data.questions : [] };
    topicCache.set(topicSlug, entry);
    // Keep cache bounded
    if (topicCache.size > 40) {
      const oldest = topicCache.keys().next().value;
      topicCache.delete(oldest);
    }
    return entry;
  } catch {
    return null;
  }
}

export function pickYctRefsForUnits({ rootDir, unitNumbers = [], targetCount = 20 }) {
  const idx = loadIndex(rootDir);
  if (!idx?.units) return [];
  const allowedUnits = unitNumbers.length > 0 ? new Set(unitNumbers.map(Number)) : null;

  const candidateTopics = [];
  for (const u of idx.units) {
    if (allowedUnits && !allowedUnits.has(Number(u.unitNumber))) continue;
    for (const t of u.topics || []) {
      if (t?.slug && Number(t.total || 0) > 0) {
        candidateTopics.push({
          slug: t.slug,
          unitNumber: Number(u.unitNumber),
          romanNumeral: u.romanNumeral,
          total: Number(t.total)
        });
      }
    }
  }
  if (candidateTopics.length === 0) return [];

  const refs = [];
  const seen = new Set();
  // Shuffle candidate topics and sample valid questions
  const shuffled = [...candidateTopics].sort(() => Math.random() - 0.5);
  const perTopicMax = Math.max(2, Math.ceil(targetCount / Math.max(1, Math.min(shuffled.length, 8))));

  for (const t of shuffled) {
    if (refs.length >= targetCount) break;
    const loaded = loadTopicFile(rootDir, t.slug);
    if (!loaded) continue;
    const valid = loaded.questions.filter(
      (q) => q && q.id && q.question && q.correctKey && q.options && Object.keys(q.options).length >= 2
    );
    const picked = [...valid].sort(() => Math.random() - 0.5).slice(0, perTopicMax);
    for (const q of picked) {
      if (refs.length >= targetCount) break;
      const key = `${t.slug}:${q.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      refs.push({
        kind: 'yct',
        id: String(q.id),
        topicSlug: t.slug,
        unitNumber: t.unitNumber
      });
    }
  }

  return refs;
}

export function hydrateYctQuestion(rootDir, ref, includeSolutions = false) {
  if (!ref?.topicSlug || !ref?.id) return null;
  const loaded = loadTopicFile(rootDir, ref.topicSlug);
  if (!loaded) return null;
  const q = loaded.questions.find((item) => String(item.id) === String(ref.id));
  if (!q) return null;

  const base = {
    key: `yct-${q.id}`,
    kind: 'yct',
    id: String(q.id),
    sourceLabel: `YCT ${q.volume || 'Vol-I & II'}${q.bookPart ? ` · ${q.bookPart}` : ''}`,
    questionText: String(q.question || ''),
    hasDiagram: Boolean(q.diagramImage),
    diagramDescription: q.diagramCaption || '',
    diagramImagePath: q.diagramImage || '',
    options: q.options || {},
    sources: q.page ? [{ exam_year: q.volume || 'YCT', question_number: q.yctNumber || '', pdf_page: q.page }] : [],
    yctPage: q.page || null,
    bookPart: q.bookPart || q.volume || 'YCT',
    mappings: [{
      unit_id: loaded.meta.unitNumber,
      unit_number: loaded.meta.unitNumber,
      roman_numeral: loaded.meta.romanNumeral,
      topic_id: 0,
      topic_title: loaded.meta.topicTitle
    }]
  };

  if (includeSolutions) {
    base.correctOption = String(q.correctKey || '').toUpperCase();
    base.verificationStatus = 'yct_verified';
    base.explanation = String(q.explanation || '');
  }
  return base;
}
