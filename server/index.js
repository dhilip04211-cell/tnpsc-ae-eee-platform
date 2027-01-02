import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getDb, initSchema, ROOT_DIR, safeJsonParse, getTodayDateStr } from './db.js';
import { synthesizeSpeechWav, isTtsConfigured } from './tts.js';
import {
  explainQuestionDeeply,
  getSavedTeacherExplanation,
  askTeacherDoubt,
  getSavedExpectedQuestions,
  getOrGenerateExpectedQuestions,
  isTeacherConfigured
} from './teacher.js';
import { normalizeTeacherLanguage } from '../api/_teacherCore.js';
import { getYctPdfStatus, renderYctPage, renderYctCrop } from './yctPdf.js';
import { listPyqPapersStatus, renderPyqPage, renderPyqCrop } from './pyqPdf.js';
import { verifyFirebaseIdToken, getAccountBackup, saveAccountBackup } from './accountBackup.js';
import { pickYctRefsForUnits, hydrateYctQuestion } from './yctPool.js';
import {
  pickExtraPyqRefsForPaper,
  pickExtraPyqRefsForUnits,
  hydrateExtraPyqQuestion
} from './extraPyqPool.js';

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mjs': 'application/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wav': 'audio/wav',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.icc': 'application/octet-stream',
  '.pfb': 'application/octet-stream'
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', chunk => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > 5 * 1024 * 1024) {
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (totalBytes === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function resolveOptionalUid(req) {
  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  try {
    const user = await verifyFirebaseIdToken({ rootDir: ROOT_DIR, authHeader });
    return user?.uid || '';
  } catch {
    return '';
  }
}

async function requireVerifiedUid(req, res) {
  try {
    const user = await verifyFirebaseIdToken({
      rootDir: ROOT_DIR,
      authHeader: req.headers?.authorization || ''
    });
    return user.uid;
  } catch (err) {
    const status = Number(err?.statusCode || 401);
    sendJson(res, status >= 400 && status < 600 ? status : 401, {
      error: err?.message || 'Sign in with Google to continue.'
    });
    return null;
  }
}

function recordDailyActivity(db, userUid, { topicsDelta = 0, questionsDelta = 0, correctDelta = 0, secondsDelta = 0 }) {
  if (!userUid) return;
  const today = getTodayDateStr();
  db.prepare(`
    INSERT INTO acc_study_activity_daily (user_uid, study_date, topics_studied, questions_answered, correct_answers, study_seconds)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_uid, study_date) DO UPDATE SET
      topics_studied = topics_studied + excluded.topics_studied,
      questions_answered = questions_answered + excluded.questions_answered,
      correct_answers = correct_answers + excluded.correct_answers,
      study_seconds = study_seconds + excluded.study_seconds
  `).run(userUid, today, topicsDelta, questionsDelta, correctDelta, secondsDelta);
}

function formatPyqRow(db, row, userUid = '') {
  const options = db.prepare(`
    SELECT option_key, option_text FROM pyq_options WHERE pyq_id = ? ORDER BY option_key
  `).all(row.id);

  const sources = db.prepare(`
    SELECT exam_year, paper_code, question_number, pdf_page, continued_on_page, pdf_tick, source_pdf
    FROM pyq_sources WHERE pyq_id = ? ORDER BY exam_year, question_number
  `).all(row.id);

  const mappings = db.prepare(`
    SELECT m.unit_id, u.unit_number, u.roman_numeral, u.title AS unit_title,
           m.topic_id, t.slug AS topic_slug, t.title AS topic_title,
           m.subtopic_id, st.title AS subtopic_title, m.is_primary
    FROM question_topic_mapping m
    JOIN units u ON u.id = m.unit_id
    JOIN topics t ON t.id = m.topic_id
    LEFT JOIN subtopics st ON st.id = m.subtopic_id
    WHERE m.pyq_id = ?
    ORDER BY m.is_primary DESC, m.unit_id, m.topic_id
  `).all(row.id);

  let latestAttempt = null;
  let bookmarked = false;
  let inRevision = false;
  if (userUid) {
    latestAttempt = db.prepare(`
      SELECT selected_option, is_correct, attempted_at
      FROM acc_user_attempts
      WHERE user_uid = ? AND question_kind = 'pyq' AND question_id = ?
      ORDER BY id DESC LIMIT 1
    `).get(userUid, row.id) || null;
    bookmarked = !!db.prepare(`SELECT 1 FROM acc_bookmarks WHERE user_uid = ? AND item_type = 'pyq' AND item_id = ?`).get(userUid, row.id);
    inRevision = !!db.prepare(`SELECT 1 FROM acc_revision_items WHERE user_uid = ? AND item_type = 'pyq' AND item_id = ?`).get(userUid, row.id);
  }

  const optMap = {};
  for (const o of options) optMap[o.option_key] = o.option_text;

  return {
    id: row.id,
    kind: 'pyq',
    sourceLabel: 'Official PYQ',
    questionText: row.question_text,
    hasDiagram: Boolean(row.has_diagram),
    diagramDescription: row.diagram_description || '',
    diagramImagePath: row.diagram_image_path || '',
    options: optMap,
    verifiedAnswer: row.verified_answer,
    verificationStatus: row.verification_status,
    verificationNote: row.verification_note || '',
    explanation: row.explanation,
    sources,
    mappings,
    latestAttempt,
    bookmarked,
    inRevision
  };
}

function toTimestampMs(val) {
  if (!val) return 0;
  const s = String(val).trim();
  // Handle SQLite datetime('now') format "YYYY-MM-DD HH:MM:SS" as UTC
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? t : 0;
}

function exportSyllabusStateForUser(db, userUid, preserve = null) {
  const progressRows = db.prepare(`
    SELECT topic_id, completed, completed_at, bookmarked, needs_revision, last_studied_at, study_seconds
    FROM acc_user_progress
    WHERE user_uid = ?
  `).all(userUid);
  const progress = {};
  for (const r of progressRows) {
    progress[String(r.topic_id)] = {
      completed: Boolean(r.completed),
      completed_at: r.completed_at || null,
      bookmarked: Boolean(r.bookmarked),
      needs_revision: Boolean(r.needs_revision),
      last_studied_at: r.last_studied_at || null,
      study_seconds: Number(r.study_seconds || 0)
    };
  }

  const bookmarks = db.prepare(`
    SELECT item_type, item_id, note, created_at
    FROM acc_bookmarks
    WHERE user_uid = ?
    ORDER BY id DESC
  `).all(userUid).map((r) => ({
    item_type: r.item_type,
    item_id: Number(r.item_id),
    note: r.note || '',
    created_at: r.created_at || new Date().toISOString()
  }));

  const revisionItems = db.prepare(`
    SELECT item_type, item_id, note, review_count, last_reviewed_at, created_at
    FROM acc_revision_items
    WHERE user_uid = ?
    ORDER BY id DESC
  `).all(userUid).map((r) => ({
    item_type: r.item_type,
    item_id: Number(r.item_id),
    note: r.note || '',
    review_count: Number(r.review_count || 0),
    last_reviewed_at: r.last_reviewed_at || null,
    created_at: r.created_at || new Date().toISOString()
  }));

  const dailyRows = db.prepare(`
    SELECT study_date, topics_studied, questions_answered, correct_answers, study_seconds
    FROM acc_study_activity_daily
    WHERE user_uid = ?
    ORDER BY study_date ASC
  `).all(userUid);
  const dailyActivity = {};
  for (const d of dailyRows) {
    dailyActivity[d.study_date] = {
      study_date: d.study_date,
      topics_studied: Number(d.topics_studied || 0),
      questions_answered: Number(d.questions_answered || 0),
      correct_answers: Number(d.correct_answers || 0),
      study_seconds: Number(d.study_seconds || 0)
    };
  }

  const attempts = db.prepare(`
    SELECT id, question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode, mock_attempt_id, attempted_at
    FROM acc_user_attempts
    WHERE user_uid = ?
    ORDER BY attempted_at ASC, id ASC
    LIMIT 2000
  `).all(userUid).map((a) => ({
    id: Number(a.id),
    question_kind: a.question_kind,
    question_id: Number(a.question_id),
    selected_option: a.selected_option || null,
    is_correct: Number(a.is_correct || 0),
    time_spent_seconds: Number(a.time_spent_seconds || 0),
    practice_mode: a.practice_mode || 'inline',
    mock_attempt_id: a.mock_attempt_id != null ? Number(a.mock_attempt_id) : null,
    attempted_at: a.attempted_at || new Date().toISOString()
  }));

  const base = preserve && typeof preserve === 'object' ? preserve : {};
  return {
    progress,
    bookmarks,
    revision: Array.isArray(base.revision) ? base.revision : [],
    revisionItems,
    dailyActivity,
    attempts,
    mockTests: Array.isArray(base.mockTests) ? base.mockTests : [],
    mockAttempts: Array.isArray(base.mockAttempts) ? base.mockAttempts : [],
    nextIds: {
      attempt: Math.max(Number(base.nextIds?.attempt || 1), attempts.length + 1),
      mockTest: Number(base.nextIds?.mockTest || 1),
      mockAttempt: Number(base.nextIds?.mockAttempt || 1)
    }
  };
}

function mergeSyllabusStateIntoUserDb(db, userUid, incoming) {
  if (!incoming || typeof incoming !== 'object') return;

  const validTopicIds = new Set(
    db.prepare(`SELECT id FROM topics`).all().map((r) => Number(r.id))
  );

  // 1) Merge topic progress non-destructively (latest last_studied_at wins for toggles, OR on tie)
  const inProgress = incoming.progress && typeof incoming.progress === 'object' ? incoming.progress : {};
  const selectProg = db.prepare(`SELECT * FROM acc_user_progress WHERE user_uid = ? AND topic_id = ?`);
  const upsertProg = db.prepare(`
    INSERT INTO acc_user_progress (user_uid, topic_id, completed, completed_at, bookmarked, needs_revision, last_studied_at, study_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_uid, topic_id) DO UPDATE SET
      completed = excluded.completed,
      completed_at = excluded.completed_at,
      bookmarked = excluded.bookmarked,
      needs_revision = excluded.needs_revision,
      last_studied_at = excluded.last_studied_at,
      study_seconds = excluded.study_seconds
  `);

  for (const [rawId, val] of Object.entries(inProgress)) {
    const topicId = Number(rawId);
    if (!Number.isInteger(topicId) || !validTopicIds.has(topicId) || !val || typeof val !== 'object') continue;

    const existing = selectProg.get(userUid, topicId);
    const inCompleted = val.completed ? 1 : 0;
    const inBookmarked = val.bookmarked ? 1 : 0;
    const inNeedsRev = val.needs_revision ? 1 : 0;
    const inSec = Math.max(0, Number(val.study_seconds || 0));
    const inLastTs = toTimestampMs(val.last_studied_at || val.completed_at);

    if (!existing) {
      upsertProg.run(
        userUid,
        topicId,
        inCompleted,
        inCompleted ? (val.completed_at || val.last_studied_at || new Date().toISOString()) : null,
        inBookmarked,
        inNeedsRev,
        val.last_studied_at || val.completed_at || null,
        inSec
      );
      continue;
    }

    const exCompleted = existing.completed ? 1 : 0;
    const exBookmarked = existing.bookmarked ? 1 : 0;
    const exNeedsRev = existing.needs_revision ? 1 : 0;
    const exSec = Math.max(0, Number(existing.study_seconds || 0));
    const exLastTs = toTimestampMs(existing.last_studied_at || existing.completed_at);

    const incomingNewer = inLastTs > exLastTs;
    const sameTime = inLastTs === exLastTs;

    const mergedCompleted = incomingNewer ? inCompleted : sameTime ? (exCompleted || inCompleted) : exCompleted;
    const mergedBookmarked = incomingNewer ? inBookmarked : sameTime ? (exBookmarked || inBookmarked) : exBookmarked;
    const mergedNeedsRev = incomingNewer ? inNeedsRev : sameTime ? (exNeedsRev || inNeedsRev) : exNeedsRev;
    const mergedCompletedAt = mergedCompleted
      ? (val.completed_at && (incomingNewer || !existing.completed_at) ? val.completed_at : existing.completed_at || new Date().toISOString())
      : null;
    const mergedLastStudied = inLastTs >= exLastTs
      ? (val.last_studied_at || existing.last_studied_at || null)
      : (existing.last_studied_at || val.last_studied_at || null);

    upsertProg.run(
      userUid,
      topicId,
      mergedCompleted,
      mergedCompletedAt,
      mergedBookmarked,
      mergedNeedsRev,
      mergedLastStudied,
      Math.max(exSec, inSec)
    );
  }

  // 2) Merge bookmarks
  const validBmTypes = new Set(['topic', 'pyq', 'formula', 'practice']);
  const insertBm = db.prepare(`
    INSERT OR IGNORE INTO acc_bookmarks (user_uid, item_type, item_id, note, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  if (Array.isArray(incoming.bookmarks)) {
    for (const b of incoming.bookmarks) {
      if (!b || typeof b !== 'object') continue;
      const itemType = String(b.item_type || '');
      const itemId = Number(b.item_id);
      if (!validBmTypes.has(itemType) || !Number.isInteger(itemId) || itemId <= 0) continue;
      insertBm.run(userUid, itemType, itemId, String(b.note || ''), b.created_at || new Date().toISOString());
    }
  }

  // 3) Merge revision items
  const validRevTypes = new Set(['topic', 'pyq', 'formula']);
  const upsertRev = db.prepare(`
    INSERT INTO acc_revision_items (user_uid, item_type, item_id, note, review_count, last_reviewed_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_uid, item_type, item_id) DO UPDATE SET
      review_count = MAX(review_count, excluded.review_count),
      last_reviewed_at = CASE
        WHEN COALESCE(excluded.last_reviewed_at, '') > COALESCE(last_reviewed_at, '') THEN excluded.last_reviewed_at
        ELSE last_reviewed_at
      END
  `);
  if (Array.isArray(incoming.revisionItems)) {
    for (const r of incoming.revisionItems) {
      if (!r || typeof r !== 'object') continue;
      const itemType = String(r.item_type || '');
      const itemId = Number(r.item_id);
      if (!validRevTypes.has(itemType) || !Number.isInteger(itemId) || itemId <= 0) continue;
      upsertRev.run(
        userUid,
        itemType,
        itemId,
        String(r.note || ''),
        Math.max(0, Number(r.review_count || 0)),
        r.last_reviewed_at || null,
        r.created_at || new Date().toISOString()
      );
    }
  }

  // 4) Merge daily activity (MAX per metric per date)
  const inDaily = incoming.dailyActivity && typeof incoming.dailyActivity === 'object' ? incoming.dailyActivity : {};
  const upsertDaily = db.prepare(`
    INSERT INTO acc_study_activity_daily (user_uid, study_date, topics_studied, questions_answered, correct_answers, study_seconds)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_uid, study_date) DO UPDATE SET
      topics_studied = MAX(topics_studied, excluded.topics_studied),
      questions_answered = MAX(questions_answered, excluded.questions_answered),
      correct_answers = MAX(correct_answers, excluded.correct_answers),
      study_seconds = MAX(study_seconds, excluded.study_seconds)
  `);
  for (const [dayKey, d] of Object.entries(inDaily)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey) || !d || typeof d !== 'object') continue;
    upsertDaily.run(
      userUid,
      dayKey,
      Math.max(0, Number(d.topics_studied || 0)),
      Math.max(0, Number(d.questions_answered || 0)),
      Math.max(0, Number(d.correct_answers || 0)),
      Math.max(0, Number(d.study_seconds || 0))
    );
  }

  // 5) Merge attempts (deduplicate by user_uid + kind + question_id + attempted_at)
  const validKinds = new Set(['pyq', 'practice']);
  const validOpts = new Set(['A', 'B', 'C', 'D', 'E']);
  const hasAttempt = db.prepare(`
    SELECT 1 FROM acc_user_attempts
    WHERE user_uid = ? AND question_kind = ? AND question_id = ? AND attempted_at = ?
    LIMIT 1
  `);
  const insertAttempt = db.prepare(`
    INSERT INTO acc_user_attempts (user_uid, question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode, mock_attempt_id, attempted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
  `);
  if (Array.isArray(incoming.attempts)) {
    for (const a of incoming.attempts) {
      if (!a || typeof a !== 'object') continue;
      const kind = String(a.question_kind || '');
      const qId = Number(a.question_id);
      const attemptedAt = String(a.attempted_at || '').trim();
      if (!validKinds.has(kind) || !Number.isInteger(qId) || qId <= 0 || !attemptedAt) continue;
      const optRaw = a.selected_option ? String(a.selected_option).toUpperCase() : null;
      const opt = optRaw && validOpts.has(optRaw) ? optRaw : null;
      if (hasAttempt.get(userUid, kind, qId, attemptedAt)) continue;
      insertAttempt.run(
        userUid,
        kind,
        qId,
        opt,
        a.is_correct ? 1 : 0,
        Math.max(0, Number(a.time_spent_seconds || 0)),
        String(a.practice_mode || 'inline'),
        attemptedAt
      );
    }
  }
}

function getUnitSummaries(db, userUid = '') {
  const units = db.prepare(`SELECT * FROM units ORDER BY unit_number`).all();
  return units.map(u => {
    const topicStats = db.prepare(`
      SELECT
        COUNT(t.id) AS total_topics,
        COALESCE(SUM(CASE WHEN up.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_topics
      FROM topics t
      LEFT JOIN acc_user_progress up ON up.topic_id = t.id AND up.user_uid = ?
      WHERE t.unit_id = ?
    `).get(userUid, u.id);

    const pyqCountRow = db.prepare(`
      SELECT COUNT(DISTINCT pyq_id) AS cnt
      FROM question_topic_mapping
      WHERE unit_id = ? AND is_primary = 1
    `).get(u.id);

    const allMappedPyqRow = db.prepare(`
      SELECT COUNT(DISTINCT pyq_id) AS cnt
      FROM question_topic_mapping
      WHERE unit_id = ?
    `).get(u.id);

    const practiceCountRow = db.prepare(`
      SELECT COUNT(*) AS cnt FROM practice_questions WHERE unit_id = ?
    `).get(u.id);

    const perf = userUid ? db.prepare(`
      SELECT
        COUNT(*) AS attempted,
        COALESCE(SUM(ua.is_correct), 0) AS correct
      FROM acc_user_attempts ua
      WHERE ua.user_uid = ? AND (
        (ua.question_kind = 'pyq' AND ua.question_id IN (
          SELECT pyq_id FROM question_topic_mapping WHERE unit_id = ? AND is_primary = 1
        )) OR (
          ua.question_kind = 'practice' AND ua.question_id IN (
            SELECT id FROM practice_questions WHERE unit_id = ?
          )
        )
      )
    `).get(userUid, u.id, u.id) : { attempted: 0, correct: 0 };

    const totalTopics = topicStats.total_topics || 0;
    const completedTopics = topicStats.completed_topics || 0;
    const attempted = perf.attempted || 0;
    const correct = perf.correct || 0;
    const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null;

    return {
      id: u.id,
      unitNumber: u.unit_number,
      romanNumeral: u.roman_numeral,
      title: u.title,
      questionWeightage: u.question_weightage,
      totalTopics,
      completedTopics,
      completionPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      primaryPyqCount: pyqCountRow.cnt || 0,
      mappedPyqCount: allMappedPyqRow.cnt || 0,
      practiceCount: practiceCountRow.cnt || 0,
      attemptedCount: attempted,
      correctCount: correct,
      accuracyPct
    };
  });
}

function handleDashboard(db, userUid, res) {
  const unitSummaries = getUnitSummaries(db, userUid);
  const totalTopics = unitSummaries.reduce((acc, u) => acc + u.totalTopics, 0);
  const completedTopics = unitSummaries.reduce((acc, u) => acc + u.completedTopics, 0);
  const remainingTopics = totalTopics - completedTopics;
  const completionPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 1000) / 10 : 0;

  const totalUniquePyqs = db.prepare(`SELECT COUNT(*) AS cnt FROM pyq_questions`).get().cnt;
  const totalPaperOccurrences = db.prepare(`SELECT COUNT(*) AS cnt FROM pyq_sources`).get().cnt;
  const pyqByYear = db.prepare(`
    SELECT exam_year AS year, COUNT(*) AS count
    FROM pyq_sources GROUP BY exam_year ORDER BY exam_year
  `).all();
  const totalPracticeBank = db.prepare(`SELECT COUNT(*) AS cnt FROM practice_questions`).get().cnt;

  const attemptSummary = userUid ? db.prepare(`
    SELECT
      COUNT(*) AS total_attempted,
      COALESCE(SUM(is_correct), 0) AS total_correct,
      COUNT(DISTINCT CASE WHEN question_kind = 'pyq' THEN question_id END) AS unique_pyqs_attempted,
      COUNT(DISTINCT CASE WHEN question_kind = 'practice' THEN question_id END) AS unique_practice_attempted
    FROM acc_user_attempts
    WHERE user_uid = ?
  `).get(userUid) : { total_attempted: 0, total_correct: 0, unique_pyqs_attempted: 0, unique_practice_attempted: 0 };

  const totalAttempted = attemptSummary.total_attempted || 0;
  const totalCorrect = attemptSummary.total_correct || 0;
  const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 1000) / 10 : null;

  const recentTopics = userUid ? db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title,
           up.completed, up.bookmarked, up.needs_revision, up.last_studied_at
    FROM acc_user_progress up
    JOIN topics t ON t.id = up.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE up.user_uid = ? AND up.last_studied_at IS NOT NULL
    ORDER BY up.last_studied_at DESC
    LIMIT 6
  `).all(userUid) : [];

  let continueTopic = recentTopics[0] || null;
  if (!continueTopic) {
    const firstTopic = db.prepare(`
      SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title
      FROM topics t
      JOIN units u ON u.id = t.unit_id
      LEFT JOIN acc_user_progress up ON up.topic_id = t.id AND up.user_uid = ?
      WHERE COALESCE(up.completed, 0) = 0
      ORDER BY u.unit_number, t.order_index
      LIMIT 1
    `).get(userUid);
    continueTopic = firstTopic || null;
  }

  const dailyProgress = userUid ? db.prepare(`
    SELECT study_date, topics_studied, questions_answered, correct_answers, study_seconds
    FROM acc_study_activity_daily
    WHERE user_uid = ?
    ORDER BY study_date DESC
    LIMIT 14
  `).all(userUid).reverse() : [];

  const attemptedUnits = unitSummaries.filter(u => u.attemptedCount > 0);
  const strongUnits = [...attemptedUnits]
    .filter(u => (u.accuracyPct ?? 0) >= 65)
    .sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0))
    .slice(0, 3);
  const weakUnits = [...attemptedUnits]
    .filter(u => (u.accuracyPct ?? 100) < 65)
    .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))
    .slice(0, 3);

  const recentMocks = userUid ? db.prepare(`
    SELECT mta.id, mt.title, mt.mode, mt.total_questions, mt.negative_marking, mta.status,
           mta.score, mta.negative_penalty, mta.accuracy_pct, mta.submitted_at, mta.started_at
    FROM acc_mock_test_attempts mta
    JOIN acc_mock_tests mt ON mt.id = mta.mock_test_id
    WHERE mta.user_uid = ?
    ORDER BY mta.id DESC
    LIMIT 10
  `).all(userUid) : [];

  sendJson(res, 200, {
    overview: {
      totalUnits: unitSummaries.length,
      totalSyllabusQuestions: 200,
      totalTopics,
      completedTopics,
      remainingTopics,
      completionPct,
      totalUniquePyqs,
      totalPaperOccurrences,
      pyqByYear,
      totalPracticeBank,
      totalAttempted,
      totalCorrect,
      overallAccuracy,
      uniquePyqsAttempted: attemptSummary.unique_pyqs_attempted || 0,
      uniquePracticeAttempted: attemptSummary.unique_practice_attempted || 0
    },
    units: unitSummaries,
    strongUnits,
    weakUnits,
    recentTopics,
    continueTopic,
    dailyProgress,
    recentMocks
  });
}

