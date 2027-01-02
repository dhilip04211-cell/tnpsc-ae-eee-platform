import { getDb } from './db.js';
import {
  TEACHER_MODEL,
  generateExpectedQuestions,
  generateStructuredDoubtAnswer,
  generateStructuredExplanation,
  hasValidGeminiKey,
  makeCacheKey,
  makeExpectedCacheKey,
  makeQuestionHash,
  normalizeTeacherLanguage
} from '../api/_teacherCore.js';

let tablesEnsured = false;

function ensureTeacherTables() {
  const db = getDb();
  if (tablesEnsured) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS teacher_explanations (
      cache_key TEXT PRIMARY KEY,
      question_id TEXT NOT NULL DEFAULT '',
      question_hash TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      question_text TEXT NOT NULL,
      options_json TEXT NOT NULL DEFAULT '{}',
      correct_key TEXT NOT NULL DEFAULT '',
      unit_title TEXT NOT NULL DEFAULT '',
      topic_title TEXT NOT NULL DEFAULT '',
      explanation_json TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS teacher_doubts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      explanation_key TEXT NOT NULL REFERENCES teacher_explanations(cache_key) ON DELETE CASCADE,
      question_id TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'en',
      doubt_question TEXT NOT NULL,
      answer_json TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS teacher_expected_questions (
      cache_key TEXT PRIMARY KEY,
      question_id TEXT NOT NULL DEFAULT '',
      question_hash TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      has_world_data INTEGER NOT NULL DEFAULT 0,
      world_note TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_teacher_exp_qid ON teacher_explanations(question_id, language);
    CREATE INDEX IF NOT EXISTS idx_teacher_doubts_key ON teacher_doubts(explanation_key, id);
    CREATE INDEX IF NOT EXISTS idx_teacher_expected_qid ON teacher_expected_questions(question_id, language);
  `);
  tablesEnsured = true;
  return db;
}

function readDoubtsForKey(db, explanationKey) {
  const rows = db
    .prepare(
      `SELECT id, explanation_key, question_id, language, doubt_question, answer_json, model, created_at
       FROM teacher_doubts
       WHERE explanation_key = ?
       ORDER BY id ASC`
    )
    .all(explanationKey);
  return rows.map((r) => {
    let answer = {};
    try {
      answer = JSON.parse(r.answer_json);
    } catch {
      answer = { directAnswer: String(r.answer_json || '') };
    }
    return {
      id: Number(r.id),
      explanationKey: r.explanation_key,
      questionId: r.question_id,
      language: r.language,
      doubt: r.doubt_question,
      answer,
      model: r.model,
      createdAt: r.created_at
    };
  });
}

export function isTeacherConfigured() {
  return hasValidGeminiKey();
}

export function getTeacherModelName() {
  return TEACHER_MODEL;
}

/**
 * Checks local SQLite database only (zero Gemini call).
 */
export function getSavedTeacherExplanation({ questionId = '', question = '', language = 'en' }) {
  const db = ensureTeacherTables();
  const safeLang = normalizeTeacherLanguage(language);
  const cacheKey = makeCacheKey({ questionId, question, language: safeLang });

  let row = db
    .prepare(
      `SELECT cache_key, question_id, language, correct_key, explanation_json, model, created_at, updated_at
       FROM teacher_explanations
       WHERE cache_key = ?`
    )
    .get(cacheKey);

  if (!row && questionId) {
    row = db
      .prepare(
        `SELECT cache_key, question_id, language, correct_key, explanation_json, model, created_at, updated_at
         FROM teacher_explanations
         WHERE question_id = ? AND language = ?
         ORDER BY updated_at DESC
         LIMIT 1`
      )
      .get(String(questionId).trim(), safeLang);
  }

  if (!row) return { found: false, explanationKey: cacheKey, explanation: null, doubts: [] };

  let explanation = null;
  try {
    explanation = JSON.parse(row.explanation_json);
  } catch {
    return { found: false, explanationKey: cacheKey, explanation: null, doubts: [] };
  }

  const doubts = readDoubtsForKey(db, row.cache_key);
  return {
    found: true,
    cached: true,
    explanationKey: row.cache_key,
    language: row.language,
    explanation,
    doubts,
    model: row.model,
    savedAt: row.updated_at || row.created_at
  };
}

export async function explainQuestionDeeply({
  questionId = '',
  question,
  options,
  correctKey = '',
  shortExplanation = '',
  unitTitle = '',
  topicTitle = '',
  subtopic = '',
  chapter = '',
  bookPart = '',
  language = 'en',
  forceRefresh = false
}) {
  const cleanQ = String(question || '').trim();
  const rawKey = String(correctKey || '').toUpperCase().trim();
  const safeKey = ['A', 'B', 'C', 'D'].includes(rawKey) ? rawKey : '';
  const safeLang = normalizeTeacherLanguage(language);
  const safeOpts = options && typeof options === 'object' ? options : {};

  if (!cleanQ) {
    const err = new Error('Valid question text is required.');
    err.statusCode = 400;
    throw err;
  }

  const db = ensureTeacherTables();
  const cacheKey = makeCacheKey({ questionId, question: cleanQ, language: safeLang });

  if (!forceRefresh) {
    const saved = getSavedTeacherExplanation({ questionId, question: cleanQ, language: safeLang });
    if (saved.found && saved.explanation) {
      return {
        explanationKey: saved.explanationKey,
        explanation: saved.explanation,
        doubts: saved.doubts,
        cached: true,
        savedInDb: true,
        storageMode: 'sqlite',
        language: safeLang,
        model: saved.model,
        savedAt: saved.savedAt
      };
    }
  }

  const { explanation: clean, model } = await generateStructuredExplanation({
    question: cleanQ,
    options: safeOpts,
    correctKey: safeKey,
    shortExplanation,
    unitTitle,
    topicTitle,
    subtopic,
    chapter,
    bookPart,
    language: safeLang
  });

  const qHash = makeQuestionHash(cleanQ);
  db.prepare(
    `INSERT INTO teacher_explanations (
      cache_key, question_id, question_hash, language, question_text, options_json,
      correct_key, unit_title, topic_title, explanation_json, model, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(cache_key) DO UPDATE SET
      explanation_json = excluded.explanation_json,
      correct_key = excluded.correct_key,
      model = excluded.model,
      updated_at = datetime('now')`
  ).run(
    cacheKey,
    String(questionId || '').trim().slice(0, 120),
    qHash,
    safeLang,
    cleanQ.slice(0, 4000),
    JSON.stringify(safeOpts),
    safeKey,
    String(unitTitle || '').slice(0, 200),
    String(topicTitle || '').slice(0, 200),
    JSON.stringify(clean),
    model
  );

  const doubts = readDoubtsForKey(db, cacheKey);

  return {
    explanationKey: cacheKey,
    explanation: clean,
    doubts,
    cached: false,
    savedInDb: true,
    storageMode: 'sqlite',
    language: safeLang,
    model,
    savedAt: new Date().toISOString()
  };
}

export async function askTeacherDoubt({
  explanationKey = '',
  questionId = '',
  question = '',
  options = {},
  correctKey = '',
  language = 'en',
  doubt = '',
  previousOriginReason = '',
  previousFormula = '',
  priorDoubts: passedPrior = []
}) {
  const cleanDoubt = String(doubt || '').trim().slice(0, 800);
  if (!cleanDoubt) {
    const err = new Error('Please type your doubt before asking the teacher.');
    err.statusCode = 400;
    throw err;
  }

  const db = ensureTeacherTables();
  const safeLang = normalizeTeacherLanguage(language);
  const lookupKey = String(explanationKey || '').trim() || makeCacheKey({ questionId, question, language: safeLang });

  const parentRow = db
    .prepare(
      `SELECT cache_key, question_id, language, question_text, options_json, correct_key, explanation_json
       FROM teacher_explanations
       WHERE cache_key = ?`
    )
    .get(lookupKey);

  if (!parentRow) {
    // Allow answering doubt even if parent was only cached in browser IndexedDB
    if (!question) {
      const err = new Error('Generate the Teacher Explanation first, then ask any follow-up doubts.');
      err.statusCode = 404;
      throw err;
    }
    const { answer, model } = await generateStructuredDoubtAnswer({
      questionText: String(question),
      options: options && typeof options === 'object' ? options : {},
      correctKey: String(correctKey || '').toUpperCase().trim(),
      previousOriginReason,
      previousFormula,
      priorDoubts: Array.isArray(passedPrior) ? passedPrior : [],
      doubt: cleanDoubt,
      language: safeLang
    });
    const created = {
      id: Date.now(),
      explanationKey: lookupKey,
      questionId: String(questionId || '').trim(),
      language: safeLang,
      doubt: cleanDoubt,
      answer,
      model,
      createdAt: new Date().toISOString()
    };
    return {
      explanationKey: lookupKey,
      doubt: created,
      doubts: [...(Array.isArray(passedPrior) ? passedPrior : []), created],
      savedInDb: true,
      storageMode: 'browser-db',
      model
    };
  }

  const priorDoubts = readDoubtsForKey(db, parentRow.cache_key);
  let parsedBase = {};
  try {
    parsedBase = JSON.parse(parentRow.explanation_json);
  } catch {
    parsedBase = {};
  }
  let baseOpts = options;
  try {
    baseOpts = JSON.parse(parentRow.options_json);
  } catch {
    baseOpts = options || {};
  }

  const { answer: cleanAnswer, model } = await generateStructuredDoubtAnswer({
    questionText: parentRow.question_text,
    options: baseOpts,
    correctKey: parentRow.correct_key,
    previousOriginReason: parsedBase?.originReason || '',
    previousFormula: parsedBase?.relatedFormula || '',
    priorDoubts,
    doubt: cleanDoubt,
    language: safeLang
  });

  const info = db
    .prepare(
      `INSERT INTO teacher_doubts (explanation_key, question_id, language, doubt_question, answer_json, model, created_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
    )
    .run(
      parentRow.cache_key,
      parentRow.question_id || String(questionId || '').trim(),
      safeLang,
      cleanDoubt,
      JSON.stringify(cleanAnswer),
      model
    );

  db.prepare(`UPDATE teacher_explanations SET updated_at = datetime('now') WHERE cache_key = ?`).run(
    parentRow.cache_key
  );

  const doubts = readDoubtsForKey(db, parentRow.cache_key);
  const created = doubts.find((d) => d.id === Number(info.lastInsertRowid)) || doubts[doubts.length - 1];

  return {
    explanationKey: parentRow.cache_key,
    doubt: created,
    doubts,
    savedInDb: true,
    storageMode: 'sqlite',
    model
  };
}

export function getSavedExpectedQuestions({ questionId = '', question = '', language = 'en' }) {
  const db = ensureTeacherTables();
  const safeLang = normalizeTeacherLanguage(language);
  const cacheKey = makeExpectedCacheKey({ questionId, question, language: safeLang });

  let row = db
    .prepare(
      `SELECT cache_key, language, has_world_data, world_note, payload_json, model, created_at, updated_at
       FROM teacher_expected_questions
       WHERE cache_key = ?`
    )
    .get(cacheKey);

  if (!row && questionId) {
    row = db
      .prepare(
        `SELECT cache_key, language, has_world_data, world_note, payload_json, model, created_at, updated_at
         FROM teacher_expected_questions
         WHERE question_id = ? AND language = ?
         ORDER BY updated_at DESC
         LIMIT 1`
      )
      .get(String(questionId).trim(), safeLang);
  }

  if (!row) {
    return { found: false, expectedKey: cacheKey, questions: [], hasWorldLevelData: false, worldToRegionalNote: '' };
  }

  let questions = [];
  try {
    const parsed = JSON.parse(row.payload_json);
    questions = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
  } catch {
    return { found: false, expectedKey: cacheKey, questions: [], hasWorldLevelData: false, worldToRegionalNote: '' };
  }

  return {
    found: true,
    cached: true,
    expectedKey: row.cache_key,
    language: row.language,
    hasWorldLevelData: Boolean(row.has_world_data),
    worldToRegionalNote: row.world_note || '',
    questions,
    model: row.model,
    savedAt: row.updated_at || row.created_at
  };
}

export async function getOrGenerateExpectedQuestions({
  questionId = '',
  question,
  options = {},
  correctKey = '',
  shortExplanation = '',
  unitTitle = '',
  topicTitle = '',
  language = 'en',
  forceRefresh = false
}) {
  const cleanQ = String(question || '').trim();
  if (!cleanQ) {
    const err = new Error('Valid question text is required.');
    err.statusCode = 400;
    throw err;
  }

  const safeLang = normalizeTeacherLanguage(language);
  const rawKey = String(correctKey || '').toUpperCase().trim();
  const safeKey = ['A', 'B', 'C', 'D'].includes(rawKey) ? rawKey : '';
  const db = ensureTeacherTables();
  const cacheKey = makeExpectedCacheKey({ questionId, question: cleanQ, language: safeLang });

  if (!forceRefresh) {
    const saved = getSavedExpectedQuestions({ questionId, question: cleanQ, language: safeLang });
    if (saved.found && saved.questions.length > 0) {
      return {
        expectedKey: saved.expectedKey,
        language: safeLang,
        cached: true,
        savedInDb: true,
        storageMode: 'sqlite',
        model: saved.model,
        hasWorldLevelData: saved.hasWorldLevelData,
        worldToRegionalNote: saved.worldToRegionalNote,
        questions: saved.questions,
        savedAt: saved.savedAt
      };
    }
  }

  const { data, model } = await generateExpectedQuestions({
    question: cleanQ,
    options: options && typeof options === 'object' ? options : {},
    correctKey: safeKey,
    shortExplanation,
    unitTitle,
    topicTitle,
    language: safeLang
  });

  const qHash = makeQuestionHash(cleanQ);
  db.prepare(
    `INSERT INTO teacher_expected_questions (
      cache_key, question_id, question_hash, language, has_world_data, world_note,
      payload_json, model, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(cache_key) DO UPDATE SET
      has_world_data = excluded.has_world_data,
      world_note = excluded.world_note,
      payload_json = excluded.payload_json,
      model = excluded.model,
      updated_at = datetime('now')`
  ).run(
    cacheKey,
    String(questionId || '').trim().slice(0, 120),
    qHash,
    safeLang,
    data.hasWorldLevelData ? 1 : 0,
    String(data.worldToRegionalNote || '').slice(0, 500),
    JSON.stringify(data.questions || []),
    model
  );

  return {
    expectedKey: cacheKey,
    language: safeLang,
    cached: false,
    savedInDb: true,
    storageMode: 'sqlite',
    model,
    hasWorldLevelData: Boolean(data.hasWorldLevelData),
    worldToRegionalNote: data.worldToRegionalNote || '',
    questions: data.questions || [],
    savedAt: new Date().toISOString()
  };
}
