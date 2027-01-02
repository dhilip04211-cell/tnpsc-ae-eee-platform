import fs from 'node:fs';
import path from 'node:path';

let cachedData = null;
let cachedMtimeMs = 0;
let cachedById = new Map();

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function loadExtraPyqs(rootDir) {
  const filePath = path.join(rootDir, 'public', 'data', 'tnpsc-extra-pyqs.json');
  if (!fs.existsSync(filePath)) return [];
  try {
    const stat = fs.statSync(filePath);
    if (cachedData && stat.mtimeMs === cachedMtimeMs) return cachedData;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const list = Array.isArray(raw?.questions) ? raw.questions : [];
    cachedData = list;
    cachedMtimeMs = stat.mtimeMs;
    cachedById = new Map(list.map((q) => [String(q.id), q]));
    return cachedData;
  } catch {
    return cachedData || [];
  }
}

export function pickExtraPyqRefsForPaper({ rootDir, paperSlug, matchScope = 'all' }) {
  const list = loadExtraPyqs(rootDir);
  if (!list.length || !paperSlug) return [];
  return list
    .filter((q) => {
      if (q.paperSlug !== paperSlug) return false;
      if (matchScope === 'matched' && q.inSyllabus === false) return false;
      if (matchScope === 'unmatched' && q.inSyllabus !== false) return false;
      return Boolean(q.options && Object.keys(q.options).length >= 2);
    })
    .sort((a, b) => Number(a.questionNumber || 0) - Number(b.questionNumber || 0))
    .map((q) => ({ kind: 'extra_pyq', id: String(q.id) }));
}

export function pickExtraPyqRefsForUnits({
  rootDir,
  unitNumbers = [],
  targetCount = 25,
  matchScope = 'matched'
}) {
  const list = loadExtraPyqs(rootDir);
  if (!list.length) return [];
  const allowedUnits = unitNumbers.length > 0 ? new Set(unitNumbers.map(Number)) : null;

  const pool = list.filter((q) => {
    if (matchScope === 'matched' && q.inSyllabus === false) return false;
    if (matchScope === 'unmatched' && q.inSyllabus !== false) return false;
    if (matchScope !== 'unmatched' && allowedUnits && !allowedUnits.has(Number(q.unitNumber))) {
      return false;
    }
    return Boolean((q.verifiedAnswer || q.pdfTick) && q.options && Object.keys(q.options).length >= 2);
  });

  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, targetCount).map((q) => ({
    kind: 'extra_pyq',
    id: String(q.id)
  }));
}

export function hydrateExtraPyqQuestion(rootDir, ref, includeSolutions = false) {
  loadExtraPyqs(rootDir);
  const q = cachedById.get(String(ref?.id));
  if (!q) return null;

  const unitNum = q.inSyllabus === false ? null : Number(q.unitNumber || 0) || null;
  const roman = unitNum ? ROMAN[unitNum] || '' : '';

  const base = {
    key: `extra_pyq-${q.id}`,
    kind: 'extra_pyq',
    id: String(q.id),
    sourceLabel: `${q.paperLabel || 'Drive PYQ'}${q.inSyllabus === false ? ' (Unmatched)' : ''}`,
    questionText: String(q.questionText || ''),
    hasDiagram: Boolean(q.hasDiagram),
    diagramDescription: '',
    diagramImagePath: '',
    options: q.options || {},
    paperSlug: q.paperSlug || '',
    driveFileId: q.driveFileId || '',
    sourcePdf: q.sourcePdf || '',
    pdfPage: q.pdfPage ?? null,
    questionNumber: q.questionNumber ?? null,
    y0: q.y0 ?? null,
    y1: q.y1 ?? null,
    sources: [
      {
        exam_year: q.examYear || q.paperLabel,
        paper_code: q.paperCode || '',
        question_number: q.questionNumber,
        pdf_page: q.pdfPage,
        paperSlug: q.paperSlug,
        driveFileId: q.driveFileId,
        source_pdf: q.sourcePdf || '',
        y0: q.y0 ?? null,
        y1: q.y1 ?? null
      }
    ],
    mappings: unitNum
      ? [
          {
            unit_id: unitNum,
            unit_number: unitNum,
            roman_numeral: roman,
            topic_id: 0,
            topic_title: q.paperLabel || `Unit ${roman}`
          }
        ]
      : []
  };

  if (includeSolutions) {
    base.correctOption = String(q.verifiedAnswer || q.pdfTick || '').toUpperCase() || null;
    base.verificationStatus = q.verificationStatus || 'verified';
    base.explanation = String(q.explanation || '');
  }
  return base;
}