function handleUnitDetail(db, unitNumber, urlObj, userUid, res) {
  const unit = db.prepare(`SELECT * FROM units WHERE unit_number = ?`).get(unitNumber);
  if (!unit) return sendJson(res, 404, { error: 'Unit not found' });

  const searchQ = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
  const topics = db.prepare(`
    SELECT t.*,
           COALESCE(up.completed, 0) AS completed,
           COALESCE(up.bookmarked, 0) AS bookmarked,
           COALESCE(up.needs_revision, 0) AS needs_revision,
           up.last_studied_at,
           COALESCE(up.study_seconds, 0) AS study_seconds
    FROM topics t
    LEFT JOIN acc_user_progress up ON up.topic_id = t.id AND up.user_uid = ?
    WHERE t.unit_id = ?
    ORDER BY t.order_index
  `).all(userUid, unit.id);

  const enrichedTopics = topics.map(t => {
    const subtopics = db.prepare(`
      SELECT id, order_index, title, official_phrase
      FROM subtopics WHERE topic_id = ? ORDER BY order_index
    `).all(t.id);

    const pyqCount = db.prepare(`
      SELECT COUNT(DISTINCT pyq_id) AS cnt FROM question_topic_mapping WHERE topic_id = ?
    `).get(t.id).cnt;

    const practiceCount = db.prepare(`
      SELECT COUNT(*) AS cnt FROM practice_questions WHERE topic_id = ?
    `).get(t.id).cnt;

    const formulaCount = db.prepare(`
      SELECT COUNT(*) AS cnt FROM formulas WHERE topic_id = ?
    `).get(t.id).cnt;

    const perf = userUid ? db.prepare(`
      SELECT
        COUNT(*) AS attempted,
        COALESCE(SUM(is_correct), 0) AS correct
      FROM acc_user_attempts
      WHERE user_uid = ? AND (
        (question_kind = 'pyq' AND question_id IN (SELECT pyq_id FROM question_topic_mapping WHERE topic_id = ?))
        OR (question_kind = 'practice' AND question_id IN (SELECT id FROM practice_questions WHERE topic_id = ?))
      )
    `).get(userUid, t.id, t.id) : { attempted: 0, correct: 0 };

    const attempted = perf.attempted || 0;
    const correct = perf.correct || 0;

    return {
      id: t.id,
      slug: t.slug,
      orderIndex: t.order_index,
      title: t.title,
      officialPhrase: t.official_phrase,
      summary: t.summary,
      highYieldWeight: t.high_yield_weight,
      completed: Boolean(t.completed),
      bookmarked: Boolean(t.bookmarked),
      needsRevision: Boolean(t.needs_revision),
      lastStudiedAt: t.last_studied_at,
      studySeconds: t.study_seconds,
      subtopics,
      pyqCount,
      practiceCount,
      formulaCount,
      attemptedCount: attempted,
      correctCount: correct,
      accuracyPct: attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null
    };
  }).filter(t => {
    if (!searchQ) return true;
    if (t.title.toLowerCase().includes(searchQ)) return true;
    if (t.officialPhrase.toLowerCase().includes(searchQ)) return true;
    return t.subtopics.some(st => st.title.toLowerCase().includes(searchQ));
  });

  const allCount = topics.length;
  const completedCount = topics.filter(t => Boolean(t.completed)).length;

  sendJson(res, 200, {
    unit: {
      id: unit.id,
      unitNumber: unit.unit_number,
      romanNumeral: unit.roman_numeral,
      title: unit.title,
      questionWeightage: unit.question_weightage,
      officialSyllabusText: unit.official_syllabus_text,
      description: unit.description,
      totalTopics: allCount,
      completedTopics: completedCount,
      completionPct: allCount > 0 ? Math.round((completedCount / allCount) * 100) : 0
    },
    topics: enrichedTopics
  });
}

function handleTopicDetail(db, slug, urlObj, userUid, res) {
  const topic = db.prepare(`
    SELECT t.*, u.unit_number, u.roman_numeral, u.title AS unit_title, u.question_weightage
    FROM topics t
    JOIN units u ON u.id = t.unit_id
    WHERE t.slug = ?
  `).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  // Record visit timestamp only when authenticated (never auto-completes)
  if (userUid) {
    const nowIso = new Date().toISOString();
    db.prepare(`
      INSERT INTO acc_user_progress (user_uid, topic_id, completed, bookmarked, needs_revision, last_studied_at, study_seconds)
      VALUES (?, ?, 0, 0, 0, ?, 0)
      ON CONFLICT(user_uid, topic_id) DO UPDATE SET last_studied_at = excluded.last_studied_at
    `).run(userUid, topic.id, nowIso);
  }

  const progress = userUid
    ? db.prepare(`SELECT * FROM acc_user_progress WHERE user_uid = ? AND topic_id = ?`).get(userUid, topic.id)
    : null;
  const subtopics = db.prepare(`SELECT * FROM subtopics WHERE topic_id = ? ORDER BY order_index`).all(topic.id);
  const exp = db.prepare(`SELECT * FROM topic_explanations WHERE topic_id = ?`).get(topic.id);

  const formulas = db.prepare(`
    SELECT f.*,
           EXISTS(SELECT 1 FROM acc_bookmarks b WHERE b.user_uid = ? AND b.item_type = 'formula' AND b.item_id = f.id) AS bookmarked,
           EXISTS(SELECT 1 FROM acc_revision_items r WHERE r.user_uid = ? AND r.item_type = 'formula' AND r.item_id = f.id) AS in_revision
    FROM formulas f
    WHERE f.topic_id = ?
    ORDER BY f.order_index, f.id
  `).all(userUid, userUid, topic.id).map(f => ({
    id: f.id,
    title: f.title,
    formulaLatex: f.formula_latex,
    symbols: safeJsonParse(f.symbols_json, []),
    unitsNote: f.units_note || '',
    shortcutTip: f.shortcut_tip || '',
    isHighYield: Boolean(f.is_high_yield),
    bookmarked: Boolean(f.bookmarked),
    inRevision: Boolean(f.in_revision)
  }));

  const yearFilter = urlObj.searchParams.get('year');
  let pyqRows;
  if (yearFilter && ['2024', '2025', '2026'].includes(yearFilter)) {
    pyqRows = db.prepare(`
      SELECT DISTINCT pq.*
      FROM pyq_questions pq
      JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
      JOIN pyq_sources ps ON ps.pyq_id = pq.id
      WHERE qtm.topic_id = ? AND ps.exam_year = ?
      ORDER BY ps.question_number
    `).all(topic.id, Number(yearFilter));
  } else {
    pyqRows = db.prepare(`
      SELECT DISTINCT pq.*
      FROM pyq_questions pq
      JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
      LEFT JOIN pyq_sources ps ON ps.pyq_id = pq.id
      WHERE qtm.topic_id = ?
      ORDER BY ps.exam_year, ps.question_number
    `).all(topic.id);
  }

  const pyqs = pyqRows.map(r => formatPyqRow(db, r, userUid));
  const practiceCount = db.prepare(`SELECT COUNT(*) AS cnt FROM practice_questions WHERE topic_id = ?`).get(topic.id).cnt;

  const prevTopic = db.prepare(`
    SELECT t.slug, t.title, u.unit_number
    FROM topics t JOIN units u ON u.id = t.unit_id
    WHERE (u.unit_number < ?) OR (u.unit_number = ? AND t.order_index < ?)
    ORDER BY u.unit_number DESC, t.order_index DESC LIMIT 1
  `).get(topic.unit_number, topic.unit_number, topic.order_index);

  const nextTopic = db.prepare(`
    SELECT t.slug, t.title, u.unit_number
    FROM topics t JOIN units u ON u.id = t.unit_id
    WHERE (u.unit_number > ?) OR (u.unit_number = ? AND t.order_index > ?)
    ORDER BY u.unit_number ASC, t.order_index ASC LIMIT 1
  `).get(topic.unit_number, topic.unit_number, topic.order_index);

  sendJson(res, 200, {
    topic: {
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      officialPhrase: topic.official_phrase,
      summary: topic.summary,
      highYieldWeight: topic.high_yield_weight,
      unitId: topic.unit_id,
      unitNumber: topic.unit_number,
      romanNumeral: topic.roman_numeral,
      unitTitle: topic.unit_title,
      questionWeightage: topic.question_weightage
    },
    subtopics,
    progress: {
      completed: Boolean(progress?.completed),
      completedAt: progress?.completed_at || null,
      bookmarked: Boolean(progress?.bookmarked),
      needsRevision: Boolean(progress?.needs_revision),
      lastStudiedAt: progress?.last_studied_at || null,
      studySeconds: progress?.study_seconds || 0
    },
    explanation: exp ? {
      conceptOverview: exp.concept_overview,
      fundamentalsToAe: exp.fundamentals_to_ae,
      tamilExplanation: exp.tamil_explanation,
      workingPrinciples: exp.working_principles,
      applications: exp.applications,
      comparisons: safeJsonParse(exp.comparisons_json, []),
      diagrams: safeJsonParse(exp.diagrams_json, []),
      solvedExamples: safeJsonParse(exp.solved_examples_json, []),
      examPoints: safeJsonParse(exp.exam_points_json, []),
      commonMistakes: safeJsonParse(exp.common_mistakes_json, []),
      quickRevisionNotes: exp.quick_revision_notes || ''
    } : null,
    formulas,
    pyqs,
    practiceCount,
    prevTopic: prevTopic || null,
    nextTopic: nextTopic || null
  });
}

function handleTopicProgressUpdate(db, slug, userUid, body, res) {
  const topic = db.prepare(`SELECT id FROM topics WHERE slug = ?`).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  const existing = db.prepare(`SELECT * FROM acc_user_progress WHERE user_uid = ? AND topic_id = ?`).get(userUid, topic.id) || {
    completed: 0, completed_at: null, bookmarked: 0, needs_revision: 0, study_seconds: 0
  };

  const nowIso = new Date().toISOString();
  const completed = body.completed !== undefined ? (body.completed ? 1 : 0) : existing.completed;
  const completedAt = body.completed !== undefined ? (body.completed ? nowIso : null) : existing.completed_at;
  const bookmarked = body.bookmarked !== undefined ? (body.bookmarked ? 1 : 0) : existing.bookmarked;
  const needsRevision = body.needsRevision !== undefined ? (body.needsRevision ? 1 : 0) : existing.needs_revision;
  const addSec = Math.max(0, Math.min(86400, Number(body.addStudySeconds || 0)));

  db.prepare(`
    INSERT INTO acc_user_progress (user_uid, topic_id, completed, completed_at, bookmarked, needs_revision, last_studied_at, study_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_uid, topic_id) DO UPDATE SET
      completed = excluded.completed,
      completed_at = excluded.completed_at,
      bookmarked = excluded.bookmarked,
      needs_revision = excluded.needs_revision,
      last_studied_at = excluded.last_studied_at,
      study_seconds = study_seconds + ?
  `).run(userUid, topic.id, completed, completedAt, bookmarked, needsRevision, nowIso, addSec, addSec);

  if (body.bookmarked !== undefined) {
    if (bookmarked) {
      db.prepare(`INSERT OR IGNORE INTO acc_bookmarks (user_uid, item_type, item_id) VALUES (?, 'topic', ?)`).run(userUid, topic.id);
    } else {
      db.prepare(`DELETE FROM acc_bookmarks WHERE user_uid = ? AND item_type = 'topic' AND item_id = ?`).run(userUid, topic.id);
    }
  }
  if (body.needsRevision !== undefined) {
    if (needsRevision) {
      db.prepare(`INSERT OR IGNORE INTO acc_revision_items (user_uid, item_type, item_id) VALUES (?, 'topic', ?)`).run(userUid, topic.id);
    } else {
      db.prepare(`DELETE FROM acc_revision_items WHERE user_uid = ? AND item_type = 'topic' AND item_id = ?`).run(userUid, topic.id);
    }
  }

  const topicsDelta = (!existing.completed && completed) ? 1 : 0;
  if (topicsDelta > 0 || addSec > 0) {
    recordDailyActivity(db, userUid, { topicsDelta, secondsDelta: addSec });
  }

  const updated = db.prepare(`SELECT * FROM acc_user_progress WHERE user_uid = ? AND topic_id = ?`).get(userUid, topic.id);
  sendJson(res, 200, {
    completed: Boolean(updated.completed),
    completedAt: updated.completed_at,
    bookmarked: Boolean(updated.bookmarked),
    needsRevision: Boolean(updated.needs_revision),
    lastStudiedAt: updated.last_studied_at,
    studySeconds: updated.study_seconds
  });
}

function handleTopicPracticeSet(db, slug, userUid, body, res) {
  const topic = db.prepare(`SELECT * FROM topics WHERE slug = ?`).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  const limit = Math.min(Number(body.limit || 15), 40);
  const pyqRows = db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE qtm.topic_id = ?
  `).all(topic.id);

  const formattedPyqs = pyqRows.map(r => formatPyqRow(db, r, userUid));
  const unattemptedPyqs = formattedPyqs.filter(q => !q.latestAttempt);
  const incorrectPyqs = formattedPyqs.filter(q => q.latestAttempt && !q.latestAttempt.is_correct);
  const otherPyqs = formattedPyqs.filter(q => q.latestAttempt && q.latestAttempt.is_correct);

  const generatedRows = db.prepare(`
    SELECT * FROM practice_questions WHERE topic_id = ? ORDER BY RANDOM()
  `).all(topic.id).map(r => ({
    id: r.id,
    kind: 'practice',
    sourceLabel: 'Generated Syllabus Practice (New)',
    questionText: r.question_text,
    hasDiagram: false,
    options: { A: r.option_a, B: r.option_b, C: r.option_c, D: r.option_d },
    verifiedAnswer: r.correct_option,
    verificationStatus: 'generated',
    explanation: r.explanation,
    difficulty: r.difficulty,
    sources: [],
    mappings: [{
      unit_id: r.unit_id,
      topic_id: r.topic_id,
      topic_title: topic.title
    }]
  }));

  const selected = [];
  const pushUnique = (list, tag) => {
    for (const item of list) {
      if (selected.length >= limit) break;
      if (!selected.some(s => s.kind === item.kind && s.id === item.id)) {
        selected.push({ ...item, selectionReason: tag });
      }
    }
  };

  pushUnique(incorrectPyqs, 'Previously Incorrect PYQ');
  pushUnique(unattemptedPyqs, 'Unattempted Original PYQ');
  pushUnique(generatedRows, 'Generated Syllabus Practice');
  pushUnique(otherPyqs, 'Original PYQ Review');

  sendJson(res, 200, {
    topicId: topic.id,
    topicTitle: topic.title,
    questions: selected
  });
}

function handlePyqBank(db, urlObj, userUid, res) {
  const year = urlObj.searchParams.get('year');
  const unit = urlObj.searchParams.get('unit');
  const topicId = urlObj.searchParams.get('topicId');
  const status = urlObj.searchParams.get('status') || 'all';
  const verification = urlObj.searchParams.get('verification') || 'all';
  const hasDiagram = urlObj.searchParams.get('hasDiagram');
  const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
  const page = Math.max(1, Number(urlObj.searchParams.get('page') || 1));
  const limit = Math.min(50, Math.max(1, Number(urlObj.searchParams.get('limit') || 20)));

  const where = [];
  const params = [];

  if (year && ['2024', '2025', '2026'].includes(year)) {
    where.push(`EXISTS (SELECT 1 FROM pyq_sources ps WHERE ps.pyq_id = pq.id AND ps.exam_year = ?)`);
    params.push(Number(year));
  }
  if (unit && Number(unit) >= 1 && Number(unit) <= 10) {
    where.push(`EXISTS (SELECT 1 FROM question_topic_mapping qtm WHERE qtm.pyq_id = pq.id AND qtm.unit_id = ?)`);
    params.push(Number(unit));
  }
  if (topicId && Number(topicId) > 0) {
    where.push(`EXISTS (SELECT 1 FROM question_topic_mapping qtm WHERE qtm.pyq_id = pq.id AND qtm.topic_id = ?)`);
    params.push(Number(topicId));
  }
  if (verification !== 'all') {
    where.push(`pq.verification_status = ?`);
    params.push(verification);
  }
  if (hasDiagram === '1' || hasDiagram === 'true') {
    where.push(`pq.has_diagram = 1`);
  }
  if (q) {
    const qNum = Number(q);
    if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 200) {
      where.push(`(LOWER(pq.question_text) LIKE ? OR EXISTS (SELECT 1 FROM pyq_sources ps WHERE ps.pyq_id = pq.id AND ps.question_number = ?))`);
      params.push(`%${q}%`, qNum);
    } else {
      where.push(`(LOWER(pq.question_text) LIKE ? OR EXISTS (SELECT 1 FROM pyq_options po WHERE po.pyq_id = pq.id AND LOWER(po.option_text) LIKE ?))`);
      params.push(`%${q}%`, `%${q}%`);
    }
  }

  if (status === 'attempted') {
    where.push(`EXISTS (SELECT 1 FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id)`);
    params.push(userUid);
  } else if (status === 'unattempted') {
    where.push(`NOT EXISTS (SELECT 1 FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id)`);
    params.push(userUid);
  } else if (status === 'correct') {
    where.push(`(SELECT ua.is_correct FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 1`);
    params.push(userUid);
  } else if (status === 'incorrect') {
    where.push(`(SELECT ua.is_correct FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 0`);
    params.push(userUid);
  } else if (status === 'bookmarked') {
    where.push(`EXISTS (SELECT 1 FROM acc_bookmarks b WHERE b.user_uid = ? AND b.item_type = 'pyq' AND b.item_id = pq.id)`);
    params.push(userUid);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS cnt FROM pyq_questions pq ${whereSql}`).get(...params).cnt;
  const offset = (page - 1) * limit;

  const rows = db.prepare(`
    SELECT pq.*,
           (SELECT MIN(ps.exam_year * 1000 + ps.question_number) FROM pyq_sources ps WHERE ps.pyq_id = pq.id) AS sort_key
    FROM pyq_questions pq
    ${whereSql}
    ORDER BY sort_key ASC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  sendJson(res, 200, {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items: rows.map(r => formatPyqRow(db, r, userUid))
  });
}

function handleSingleAttempt(db, userUid, body, res) {
  const { questionKind, questionId, selectedOption, practiceMode = 'instant', timeSpentSeconds = 0 } = body;
  if (!['pyq', 'practice'].includes(questionKind) || !questionId || !['A', 'B', 'C', 'D', 'E'].includes(selectedOption)) {
    return sendJson(res, 400, { error: 'Invalid attempt payload' });
  }

  let correctOption = null;
  let explanation = '';
  let verificationStatus = 'verified';

  if (questionKind === 'pyq') {
    const q = db.prepare(`SELECT verified_answer, explanation, verification_status FROM pyq_questions WHERE id = ?`).get(questionId);
    if (!q) return sendJson(res, 404, { error: 'PYQ not found' });
    correctOption = q.verified_answer;
    explanation = q.explanation;
    verificationStatus = q.verification_status;
  } else {
    const q = db.prepare(`SELECT correct_option, explanation FROM practice_questions WHERE id = ?`).get(questionId);
    if (!q) return sendJson(res, 404, { error: 'Practice question not found' });
    correctOption = q.correct_option;
    explanation = q.explanation;
  }

  const isCorrect = correctOption ? (selectedOption === correctOption ? 1 : 0) : 0;

  db.prepare(`
    INSERT INTO acc_user_attempts (user_uid, question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userUid, questionKind, questionId, selectedOption, isCorrect, Number(timeSpentSeconds || 0), practiceMode);

  recordDailyActivity(db, userUid, { questionsDelta: 1, correctDelta: isCorrect, secondsDelta: Number(timeSpentSeconds || 0) });

  sendJson(res, 200, {
    isCorrect: Boolean(isCorrect),
    selectedOption,
    correctOption,
    verificationStatus,
    explanation
  });
}

function handleToggleBookmark(db, userUid, body, res) {
  const { itemType, itemId, note = '' } = body;
  if (!['topic', 'pyq', 'formula', 'practice'].includes(itemType) || !itemId) {
    return sendJson(res, 400, { error: 'Invalid bookmark request' });
  }
  const exists = db.prepare(`SELECT id FROM acc_bookmarks WHERE user_uid = ? AND item_type = ? AND item_id = ?`).get(userUid, itemType, itemId);
  let active = false;
  if (exists) {
    db.prepare(`DELETE FROM acc_bookmarks WHERE id = ? AND user_uid = ?`).run(exists.id, userUid);
    if (itemType === 'topic') {
      db.prepare(`UPDATE acc_user_progress SET bookmarked = 0 WHERE user_uid = ? AND topic_id = ?`).run(userUid, itemId);
    }
  } else {
    db.prepare(`INSERT INTO acc_bookmarks (user_uid, item_type, item_id, note) VALUES (?, ?, ?, ?)`).run(userUid, itemType, itemId, String(note || '').slice(0, 500));
    if (itemType === 'topic') {
      db.prepare(`
        INSERT INTO acc_user_progress (user_uid, topic_id, bookmarked) VALUES (?, ?, 1)
        ON CONFLICT(user_uid, topic_id) DO UPDATE SET bookmarked = 1
      `).run(userUid, itemId);
    }
    active = true;
  }
  sendJson(res, 200, { active });
}

function handleToggleRevision(db, userUid, body, res) {
  const { itemType, itemId, note = '', markReviewed = false } = body;
  if (!['topic', 'pyq', 'formula'].includes(itemType) || !itemId) {
    return sendJson(res, 400, { error: 'Invalid revision request' });
  }
  const exists = db.prepare(`SELECT * FROM acc_revision_items WHERE user_uid = ? AND item_type = ? AND item_id = ?`).get(userUid, itemType, itemId);
  if (markReviewed && exists) {
    const nowIso = new Date().toISOString();
    db.prepare(`UPDATE acc_revision_items SET review_count = review_count + 1, last_reviewed_at = ? WHERE id = ? AND user_uid = ?`).run(nowIso, exists.id, userUid);
    return sendJson(res, 200, { active: true, reviewed: true });
  }

  let active = false;
  if (exists) {
    db.prepare(`DELETE FROM acc_revision_items WHERE id = ? AND user_uid = ?`).run(exists.id, userUid);
    if (itemType === 'topic') {
      db.prepare(`UPDATE acc_user_progress SET needs_revision = 0 WHERE user_uid = ? AND topic_id = ?`).run(userUid, itemId);
    }
  } else {
    db.prepare(`INSERT INTO acc_revision_items (user_uid, item_type, item_id, note) VALUES (?, ?, ?, ?)`).run(userUid, itemType, itemId, String(note || '').slice(0, 500));
    if (itemType === 'topic') {
      db.prepare(`
        INSERT INTO acc_user_progress (user_uid, topic_id, needs_revision) VALUES (?, ?, 1)
        ON CONFLICT(user_uid, topic_id) DO UPDATE SET needs_revision = 1
      `).run(userUid, itemId);
    }
    active = true;
  }
  sendJson(res, 200, { active });
}

function handleRevisionCenter(db, urlObj, userUid, res) {
  const topicIdsParam = urlObj.searchParams.get('topicIds');
  const selectedTopicIds = topicIdsParam
    ? topicIdsParam.split(',').map(Number).filter(n => Number.isInteger(n) && n > 0)
    : [];

  const topicPlaceholders = selectedTopicIds.map(() => '?').join(',');
  const topicClause = (alias) => selectedTopicIds.length > 0
    ? `AND ${alias} IN (${topicPlaceholders})`
    : '';

  const revisionTopics = userUid ? db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title,
           te.quick_revision_notes, te.exam_points_json, te.common_mistakes_json,
           ri.review_count, ri.last_reviewed_at
    FROM acc_revision_items ri
    JOIN topics t ON t.id = ri.item_id
    JOIN units u ON u.id = t.unit_id
    LEFT JOIN topic_explanations te ON te.topic_id = t.id
    WHERE ri.user_uid = ? AND ri.item_type = 'topic' ${topicClause('t.id')}
    ORDER BY u.unit_number, t.order_index
  `).all(userUid, ...selectedTopicIds).map(r => ({
    ...r,
    examPoints: safeJsonParse(r.exam_points_json, []),
    commonMistakes: safeJsonParse(r.common_mistakes_json, [])
  })) : [];

  const bookmarkedFormulas = userUid ? db.prepare(`
    SELECT f.*, t.slug AS topic_slug, t.title AS topic_title, u.unit_number, u.roman_numeral
    FROM formulas f
    JOIN topics t ON t.id = f.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE (
      EXISTS (SELECT 1 FROM acc_bookmarks b WHERE b.user_uid = ? AND b.item_type = 'formula' AND b.item_id = f.id)
      OR EXISTS (SELECT 1 FROM acc_revision_items ri WHERE ri.user_uid = ? AND ri.item_type = 'formula' AND ri.item_id = f.id)
    ) ${topicClause('t.id')}
    ORDER BY u.unit_number, f.topic_id, f.order_index
  `).all(userUid, userUid, ...selectedTopicIds).map(f => ({
    id: f.id,
    title: f.title,
    formulaLatex: f.formula_latex,
    symbols: safeJsonParse(f.symbols_json, []),
    unitsNote: f.units_note,
    shortcutTip: f.shortcut_tip,
    isHighYield: Boolean(f.is_high_yield),
    topicId: f.topic_id,
    topicSlug: f.topic_slug,
    topicTitle: f.topic_title,
    unitNumber: f.unit_number,
    romanNumeral: f.roman_numeral
  })) : [];

  const highYieldFormulas = db.prepare(`
    SELECT f.*, t.slug AS topic_slug, t.title AS topic_title, u.unit_number, u.roman_numeral
    FROM formulas f
    JOIN topics t ON t.id = f.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE f.is_high_yield = 1 ${topicClause('t.id')}
    ORDER BY u.unit_number, f.topic_id, f.order_index
    LIMIT 120
  `).all(...selectedTopicIds).map(f => ({
    id: f.id,
    title: f.title,
    formulaLatex: f.formula_latex,
    symbols: safeJsonParse(f.symbols_json, []),
    unitsNote: f.units_note,
    shortcutTip: f.shortcut_tip,
    topicId: f.topic_id,
    topicSlug: f.topic_slug,
    topicTitle: f.topic_title,
    unitNumber: f.unit_number,
    romanNumeral: f.roman_numeral
  }));

  const incorrectPyqRows = userUid ? db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    LEFT JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE (
      SELECT ua.is_correct FROM acc_user_attempts ua
      WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id
      ORDER BY ua.id DESC LIMIT 1
    ) = 0
    ${topicClause('qtm.topic_id')}
    LIMIT 100
  `).all(userUid, ...selectedTopicIds) : [];

  const attemptedPyqRows = userUid ? db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    LEFT JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE EXISTS (
      SELECT 1 FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id
    )
    ${topicClause('qtm.topic_id')}
    LIMIT 100
  `).all(userUid, ...selectedTopicIds) : [];

  const allTopics = db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral
    FROM topics t JOIN units u ON u.id = t.unit_id
    ORDER BY u.unit_number, t.order_index
  `).all();

  const importantNotes = userUid ? db.prepare(`
    SELECT t.id AS topic_id, t.slug, t.title, u.unit_number, u.roman_numeral,
           te.quick_revision_notes, te.exam_points_json, te.common_mistakes_json
    FROM topics t
    JOIN units u ON u.id = t.unit_id
    JOIN topic_explanations te ON te.topic_id = t.id
    LEFT JOIN acc_user_progress up ON up.topic_id = t.id AND up.user_uid = ?
    WHERE (up.bookmarked = 1 OR up.needs_revision = 1 ${selectedTopicIds.length > 0 ? `OR t.id IN (${topicPlaceholders})` : ''})
    ${topicClause('t.id')}
    ORDER BY u.unit_number, t.order_index
  `).all(userUid, ...selectedTopicIds, ...selectedTopicIds).map(r => ({
    ...r,
    examPoints: safeJsonParse(r.exam_points_json, []),
    commonMistakes: safeJsonParse(r.common_mistakes_json, [])
  })) : [];

  sendJson(res, 200, {
    allTopics,
    selectedTopicIds,
    revisionTopics,
    bookmarkedFormulas,
    highYieldFormulas,
    importantNotes,
    incorrectPyqs: incorrectPyqRows.map(r => formatPyqRow(db, r, userUid)),
    attemptedPyqs: attemptedPyqRows.map(r => formatPyqRow(db, r, userUid))
  });
}

function handleMistakesList(db, userUid, res) {
  const incorrectPyqRows = db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    WHERE (
      SELECT ua.is_correct FROM acc_user_attempts ua
      WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id
      ORDER BY ua.id DESC LIMIT 1
    ) = 0
    LIMIT 150
  `).all(userUid).map(r => formatPyqRow(db, r, userUid));

  const incorrectPractice = db.prepare(`
    SELECT pr.*, u.unit_number, t.title AS topic_title,
           (SELECT ua.selected_option FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'practice' AND ua.question_id = pr.id ORDER BY ua.id DESC LIMIT 1) AS last_selected
    FROM practice_questions pr
    JOIN units u ON u.id = pr.unit_id
    JOIN topics t ON t.id = pr.topic_id
    WHERE (
      SELECT ua.is_correct FROM acc_user_attempts ua
      WHERE ua.user_uid = ? AND ua.question_kind = 'practice' AND ua.question_id = pr.id
      ORDER BY ua.id DESC LIMIT 1
    ) = 0
    LIMIT 100
  `).all(userUid, userUid).map(pr => ({
    id: pr.id,
    kind: 'practice',
    sourceLabel: 'Generated Practice',
    unitNumber: pr.unit_number,
    topicTitle: pr.topic_title,
    questionText: pr.question_text,
    options: { A: pr.option_a, B: pr.option_b, C: pr.option_c, D: pr.option_d },
    verifiedAnswer: pr.correct_option,
    explanation: pr.explanation,
    latestAttempt: { selected_option: pr.last_selected, is_correct: 0 }
  }));

  sendJson(res, 200, { mistakes: [...incorrectPyqRows, ...incorrectPractice] });
}

function buildQuestionRefsForMode(db, body, userUid = '') {
  const {
    mode,
    unitNumber,
    topicId,
    subtopicId,
    year,
    unitNumbers = [],
    count = 25,
    sourceMix = 'mixed', // 'pyq_only' | 'generated_only' | 'mixed' | 'yct_only' | 'all_with_yct' | 'extra_pyq_only' | 'all_pyq_combined' | 'all_with_extra_pyq' | 'all_with_yct_and_extra'
    paperSlug = '',
    matchScope = 'matched'
  } = body;

  const refs = [];
  const addRef = (kind, id, extra = {}) => {
    if (!refs.some(r => r.kind === kind && String(r.id) === String(id))) {
      refs.push({ kind, id, ...extra });
    }
  };

  if (mode === 'drive_pyq' && paperSlug) {
    const driveRefs = pickExtraPyqRefsForPaper({
      rootDir: ROOT_DIR,
      paperSlug: String(paperSlug),
      matchScope: ['matched', 'unmatched', 'all'].includes(matchScope) ? matchScope : 'all'
    });
    for (const dr of driveRefs) addRef('extra_pyq', dr.id);
    const scopeLabel =
      matchScope === 'matched'
        ? 'Matched'
        : matchScope === 'unmatched'
          ? 'Unmatched'
          : 'All Questions';
    return {
      title: `TNPSC Drive PYQ Paper (${paperSlug} · ${scopeLabel} · ${refs.length} Qs)`,
      durationSeconds: Math.max(15, refs.length) * 54,
      refs
    };
  }

  if (mode === 'full_mock') {
    const units = db.prepare(`SELECT id, unit_number, question_weightage FROM units ORDER BY unit_number`).all();
    for (const u of units) {
      const target = u.question_weightage;
      const unitStartLen = refs.length;
      const useExtra = ['extra_pyq_only', 'all_pyq_combined', 'all_with_extra_pyq', 'all_with_yct_and_extra'].includes(sourceMix);
      const useCore = !['generated_only', 'yct_only', 'extra_pyq_only'].includes(sourceMix);
      const useYct = ['all_with_yct', 'yct_only', 'all_with_yct_and_extra'].includes(sourceMix);
      const useGen = !['pyq_only', 'yct_only', 'extra_pyq_only', 'all_pyq_combined'].includes(sourceMix);

      const pyqTarget = !useCore
        ? 0
        : sourceMix === 'pyq_only'
          ? target
          : sourceMix === 'all_pyq_combined'
            ? Math.ceil(target * 0.4)
            : sourceMix === 'all_with_yct' || sourceMix === 'all_with_yct_and_extra'
              ? Math.ceil(target * 0.35)
              : sourceMix === 'all_with_extra_pyq'
                ? Math.ceil(target * 0.35)
                : Math.ceil(target * 0.7);
      if (pyqTarget > 0) {
        const pyqs = db.prepare(`
          SELECT DISTINCT pq.id
          FROM pyq_questions pq
          JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
          WHERE qtm.unit_id = ? AND qtm.is_primary = 1 AND pq.verified_answer IS NOT NULL
          ORDER BY RANDOM()
          LIMIT ?
        `).all(u.id, pyqTarget);
        for (const p of pyqs) {
          if (refs.length - unitStartLen >= target) break;
          addRef('pyq', p.id);
        }
      }

      if (useExtra && refs.length - unitStartLen < target) {
        const extraNeed =
          sourceMix === 'extra_pyq_only'
            ? target
            : sourceMix === 'all_pyq_combined'
              ? target - (refs.length - unitStartLen)
              : Math.max(1, Math.ceil(target * 0.35));
        const extraRefs = pickExtraPyqRefsForUnits({
          rootDir: ROOT_DIR,
          unitNumbers: [u.unit_number],
          targetCount: extraNeed,
          matchScope: 'matched'
        });
        for (const er of extraRefs) {
          if (refs.length - unitStartLen >= target) break;
          addRef('extra_pyq', er.id);
        }
      }

      if (useYct && refs.length - unitStartLen < target) {
        const yctNeed = sourceMix === 'yct_only' ? target : Math.max(0, Math.ceil(target * 0.3));
        const yctRefs = pickYctRefsForUnits({ rootDir: ROOT_DIR, unitNumbers: [u.unit_number], targetCount: yctNeed });
        for (const yr of yctRefs) {
          if (refs.length - unitStartLen >= target) break;
          addRef('yct', yr.id, { topicSlug: yr.topicSlug, unitNumber: yr.unitNumber });
        }
      }

      if (useGen && refs.length - unitStartLen < target) {
        const gen = db.prepare(`
          SELECT id FROM practice_questions WHERE unit_id = ? ORDER BY RANDOM() LIMIT ?
        `).all(u.id, target);
        for (const g of gen) {
          if (refs.length - unitStartLen >= target) break;
          addRef('practice', g.id);
        }
      }

      // Top up with remaining Core PYQs / Drive PYQs / YCT for this unit if still short of target
      if (useCore && refs.length - unitStartLen < target) {
        const extra = db.prepare(`
          SELECT DISTINCT pq.id FROM pyq_questions pq
          JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
          WHERE qtm.unit_id = ? AND pq.verified_answer IS NOT NULL
          ORDER BY RANDOM() LIMIT ?
        `).all(u.id, target);
        for (const p of extra) {
          if (refs.length - unitStartLen >= target) break;
          addRef('pyq', p.id);
        }
      }
      if (useExtra && refs.length - unitStartLen < target) {
        const moreExtra = pickExtraPyqRefsForUnits({
          rootDir: ROOT_DIR,
          unitNumbers: [u.unit_number],
          targetCount: target,
          matchScope: 'matched'
        });
        for (const er of moreExtra) {
          if (refs.length - unitStartLen >= target) break;
          addRef('extra_pyq', er.id);
        }
      }
      if (useYct && refs.length - unitStartLen < target) {
        const yctExtra = pickYctRefsForUnits({ rootDir: ROOT_DIR, unitNumbers: [u.unit_number], targetCount: target });
        for (const yr of yctExtra) {
          if (refs.length - unitStartLen >= target) break;
          addRef('yct', yr.id, { topicSlug: yr.topicSlug, unitNumber: yr.unitNumber });
        }
      }
    }
    return {
      title: `Full 200-Question AE Code 400 Mock Examination`,
      durationSeconds: 180 * 60,
      refs: refs.slice(0, 200)
    };
  }

  if (mode === 'year_pyq') {
    const yr = Number(year || 2024);
    const pyqs = db.prepare(`
      SELECT pq.id
      FROM pyq_questions pq
      JOIN pyq_sources ps ON ps.pyq_id = pq.id
      WHERE ps.exam_year = ?
      ORDER BY ps.question_number ASC
    `).all(yr);
    for (const p of pyqs) addRef('pyq', p.id);
    return {
      title: `TNPSC Code 400 — ${yr} Original PYQ Paper (${refs.length} Qs)`,
      durationSeconds: Math.max(15, refs.length) * 54,
      refs
    };
  }

  if (mode === 'incorrect') {
    const badPyqs = db.prepare(`
      SELECT DISTINCT pq.id FROM pyq_questions pq
      WHERE (SELECT ua.is_correct FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 0
      LIMIT ?
    `).all(userUid, count);
    for (const p of badPyqs) addRef('pyq', p.id);
    const badPrac = db.prepare(`
      SELECT DISTINCT pr.id FROM practice_questions pr
      WHERE (SELECT ua.is_correct FROM acc_user_attempts ua WHERE ua.user_uid = ? AND ua.question_kind = 'practice' AND ua.question_id = pr.id ORDER BY ua.id DESC LIMIT 1) = 0
      LIMIT ?
    `).all(userUid, Math.max(0, count - refs.length));
    for (const p of badPrac) addRef('practice', p.id);
    return {
      title: `Incorrect Questions Revision Test`,
      durationSeconds: Math.max(10, refs.length * 60),
      refs
    };
  }

  if (mode === 'bookmarked') {
    const bmPyqs = db.prepare(`SELECT item_id AS id FROM acc_bookmarks WHERE user_uid = ? AND item_type = 'pyq' LIMIT ?`).all(userUid, count);
    for (const p of bmPyqs) addRef('pyq', p.id);
    const bmPrac = db.prepare(`SELECT item_id AS id FROM acc_bookmarks WHERE user_uid = ? AND item_type = 'practice' LIMIT ?`).all(userUid, Math.max(0, count - refs.length));
    for (const p of bmPrac) addRef('practice', p.id);
    return {
      title: `Bookmarked Questions Practice Test`,
      durationSeconds: Math.max(10, refs.length * 60),
      refs
    };
  }

  // topic, subtopic, unit, or mixed
  const targetCount = Math.min(200, Math.max(5, Number(count || 20)));
  let pyqSql = `SELECT DISTINCT pq.id FROM pyq_questions pq JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id WHERE pq.verified_answer IS NOT NULL`;
  let pracSql = `SELECT id FROM practice_questions WHERE 1=1`;
  const pyqParams = [];
  const pracParams = [];

  if (mode === 'topic' && topicId) {
    pyqSql += ` AND qtm.topic_id = ?`;
    pracSql += ` AND topic_id = ?`;
    pyqParams.push(Number(topicId));
    pracParams.push(Number(topicId));
  } else if (mode === 'subtopic' && subtopicId) {
    pyqSql += ` AND qtm.subtopic_id = ?`;
    pracSql += ` AND subtopic_id = ?`;
    pyqParams.push(Number(subtopicId));
    pracParams.push(Number(subtopicId));
    // Fallback to parent topic if subtopic has few items
  } else if (mode === 'unit' && unitNumber) {
    const u = db.prepare(`SELECT id FROM units WHERE unit_number = ?`).get(Number(unitNumber));
    if (u) {
      pyqSql += ` AND qtm.unit_id = ?`;
      pracSql += ` AND unit_id = ?`;
      pyqParams.push(u.id);
      pracParams.push(u.id);
    }
  } else if (mode === 'mixed' && Array.isArray(unitNumbers) && unitNumbers.length > 0) {
    const ids = db.prepare(`SELECT id FROM units WHERE unit_number IN (${unitNumbers.map(() => '?').join(',')})`).all(...unitNumbers.map(Number)).map(r => r.id);
    if (ids.length > 0) {
      pyqSql += ` AND qtm.unit_id IN (${ids.join(',')})`;
      pracSql += ` AND unit_id IN (${ids.join(',')})`;
    }
  }

  const selectedUnitNums =
    mode === 'unit' && unitNumber
      ? [Number(unitNumber)]
      : mode === 'mixed' && Array.isArray(unitNumbers) && unitNumbers.length > 0
        ? unitNumbers.map(Number)
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  if (sourceMix === 'yct_only') {
    const yctRefs = pickYctRefsForUnits({ rootDir: ROOT_DIR, unitNumbers: selectedUnitNums, targetCount });
    for (const yr of yctRefs) addRef('yct', yr.id, { topicSlug: yr.topicSlug, unitNumber: yr.unitNumber });
  } else if (sourceMix === 'extra_pyq_only') {
    const extraRefs = pickExtraPyqRefsForUnits({
      rootDir: ROOT_DIR,
      unitNumbers: selectedUnitNums,
      targetCount,
      matchScope: ['matched', 'unmatched', 'all'].includes(matchScope) ? matchScope : 'matched'
    });
    for (const er of extraRefs) addRef('extra_pyq', er.id);
  } else {
    const useExtra = ['all_pyq_combined', 'all_with_extra_pyq', 'all_with_yct_and_extra'].includes(sourceMix);
    const useYct = ['all_with_yct', 'all_with_yct_and_extra'].includes(sourceMix);
    const useGen = !['pyq_only', 'all_pyq_combined'].includes(sourceMix);

    if (sourceMix !== 'generated_only') {
      const pyqCap =
        sourceMix === 'all_pyq_combined'
          ? Math.ceil(targetCount * 0.4)
          : sourceMix === 'all_with_extra_pyq'
            ? Math.ceil(targetCount * 0.35)
            : sourceMix === 'all_with_yct' || sourceMix === 'all_with_yct_and_extra'
              ? Math.ceil(targetCount * 0.35)
              : targetCount;
      const pyqs = db.prepare(`${pyqSql} ORDER BY RANDOM() LIMIT ?`).all(...pyqParams, pyqCap);
      for (const p of pyqs) addRef('pyq', p.id);
    }
    if (useExtra && refs.length < targetCount) {
      const extraNeed =
        sourceMix === 'all_pyq_combined'
          ? targetCount - refs.length
          : Math.max(1, Math.ceil(targetCount * 0.35));
      const extraRefs = pickExtraPyqRefsForUnits({
        rootDir: ROOT_DIR,
        unitNumbers: selectedUnitNums,
        targetCount: extraNeed,
        matchScope: 'matched'
      });
      for (const er of extraRefs) {
        if (refs.length >= targetCount) break;
        addRef('extra_pyq', er.id);
      }
    }
    if (useYct && refs.length < targetCount) {
      const yctNeed = Math.max(1, Math.ceil(targetCount * 0.3));
      const yctRefs = pickYctRefsForUnits({ rootDir: ROOT_DIR, unitNumbers: selectedUnitNums, targetCount: yctNeed });
      for (const yr of yctRefs) {
        if (refs.length >= targetCount) break;
        addRef('yct', yr.id, { topicSlug: yr.topicSlug, unitNumber: yr.unitNumber });
      }
    }
    if (useGen && refs.length < targetCount) {
      const gen = db.prepare(`${pracSql} ORDER BY RANDOM() LIMIT ?`).all(...pracParams, targetCount - refs.length);
      for (const g of gen) addRef('practice', g.id);
    }
    if (useExtra && refs.length < targetCount) {
      const extraTop = pickExtraPyqRefsForUnits({
        rootDir: ROOT_DIR,
        unitNumbers: selectedUnitNums,
        targetCount: targetCount - refs.length,
        matchScope: 'matched'
      });
      for (const er of extraTop) addRef('extra_pyq', er.id);
    }
    if (useYct && refs.length < targetCount) {
      const yctTop = pickYctRefsForUnits({ rootDir: ROOT_DIR, unitNumbers: selectedUnitNums, targetCount: targetCount - refs.length });
      for (const yr of yctTop) addRef('yct', yr.id, { topicSlug: yr.topicSlug, unitNumber: yr.unitNumber });
    }
  }
  if (mode === 'subtopic' && subtopicId && refs.length < 5) {
    const st = db.prepare(`SELECT topic_id FROM subtopics WHERE id = ?`).get(Number(subtopicId));
    if (st) {
      const extraPyq = db.prepare(`SELECT DISTINCT pyq_id AS id FROM question_topic_mapping WHERE topic_id = ? ORDER BY RANDOM() LIMIT ?`).all(st.topic_id, targetCount - refs.length);
      for (const p of extraPyq) addRef('pyq', p.id);
      if (refs.length < targetCount) {
        const extraGen = db.prepare(`SELECT id FROM practice_questions WHERE topic_id = ? ORDER BY RANDOM() LIMIT ?`).all(st.topic_id, targetCount - refs.length);
        for (const g of extraGen) addRef('practice', g.id);
      }
    }
  }

  const labelMap = {
    topic: 'Topic-Wise Practice Test',
    subtopic: 'Subtopic-Wise Practice Test',
    unit: `Unit ${unitNumber} Practice Test`,
    mixed: 'Mixed-Unit Practice Test'
  };

  return {
    title: labelMap[mode] || 'Practice Test',
    durationSeconds: Math.max(10, refs.length) * 60,
    refs
  };
}

function hydrateQuestionForExam(db, ref, includeSolutions) {
  if (ref.kind === 'yct') {
    return hydrateYctQuestion(ROOT_DIR, ref, includeSolutions);
  }
  if (ref.kind === 'extra_pyq') {
    return hydrateExtraPyqQuestion(ROOT_DIR, ref, includeSolutions);
  }
  if (ref.kind === 'pyq') {
    const q = db.prepare(`SELECT * FROM pyq_questions WHERE id = ?`).get(ref.id);
    if (!q) return null;
    const options = db.prepare(`SELECT option_key, option_text FROM pyq_options WHERE pyq_id = ? ORDER BY option_key`).all(q.id);
    const sources = db.prepare(`SELECT exam_year, question_number, pdf_page FROM pyq_sources WHERE pyq_id = ?`).all(q.id);
    const mappings = db.prepare(`
      SELECT m.unit_id, u.unit_number, u.roman_numeral, m.topic_id, t.title AS topic_title
      FROM question_topic_mapping m
      JOIN units u ON u.id = m.unit_id
      JOIN topics t ON t.id = m.topic_id
      WHERE m.pyq_id = ?
    `).all(q.id);
    const optMap = {};
    for (const o of options) optMap[o.option_key] = o.option_text;
    const base = {
      key: `pyq-${q.id}`,
      kind: 'pyq',
      id: q.id,
      sourceLabel: 'Official PYQ',
      questionText: q.question_text,
      hasDiagram: Boolean(q.has_diagram),
      diagramDescription: q.diagram_description || '',
      diagramImagePath: q.diagram_image_path || '',
      options: optMap,
      sources,
      mappings
    };
    if (includeSolutions) {
      base.correctOption = q.verified_answer;
      base.verificationStatus = q.verification_status;
      base.explanation = q.explanation;
    }
    return base;
  } else {
    const q = db.prepare(`
      SELECT pq.*, u.unit_number, u.roman_numeral, t.title AS topic_title
      FROM practice_questions pq
      JOIN units u ON u.id = pq.unit_id
      JOIN topics t ON t.id = pq.topic_id
      WHERE pq.id = ?
    `).get(ref.id);
    if (!q) return null;
    const base = {
      key: `practice-${q.id}`,
      kind: 'practice',
      id: q.id,
      sourceLabel: 'Generated Syllabus Practice (New)',
      questionText: q.question_text,
      hasDiagram: false,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      sources: [],
      mappings: [{
        unit_id: q.unit_id,
        unit_number: q.unit_number,
        roman_numeral: q.roman_numeral,
        topic_id: q.topic_id,
        topic_title: q.topic_title
      }]
    };
    if (includeSolutions) {
      base.correctOption = q.correct_option;
      base.verificationStatus = 'generated';
      base.explanation = q.explanation;
    }
    return base;
  }
}

function handleCreatePracticeExam(db, userUid, body, res) {
  const { title, durationSeconds, refs } = buildQuestionRefsForMode(db, body, userUid);
  if (refs.length === 0) {
    return sendJson(res, 400, { error: 'No matching questions found for this practice configuration.' });
  }

  const allowedNeg = [0, 0.25, 0.33];
  const rawNeg = Number(body.negativeMarking || 0);
  const negativeMarking = allowedNeg.includes(rawNeg) ? rawNeg : 0;

  const testInsert = db.prepare(`
    INSERT INTO acc_mock_tests (user_uid, title, mode, config_json, question_refs_json, total_questions, duration_seconds, negative_marking)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userUid, title, body.mode || 'mixed', JSON.stringify(body), JSON.stringify(refs), refs.length, durationSeconds, negativeMarking);

  const mockTestId = Number(testInsert.lastInsertRowid);
  const attemptInsert = db.prepare(`
    INSERT INTO acc_mock_test_attempts (user_uid, mock_test_id, status, remaining_seconds, answers_json, review_flags_json)
    VALUES (?, ?, 'in_progress', ?, '{}', '{}')
  `).run(userUid, mockTestId, durationSeconds);

  sendJson(res, 200, {
    attemptId: Number(attemptInsert.lastInsertRowid),
    mockTestId,
    title,
    totalQuestions: refs.length,
    durationSeconds,
    negativeMarking
  });
}

function handleGetAttempt(db, attemptId, userUid, res) {
  const row = db.prepare(`
    SELECT mta.*, mt.title, mt.mode, mt.question_refs_json, mt.total_questions, mt.duration_seconds, mt.negative_marking
    FROM acc_mock_test_attempts mta
    JOIN acc_mock_tests mt ON mt.id = mta.mock_test_id
    WHERE mta.id = ? AND mta.user_uid = ?
  `).get(attemptId, userUid);
  if (!row) return sendJson(res, 404, { error: 'Exam attempt not found' });

  const refs = safeJsonParse(row.question_refs_json, []);
  const includeSolutions = row.status === 'submitted';
  const questions = refs.map(r => hydrateQuestionForExam(db, r, includeSolutions)).filter(Boolean);

  sendJson(res, 200, {
    attempt: {
      id: row.id,
      mockTestId: row.mock_test_id,
      title: row.title,
      mode: row.mode,
      status: row.status,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      totalQuestions: row.total_questions,
      durationSeconds: row.duration_seconds,
      negativeMarking: Number(row.negative_marking || 0),
      timeTakenSeconds: row.time_taken_seconds,
      remainingSeconds: row.remaining_seconds,
      currentIndex: row.current_index,
      answers: safeJsonParse(row.answers_json, {}),
      reviewFlags: safeJsonParse(row.review_flags_json, {}),
      questionTimes: safeJsonParse(row.question_times_json, {}),
      score: row.score,
      negativePenalty: Number(row.negative_penalty || 0),
      correctCount: row.correct_count,
      incorrectCount: row.incorrect_count,
      unansweredCount: row.unanswered_count,
      accuracyPct: row.accuracy_pct,
      unitBreakdown: safeJsonParse(row.unit_breakdown_json, []),
      weakTopics: safeJsonParse(row.weak_topics_json, [])
    },
    questions
  });
}

function handlePatchAttempt(db, attemptId, userUid, body, res) {
  const row = db.prepare(`SELECT id, status FROM acc_mock_test_attempts WHERE id = ? AND user_uid = ?`).get(attemptId, userUid);
  if (!row) return sendJson(res, 404, { error: 'Exam attempt not found' });
  if (row.status === 'submitted') return sendJson(res, 400, { error: 'Attempt already submitted' });

  db.prepare(`
    UPDATE acc_mock_test_attempts
    SET answers_json = COALESCE(?, answers_json),
        review_flags_json = COALESCE(?, review_flags_json),
        question_times_json = COALESCE(?, question_times_json),
        current_index = COALESCE(?, current_index),
        remaining_seconds = COALESCE(?, remaining_seconds),
        time_taken_seconds = COALESCE(?, time_taken_seconds)
    WHERE id = ? AND user_uid = ?
  `).run(
    body.answers ? JSON.stringify(body.answers) : null,
    body.reviewFlags ? JSON.stringify(body.reviewFlags) : null,
    body.questionTimes ? JSON.stringify(body.questionTimes) : null,
    body.currentIndex !== undefined ? Number(body.currentIndex) : null,
    body.remainingSeconds !== undefined ? Number(body.remainingSeconds) : null,
    body.timeTakenSeconds !== undefined ? Number(body.timeTakenSeconds) : null,
    attemptId,
    userUid
  );
  sendJson(res, 200, { ok: true });
}

function handleSubmitAttempt(db, attemptId, userUid, body, res) {
  const row = db.prepare(`
    SELECT mta.*, mt.mode, mt.question_refs_json, mt.duration_seconds, mt.negative_marking
    FROM acc_mock_test_attempts mta
    JOIN acc_mock_tests mt ON mt.id = mta.mock_test_id
    WHERE mta.id = ? AND mta.user_uid = ?
  `).get(attemptId, userUid);
  if (!row) return sendJson(res, 404, { error: 'Exam attempt not found' });
  if (row.status === 'submitted') return handleGetAttempt(db, attemptId, userUid, res);

  const answers = body.answers || safeJsonParse(row.answers_json, {});
  const reviewFlags = body.reviewFlags || safeJsonParse(row.review_flags_json, {});
  const questionTimes = body.questionTimes || safeJsonParse(row.question_times_json, {});
  const timeTakenSeconds = Number(body.timeTakenSeconds ?? Math.max(0, row.duration_seconds - (body.remainingSeconds ?? row.remaining_seconds)));

  const refs = safeJsonParse(row.question_refs_json, []);
  const questions = refs.map(r => hydrateQuestionForExam(db, r, true)).filter(Boolean);

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const unitStats = new Map();
  const topicStats = new Map();

  for (const q of questions) {
    const selected = answers[q.key];
    const qTime = Math.max(0, Number(questionTimes[q.key] || 0));
    const primaryMap = q.mappings?.[0];
    const unitKey = primaryMap ? `${primaryMap.roman_numeral}:${primaryMap.unit_number}:${primaryMap.unit_id}` : '0:0:0';
    if (!unitStats.has(unitKey) && primaryMap) {
      unitStats.set(unitKey, {
        unitId: primaryMap.unit_id,
        unitNumber: primaryMap.unit_number,
        romanNumeral: primaryMap.roman_numeral,
        total: 0, correct: 0, incorrect: 0, unanswered: 0, totalTimeSec: 0
      });
    }
    const uStat = unitStats.get(unitKey);
    if (uStat) {
      uStat.total += 1;
      uStat.totalTimeSec += qTime;
    }

    if (primaryMap) {
      if (!topicStats.has(primaryMap.topic_id)) {
        topicStats.set(primaryMap.topic_id, {
          topicId: primaryMap.topic_id,
          topicTitle: primaryMap.topic_title,
          unitNumber: primaryMap.unit_number,
          total: 0, correct: 0, incorrect: 0
        });
      }
      topicStats.get(primaryMap.topic_id).total += 1;
    }

    if (!selected || selected === 'E') {
      unansweredCount += 1;
      if (uStat) uStat.unanswered += 1;
      continue;
    }

    const isCorrect = q.correctOption && selected === q.correctOption ? 1 : 0;
    if (isCorrect) {
      correctCount += 1;
      if (uStat) uStat.correct += 1;
      if (primaryMap) topicStats.get(primaryMap.topic_id).correct += 1;
    } else {
      incorrectCount += 1;
      if (uStat) uStat.incorrect += 1;
      if (primaryMap) topicStats.get(primaryMap.topic_id).incorrect += 1;
    }

    if (q.kind === 'pyq' || q.kind === 'practice') {
      db.prepare(`
        INSERT INTO acc_user_attempts (user_uid, question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode, mock_attempt_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userUid, q.kind, q.id, selected, isCorrect, qTime, row.mode, attemptId);
    }
  }

  const negRate = Number(row.negative_marking || 0);
  const negativePenalty = Math.round(incorrectCount * negRate * 100) / 100;
  const netScore = Math.max(0, Math.round((correctCount - negativePenalty) * 100) / 100);
  const answeredTotal = correctCount + incorrectCount;
  const accuracyPct = answeredTotal > 0 ? Math.round((correctCount / answeredTotal) * 1000) / 10 : 0;
  const unitBreakdown = Array.from(unitStats.values())
    .map(u => {
      const avgSec = u.total > 0 ? Math.round(u.totalTimeSec / u.total) : 0;
      const uAns = u.correct + u.incorrect;
      const uAcc = uAns > 0 ? (u.correct / uAns) * 100 : 0;
      const speedStatus = uAns === 0 ? 'Unattempted' : avgSec <= 54 && uAcc >= 70 ? 'Fast & Accurate' : avgSec > 54 && uAcc < 60 ? 'Slow & Wrong' : avgSec > 54 ? 'Slow Pace' : uAcc < 60 ? 'Needs Accuracy' : 'Balanced';
      return { ...u, avgTimeSec: avgSec, speedStatus };
    })
    .sort((a, b) => a.unitNumber - b.unitNumber);
  const weakTopics = Array.from(topicStats.values())
    .filter(t => t.incorrect > 0)
    .sort((a, b) => (b.incorrect / b.total) - (a.incorrect / a.total))
    .slice(0, 8);

  const nowIso = new Date().toISOString();
  db.prepare(`
    UPDATE acc_mock_test_attempts
    SET status = 'submitted',
        submitted_at = ?,
        time_taken_seconds = ?,
        remaining_seconds = 0,
        answers_json = ?,
        review_flags_json = ?,
        question_times_json = ?,
        score = ?,
        negative_penalty = ?,
        correct_count = ?,
        incorrect_count = ?,
        unanswered_count = ?,
        accuracy_pct = ?,
        unit_breakdown_json = ?,
        weak_topics_json = ?
    WHERE id = ? AND user_uid = ?
  `).run(
    nowIso,
    timeTakenSeconds,
    JSON.stringify(answers),
    JSON.stringify(reviewFlags),
    JSON.stringify(questionTimes),
    netScore,
    negativePenalty,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracyPct,
    JSON.stringify(unitBreakdown),
    JSON.stringify(weakTopics),
    attemptId,
    userUid
  );

  recordDailyActivity(db, userUid, {
    questionsDelta: answeredTotal,
    correctDelta: correctCount,
    secondsDelta: timeTakenSeconds
  });

  return handleGetAttempt(db, attemptId, userUid, res);
}

function serveStaticFile(reqPath, res) {
  const cleanPath = decodeURIComponent(reqPath.split('?')[0]);
  const isStaticAssetPath =
    cleanPath.startsWith('/diagrams/') ||
    cleanPath.startsWith('/assets/') ||
    cleanPath.startsWith('/data/') ||
    cleanPath.startsWith('/pdfjs/');

  if (isStaticAssetPath) {
    const publicFile = path.join(PUBLIC_DIR, cleanPath.replace(/^\//, ''));
    if (publicFile.startsWith(PUBLIC_DIR) && fs.existsSync(publicFile) && fs.statSync(publicFile).isFile()) {
      const ext = path.extname(publicFile).toLowerCase();
      const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
      if (cleanPath === '/data/tnpsc-extra-pyqs.json' || cleanPath === '/data/bundle.json') {
        headers['Cache-Control'] = 'no-cache';
      }
      res.writeHead(200, headers);
      fs.createReadStream(publicFile).pipe(res);
      return true;
    }
  }

  if (fs.existsSync(DIST_DIR)) {
    let target = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\//, ''));
    const existsInDist = target.startsWith(DIST_DIR) && fs.existsSync(target) && !fs.statSync(target).isDirectory();
    if (!existsInDist) {
      // Never serve index.html for missing /data/, /pdfjs/, /assets/, /diagrams/, or explicit asset extensions
      if (isStaticAssetPath || /\.[a-z0-9]{1,8}$/i.test(cleanPath)) {
        return false;
      }
      target = path.join(DIST_DIR, 'index.html');
    }
    if (fs.existsSync(target)) {
      const ext = path.extname(target).toLowerCase();
      const base = path.basename(target);
      const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
      if (base === 'sw.js' || base === 'registerSW.js' || base === 'manifest.webmanifest' || base === 'index.html') {
        headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
      } else if (cleanPath === '/data/tnpsc-extra-pyqs.json' || cleanPath === '/data/bundle.json') {
        headers['Cache-Control'] = 'no-cache';
      }
      res.writeHead(200, headers);
      fs.createReadStream(target).pipe(res);
      return true;
    }
  }
  return false;
}

const db = initSchema(getDb());
try {
  db.exec(`ALTER TABLE acc_mock_test_attempts ADD COLUMN question_times_json TEXT NOT NULL DEFAULT '{}'`);
} catch {
  // column already exists
}
const existingUnits = db.prepare('SELECT COUNT(*) AS cnt FROM units').get().cnt;
if (existingUnits === 0) {
  console.log('Database empty — seeding TNPSC AE EEE syllabus, content, and PYQs...');
  execFileSync(process.execPath, [path.join(ROOT_DIR, 'db', 'init_db.js')], { stdio: 'inherit' });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = urlObj.pathname;

    if (pathname.startsWith('/api/')) {
      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, tts: isTtsConfigured(), teacher: isTeacherConfigured() });
      }
      if (req.method === 'GET' && pathname === '/api/explain/status') {
        return sendJson(res, 200, { available: isTeacherConfigured(), model: 'gemini-3.5-flash-lite' });
      }
      if (req.method === 'GET' && pathname === '/api/yct/status') {
        return sendJson(res, 200, { pdfs: getYctPdfStatus(ROOT_DIR) });
      }
      if (pathname === '/api/account-backup' && (req.method === 'GET' || req.method === 'PUT')) {
        try {
          const verifiedUser = await verifyFirebaseIdToken({
            rootDir: ROOT_DIR,
            authHeader: req.headers.authorization || ''
          });
          if (req.method === 'GET') {
            const backup = getAccountBackup({ rootDir: ROOT_DIR, uid: verifiedUser.uid });
            return sendJson(res, 200, {
              ok: true,
              user: verifiedUser,
              backup
            });
          }
          const body = await readJsonBody(req);
          const result = saveAccountBackup({
            rootDir: ROOT_DIR,
            user: verifiedUser,
            snapshot: body?.snapshot
          });
          return sendJson(res, 200, result);
        } catch (err) {
          const status = Number(err?.statusCode || 500);
          return sendJson(res, status >= 400 && status < 600 ? status : 500, {
            error: err?.message || 'Account backup request failed.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/yct/page') {
        try {
          const result = await renderYctPage({
            rootDir: ROOT_DIR,
            vol: urlObj.searchParams.get('vol') || 'Vol-I',
            page: urlObj.searchParams.get('page')
          });
          res.writeHead(200, {
            'Content-Type': result.contentType || 'image/jpeg',
            'Content-Length': result.buffer.length,
            'Cache-Control': 'public, max-age=604800',
            'X-YCT-Cached': result.cached ? '1' : '0'
          });
          res.end(result.buffer);
          return;
        } catch (err) {
          const status = Number(err?.statusCode || 500);
          return sendJson(res, status >= 400 && status < 600 ? status : 500, {
            error: err?.message || 'Failed to render exact YCT PDF page.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/yct/crop') {
        try {
          const result = await renderYctCrop({
            rootDir: ROOT_DIR,
            vol: urlObj.searchParams.get('vol') || 'Vol-I',
            page: urlObj.searchParams.get('page'),
            yctNumber: urlObj.searchParams.get('yct'),
            part: urlObj.searchParams.get('part') || 'question'
          });
          res.writeHead(200, {
            'Content-Type': result.contentType || 'image/jpeg',
            'Content-Length': result.buffer.length,
            'Cache-Control': 'public, max-age=604800',
            'X-YCT-Cached': result.cached ? '1' : '0',
            'X-YCT-Fallback': result.fallbackFullPage ? '1' : '0'
          });
          res.end(result.buffer);
          return;
        } catch (err) {
          const status = Number(err?.statusCode || 500);
          return sendJson(res, status >= 400 && status < 600 ? status : 500, {
            error: err?.message || 'Failed to crop YCT question/answer.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/pyq/papers') {
        return sendJson(res, 200, { papers: listPyqPapersStatus(ROOT_DIR) });
      }
      if (req.method === 'GET' && pathname === '/api/pyq/extra') {
        const extraPath = path.join(PUBLIC_DIR, 'data', 'tnpsc-extra-pyqs.json');
        if (!fs.existsSync(extraPath)) {
          return sendJson(res, 200, { generatedAt: null, papers: [], questions: [] });
        }
        try {
          const data = fs.readFileSync(extraPath, 'utf8');
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(data);
          return;
        } catch (err) {
          return sendJson(res, 500, { error: err?.message || 'Failed to read extra PYQ bank.' });
        }
      }
      if (req.method === 'GET' && pathname === '/api/pyq/page') {
        try {
          const result = await renderPyqPage({
            rootDir: ROOT_DIR,
            paper: urlObj.searchParams.get('paper') || urlObj.searchParams.get('year') || 'sub-400-2024',
            page: urlObj.searchParams.get('page')
          });
          res.writeHead(200, {
            'Content-Type': result.contentType || 'image/jpeg',
            'Content-Length': result.buffer.length,
            'Cache-Control': 'public, max-age=604800',
            'X-PYQ-Cached': result.cached ? '1' : '0',
            'X-PYQ-Pages': String(result.numPages || '')
          });
          res.end(result.buffer);
          return;
        } catch (err) {
          const status = Number(err?.statusCode || 500);
          return sendJson(res, status >= 400 && status < 600 ? status : 500, {
            error: err?.message || 'Failed to render original PYQ PDF page.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/pyq/crop') {
        try {
          const result = await renderPyqCrop({
            rootDir: ROOT_DIR,
            paper: urlObj.searchParams.get('paper') || urlObj.searchParams.get('year') || 'sub-400-2024',
            page: urlObj.searchParams.get('page'),
            q: urlObj.searchParams.get('q'),
            y0: urlObj.searchParams.get('y0'),
            y1: urlObj.searchParams.get('y1')
          });
          res.writeHead(200, {
            'Content-Type': result.contentType || 'image/jpeg',
            'Content-Length': result.buffer.length,
            'Cache-Control': 'public, max-age=604800',
            'X-PYQ-Cached': result.cached ? '1' : '0',
            'X-PYQ-Pages': String(result.numPages || '')
          });
          res.end(result.buffer);
          return;
        } catch (err) {
          const status = Number(err?.statusCode || 500);
          return sendJson(res, status >= 400 && status < 600 ? status : 500, {
            error: err?.message || 'Failed to crop original PYQ question.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/explain/saved') {
        try {
          const result = getSavedTeacherExplanation({
            questionId: urlObj.searchParams.get('questionId') || '',
            question: urlObj.searchParams.get('question') || '',
            language: normalizeTeacherLanguage(urlObj.searchParams.get('language'))
          });
          return sendJson(res, 200, result);
        } catch (err) {
          return sendJson(res, 500, {
            found: false,
            error: err?.message || 'Failed to read saved teacher explanation.'
          });
        }
      }
      if (req.method === 'POST' && pathname === '/api/explain') {
        const body = await readJsonBody(req);
        try {
          const result = await explainQuestionDeeply({
            rootDir: ROOT_DIR,
            questionId: body?.questionId,
            question: body?.question,
            options: body?.options,
            correctKey: body?.correctKey,
            shortExplanation: body?.shortExplanation,
            unitTitle: body?.unitTitle,
            topicTitle: body?.topicTitle,
            subtopic: body?.subtopic,
            chapter: body?.chapter,
            bookPart: body?.bookPart,
            language: normalizeTeacherLanguage(body?.language),
            forceRefresh: Boolean(body?.forceRefresh)
          });
          return sendJson(res, 200, result);
        } catch (err) {
          const status = Number(err?.statusCode || err?.status || 502);
          return sendJson(res, status >= 400 && status < 600 ? status : 502, {
            error: err?.message || 'Failed to generate teacher explanation.'
          });
        }
      }
      if (req.method === 'POST' && pathname === '/api/explain/doubt') {
        const body = await readJsonBody(req);
        try {
          const result = await askTeacherDoubt({
            explanationKey: body?.explanationKey || '',
            questionId: body?.questionId || '',
            question: body?.question || '',
            options: body?.options || {},
            correctKey: body?.correctKey || '',
            language: normalizeTeacherLanguage(body?.language),
            doubt: body?.doubt || '',
            previousOriginReason: body?.previousOriginReason || '',
            previousFormula: body?.previousFormula || '',
            priorDoubts: Array.isArray(body?.priorDoubts) ? body.priorDoubts : []
          });
          return sendJson(res, 200, result);
        } catch (err) {
          const status = Number(err?.statusCode || err?.status || 502);
          return sendJson(res, status >= 400 && status < 600 ? status : 502, {
            error: err?.message || 'Failed to answer follow-up doubt.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/explain/expected/saved') {
        try {
          const result = getSavedExpectedQuestions({
            questionId: urlObj.searchParams.get('questionId') || '',
            question: urlObj.searchParams.get('question') || '',
            language: normalizeTeacherLanguage(urlObj.searchParams.get('language'))
          });
          return sendJson(res, 200, result);
        } catch (err) {
          return sendJson(res, 500, {
            found: false,
            error: err?.message || 'Failed to read saved expected questions.'
          });
        }
      }
      if (req.method === 'POST' && pathname === '/api/explain/expected') {
        const body = await readJsonBody(req);
        try {
          const result = await getOrGenerateExpectedQuestions({
            questionId: body?.questionId || '',
            question: body?.question || '',
            options: body?.options || {},
            correctKey: body?.correctKey || '',
            shortExplanation: body?.shortExplanation || '',
            unitTitle: body?.unitTitle || '',
            topicTitle: body?.topicTitle || '',
            language: normalizeTeacherLanguage(body?.language),
            forceRefresh: Boolean(body?.forceRefresh)
          });
          return sendJson(res, 200, result);
        } catch (err) {
          const status = Number(err?.statusCode || err?.status || 502);
          return sendJson(res, status >= 400 && status < 600 ? status : 502, {
            error: err?.message || 'Failed to generate expected questions.'
          });
        }
      }
      if (req.method === 'GET' && pathname === '/api/tts/status') {
        return sendJson(res, 200, { available: isTtsConfigured(), provider: 'gemini-3.8-flash-lite-tts' });
      }
      if (req.method === 'POST' && pathname === '/api/tts') {
        const body = await readJsonBody(req);
        try {
          const result = await synthesizeSpeechWav({
            rootDir: ROOT_DIR,
            text: body?.text,
            language: body?.language || 'tamil',
            voice: body?.voice || 'Fenrir'
          });
          res.writeHead(200, {
            'Content-Type': result.mimeType || 'audio/wav',
            'Content-Length': result.wavBuffer.length,
            'Cache-Control': 'public, max-age=86400',
            'X-TTS-Cached': result.cached ? '1' : '0'
          });
          res.end(result.wavBuffer);
          return;
        } catch (ttsErr) {
          const status = ttsErr.statusCode || 502;
          return sendJson(res, status, { error: ttsErr.message || 'TTS generation failed' });
        }
      }
      if (req.method === 'GET' && pathname === '/api/syllabus-state') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        return sendJson(res, 200, { state: exportSyllabusStateForUser(db, uid) });
      }
      if (req.method === 'POST' && pathname === '/api/syllabus-state/sync') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        const incoming = body?.state && typeof body.state === 'object' ? body.state : null;
        if (incoming) {
          mergeSyllabusStateIntoUserDb(db, uid, incoming);
        }
        return sendJson(res, 200, { state: exportSyllabusStateForUser(db, uid, incoming) });
      }
      if (req.method === 'GET' && pathname === '/api/dashboard') {
        const uid = await resolveOptionalUid(req);
        return handleDashboard(db, uid, res);
      }
      if (req.method === 'GET' && pathname === '/api/units') {
        const uid = await resolveOptionalUid(req);
        return sendJson(res, 200, { units: getUnitSummaries(db, uid) });
      }
      const unitMatch = pathname.match(/^\/api\/units\/(\d+)$/);
      if (req.method === 'GET' && unitMatch) {
        const uid = await resolveOptionalUid(req);
        return handleUnitDetail(db, Number(unitMatch[1]), urlObj, uid, res);
      }
      const topicProgressMatch = pathname.match(/^\/api\/topics\/([^/]+)\/progress$/);
      if (req.method === 'POST' && topicProgressMatch) {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleTopicProgressUpdate(db, decodeURIComponent(topicProgressMatch[1]), uid, body, res);
      }
      const topicPracticeMatch = pathname.match(/^\/api\/topics\/([^/]+)\/practice-set$/);
      if (req.method === 'POST' && topicPracticeMatch) {
        const uid = await resolveOptionalUid(req);
        const body = await readJsonBody(req);
        return handleTopicPracticeSet(db, decodeURIComponent(topicPracticeMatch[1]), uid, body, res);
      }
      const topicMatch = pathname.match(/^\/api\/topics\/([^/]+)$/);
      if (req.method === 'GET' && topicMatch) {
        const uid = await resolveOptionalUid(req);
        return handleTopicDetail(db, decodeURIComponent(topicMatch[1]), urlObj, uid, res);
      }
      if (req.method === 'GET' && pathname === '/api/pyqs') {
        const uid = await resolveOptionalUid(req);
        return handlePyqBank(db, urlObj, uid, res);
      }
      if (req.method === 'GET' && pathname === '/api/topics-index') {
        const rows = db.prepare(`
          SELECT t.id, t.slug, t.title, t.unit_id, u.unit_number, u.roman_numeral, u.title AS unit_title
          FROM topics t JOIN units u ON u.id = t.unit_id
          ORDER BY u.unit_number, t.order_index
        `).all();
        const subtopics = db.prepare(`SELECT id, topic_id, title FROM subtopics ORDER BY topic_id, order_index`).all();
        return sendJson(res, 200, { topics: rows, subtopics });
      }
      if (req.method === 'POST' && pathname === '/api/attempts') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleSingleAttempt(db, uid, body, res);
      }
      if (req.method === 'POST' && pathname === '/api/bookmarks/toggle') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleToggleBookmark(db, uid, body, res);
      }
      if (req.method === 'POST' && pathname === '/api/revision/toggle') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleToggleRevision(db, uid, body, res);
      }
      if (req.method === 'GET' && pathname === '/api/revision') {
        const uid = await resolveOptionalUid(req);
        return handleRevisionCenter(db, urlObj, uid, res);
      }
      if (req.method === 'GET' && pathname === '/api/mistakes') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        return handleMistakesList(db, uid, res);
      }
      if (req.method === 'POST' && pathname === '/api/practice/create') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleCreatePracticeExam(db, uid, body, res);
      }
      if (req.method === 'GET' && pathname === '/api/practice/attempts') {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const rows = db.prepare(`
          SELECT mta.id, mt.title, mt.mode, mt.total_questions, mt.negative_marking, mta.status,
                 mta.score, mta.negative_penalty, mta.correct_count, mta.incorrect_count, mta.unanswered_count,
                 mta.accuracy_pct, mta.time_taken_seconds, mta.started_at, mta.submitted_at
          FROM acc_mock_test_attempts mta
          JOIN acc_mock_tests mt ON mt.id = mta.mock_test_id
          WHERE mta.user_uid = ?
          ORDER BY mta.id DESC LIMIT 30
        `).all(uid);
        return sendJson(res, 200, { attempts: rows });
      }
      const attemptSubmitMatch = pathname.match(/^\/api\/practice\/attempts\/(\d+)\/submit$/);
      if (req.method === 'POST' && attemptSubmitMatch) {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const body = await readJsonBody(req);
        return handleSubmitAttempt(db, Number(attemptSubmitMatch[1]), uid, body, res);
      }
      const attemptMatch = pathname.match(/^\/api\/practice\/attempts\/(\d+)$/);
      if (attemptMatch) {
        const uid = await requireVerifiedUid(req, res);
        if (!uid) return;
        const attemptId = Number(attemptMatch[1]);
        if (req.method === 'GET') return handleGetAttempt(db, attemptId, uid, res);
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          return handlePatchAttempt(db, attemptId, uid, body, res);
        }
      }

      return sendJson(res, 404, { error: `Unknown API endpoint: ${pathname}` });
    }

    if (serveStaticFile(pathname, res)) return;

    if (
      pathname.startsWith('/data/') ||
      pathname.startsWith('/pdfjs/') ||
      pathname.startsWith('/diagrams/') ||
      pathname.startsWith('/assets/')
    ) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(503, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Retry-After': '2'
    });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>Loading App…</title><style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center}p{opacity:.8;font-size:.95rem}</style></head><body><div><h2>Building TNPSC AE EEE Platform…</h2><p>Refreshing automatically in a moment.</p></div></body></html>`);
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TNPSC AE EEE Platform server listening on http://0.0.0.0:${PORT}`);
});
