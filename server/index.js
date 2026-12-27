import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getDb, initSchema, ROOT_DIR, safeJsonParse, getTodayDateStr } from './db.js';
import { synthesizeSpeechWav, isTtsConfigured } from './tts.js';
import { explainQuestionDeeply, isTeacherConfigured } from './teacher.js';
import { getYctPdfStatus, renderYctPage, renderYctCrop } from './yctPdf.js';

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
  '.wav': 'audio/wav'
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

function recordDailyActivity(db, { topicsDelta = 0, questionsDelta = 0, correctDelta = 0, secondsDelta = 0 }) {
  const today = getTodayDateStr();
  db.prepare(`
    INSERT INTO study_activity_daily (study_date, topics_studied, questions_answered, correct_answers, study_seconds)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(study_date) DO UPDATE SET
      topics_studied = topics_studied + excluded.topics_studied,
      questions_answered = questions_answered + excluded.questions_answered,
      correct_answers = correct_answers + excluded.correct_answers,
      study_seconds = study_seconds + excluded.study_seconds
  `).run(today, topicsDelta, questionsDelta, correctDelta, secondsDelta);
}

function formatPyqRow(db, row) {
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

  const latestAttempt = db.prepare(`
    SELECT selected_option, is_correct, attempted_at
    FROM user_attempts
    WHERE question_kind = 'pyq' AND question_id = ?
    ORDER BY id DESC LIMIT 1
  `).get(row.id);

  const bookmarked = !!db.prepare(`SELECT 1 FROM bookmarks WHERE item_type = 'pyq' AND item_id = ?`).get(row.id);
  const inRevision = !!db.prepare(`SELECT 1 FROM revision_items WHERE item_type = 'pyq' AND item_id = ?`).get(row.id);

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
    latestAttempt: latestAttempt || null,
    bookmarked,
    inRevision
  };
}

function getUnitSummaries(db) {
  const units = db.prepare(`SELECT * FROM units ORDER BY unit_number`).all();
  return units.map(u => {
    const topicStats = db.prepare(`
      SELECT
        COUNT(t.id) AS total_topics,
        COALESCE(SUM(CASE WHEN up.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_topics
      FROM topics t
      LEFT JOIN user_progress up ON up.topic_id = t.id
      WHERE t.unit_id = ?
    `).get(u.id);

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

    const perf = db.prepare(`
      SELECT
        COUNT(*) AS attempted,
        COALESCE(SUM(ua.is_correct), 0) AS correct
      FROM user_attempts ua
      WHERE (
        ua.question_kind = 'pyq' AND ua.question_id IN (
          SELECT pyq_id FROM question_topic_mapping WHERE unit_id = ? AND is_primary = 1
        )
      ) OR (
        ua.question_kind = 'practice' AND ua.question_id IN (
          SELECT id FROM practice_questions WHERE unit_id = ?
        )
      )
    `).get(u.id, u.id);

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

function handleDashboard(db, res) {
  const unitSummaries = getUnitSummaries(db);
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

  const attemptSummary = db.prepare(`
    SELECT
      COUNT(*) AS total_attempted,
      COALESCE(SUM(is_correct), 0) AS total_correct,
      COUNT(DISTINCT CASE WHEN question_kind = 'pyq' THEN question_id END) AS unique_pyqs_attempted,
      COUNT(DISTINCT CASE WHEN question_kind = 'practice' THEN question_id END) AS unique_practice_attempted
    FROM user_attempts
  `).get();

  const totalAttempted = attemptSummary.total_attempted || 0;
  const totalCorrect = attemptSummary.total_correct || 0;
  const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 1000) / 10 : null;

  const recentTopics = db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title,
           up.completed, up.bookmarked, up.needs_revision, up.last_studied_at
    FROM user_progress up
    JOIN topics t ON t.id = up.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE up.last_studied_at IS NOT NULL
    ORDER BY up.last_studied_at DESC
    LIMIT 6
  `).all();

  let continueTopic = recentTopics[0] || null;
  if (!continueTopic) {
    const firstTopic = db.prepare(`
      SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title
      FROM topics t
      JOIN units u ON u.id = t.unit_id
      LEFT JOIN user_progress up ON up.topic_id = t.id
      WHERE COALESCE(up.completed, 0) = 0
      ORDER BY u.unit_number, t.order_index
      LIMIT 1
    `).get();
    continueTopic = firstTopic || null;
  }

  const dailyProgress = db.prepare(`
    SELECT study_date, topics_studied, questions_answered, correct_answers, study_seconds
    FROM study_activity_daily
    ORDER BY study_date DESC
    LIMIT 14
  `).all().reverse();

  const attemptedUnits = unitSummaries.filter(u => u.attemptedCount > 0);
  const strongUnits = [...attemptedUnits]
    .filter(u => (u.accuracyPct ?? 0) >= 65)
    .sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0))
    .slice(0, 3);
  const weakUnits = [...attemptedUnits]
    .filter(u => (u.accuracyPct ?? 100) < 65)
    .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))
    .slice(0, 3);

  const recentMocks = db.prepare(`
    SELECT mta.id, mt.title, mt.mode, mt.total_questions, mta.status,
           mta.score, mta.accuracy_pct, mta.submitted_at, mta.started_at
    FROM mock_test_attempts mta
    JOIN mock_tests mt ON mt.id = mta.mock_test_id
    ORDER BY mta.id DESC
    LIMIT 5
  `).all();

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

function handleUnitDetail(db, unitNumber, urlObj, res) {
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
    LEFT JOIN user_progress up ON up.topic_id = t.id
    WHERE t.unit_id = ?
    ORDER BY t.order_index
  `).all(unit.id);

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

    const perf = db.prepare(`
      SELECT
        COUNT(*) AS attempted,
        COALESCE(SUM(is_correct), 0) AS correct
      FROM user_attempts
      WHERE (question_kind = 'pyq' AND question_id IN (SELECT pyq_id FROM question_topic_mapping WHERE topic_id = ?))
         OR (question_kind = 'practice' AND question_id IN (SELECT id FROM practice_questions WHERE topic_id = ?))
    `).get(t.id, t.id);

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

function handleTopicDetail(db, slug, urlObj, res) {
  const topic = db.prepare(`
    SELECT t.*, u.unit_number, u.roman_numeral, u.title AS unit_title, u.question_weightage
    FROM topics t
    JOIN units u ON u.id = t.unit_id
    WHERE t.slug = ?
  `).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  // Record visit timestamp only (never auto-completes)
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO user_progress (topic_id, completed, bookmarked, needs_revision, last_studied_at, study_seconds)
    VALUES (?, 0, 0, 0, ?, 0)
    ON CONFLICT(topic_id) DO UPDATE SET last_studied_at = excluded.last_studied_at
  `).run(topic.id, nowIso);

  const progress = db.prepare(`SELECT * FROM user_progress WHERE topic_id = ?`).get(topic.id);
  const subtopics = db.prepare(`SELECT * FROM subtopics WHERE topic_id = ? ORDER BY order_index`).all(topic.id);
  const exp = db.prepare(`SELECT * FROM topic_explanations WHERE topic_id = ?`).get(topic.id);

  const formulas = db.prepare(`
    SELECT f.*,
           EXISTS(SELECT 1 FROM bookmarks b WHERE b.item_type = 'formula' AND b.item_id = f.id) AS bookmarked,
           EXISTS(SELECT 1 FROM revision_items r WHERE r.item_type = 'formula' AND r.item_id = f.id) AS in_revision
    FROM formulas f
    WHERE f.topic_id = ?
    ORDER BY f.order_index, f.id
  `).all(topic.id).map(f => ({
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

  const pyqs = pyqRows.map(r => formatPyqRow(db, r));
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

function handleTopicProgressUpdate(db, slug, body, res) {
  const topic = db.prepare(`SELECT id FROM topics WHERE slug = ?`).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  const existing = db.prepare(`SELECT * FROM user_progress WHERE topic_id = ?`).get(topic.id) || {
    completed: 0, completed_at: null, bookmarked: 0, needs_revision: 0, study_seconds: 0
  };

  const nowIso = new Date().toISOString();
  const completed = body.completed !== undefined ? (body.completed ? 1 : 0) : existing.completed;
  const completedAt = body.completed !== undefined ? (body.completed ? nowIso : null) : existing.completed_at;
  const bookmarked = body.bookmarked !== undefined ? (body.bookmarked ? 1 : 0) : existing.bookmarked;
  const needsRevision = body.needsRevision !== undefined ? (body.needsRevision ? 1 : 0) : existing.needs_revision;
  const addSec = Number(body.addStudySeconds || 0);

  db.prepare(`
    INSERT INTO user_progress (topic_id, completed, completed_at, bookmarked, needs_revision, last_studied_at, study_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(topic_id) DO UPDATE SET
      completed = excluded.completed,
      completed_at = excluded.completed_at,
      bookmarked = excluded.bookmarked,
      needs_revision = excluded.needs_revision,
      last_studied_at = excluded.last_studied_at,
      study_seconds = study_seconds + ?
  `).run(topic.id, completed, completedAt, bookmarked, needsRevision, nowIso, addSec, addSec);

  if (body.bookmarked !== undefined) {
    if (bookmarked) {
      db.prepare(`INSERT OR IGNORE INTO bookmarks (item_type, item_id) VALUES ('topic', ?)`).run(topic.id);
    } else {
      db.prepare(`DELETE FROM bookmarks WHERE item_type = 'topic' AND item_id = ?`).run(topic.id);
    }
  }
  if (body.needsRevision !== undefined) {
    if (needsRevision) {
      db.prepare(`INSERT OR IGNORE INTO revision_items (item_type, item_id) VALUES ('topic', ?)`).run(topic.id);
    } else {
      db.prepare(`DELETE FROM revision_items WHERE item_type = 'topic' AND item_id = ?`).run(topic.id);
    }
  }

  const topicsDelta = (!existing.completed && completed) ? 1 : 0;
  if (topicsDelta > 0 || addSec > 0) {
    recordDailyActivity(db, { topicsDelta, secondsDelta: addSec });
  }

  const updated = db.prepare(`SELECT * FROM user_progress WHERE topic_id = ?`).get(topic.id);
  sendJson(res, 200, {
    completed: Boolean(updated.completed),
    completedAt: updated.completed_at,
    bookmarked: Boolean(updated.bookmarked),
    needsRevision: Boolean(updated.needs_revision),
    lastStudiedAt: updated.last_studied_at,
    studySeconds: updated.study_seconds
  });
}

function handleTopicPracticeSet(db, slug, body, res) {
  const topic = db.prepare(`SELECT * FROM topics WHERE slug = ?`).get(slug);
  if (!topic) return sendJson(res, 404, { error: 'Topic not found' });

  const limit = Math.min(Number(body.limit || 15), 40);
  const pyqRows = db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE qtm.topic_id = ?
  `).all(topic.id);

  const formattedPyqs = pyqRows.map(r => formatPyqRow(db, r));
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

function handlePyqBank(db, urlObj, res) {
  const year = urlObj.searchParams.get('year');
  const unit = urlObj.searchParams.get('unit');
  const topicId = urlObj.searchParams.get('topicId');
  const status = urlObj.searchParams.get('status') || 'all';
  const verification = urlObj.searchParams.get('verification') || 'all';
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
    where.push(`EXISTS (SELECT 1 FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id)`);
  } else if (status === 'unattempted') {
    where.push(`NOT EXISTS (SELECT 1 FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id)`);
  } else if (status === 'correct') {
    where.push(`(SELECT ua.is_correct FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 1`);
  } else if (status === 'incorrect') {
    where.push(`(SELECT ua.is_correct FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 0`);
  } else if (status === 'bookmarked') {
    where.push(`EXISTS (SELECT 1 FROM bookmarks b WHERE b.item_type = 'pyq' AND b.item_id = pq.id)`);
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
    items: rows.map(r => formatPyqRow(db, r))
  });
}

function handleSingleAttempt(db, body, res) {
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
    INSERT INTO user_attempts (question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(questionKind, questionId, selectedOption, isCorrect, Number(timeSpentSeconds || 0), practiceMode);

  recordDailyActivity(db, { questionsDelta: 1, correctDelta: isCorrect, secondsDelta: Number(timeSpentSeconds || 0) });

  sendJson(res, 200, {
    isCorrect: Boolean(isCorrect),
    selectedOption,
    correctOption,
    verificationStatus,
    explanation
  });
}

function handleToggleBookmark(db, body, res) {
  const { itemType, itemId, note = '' } = body;
  if (!['topic', 'pyq', 'formula', 'practice'].includes(itemType) || !itemId) {
    return sendJson(res, 400, { error: 'Invalid bookmark request' });
  }
  const exists = db.prepare(`SELECT id FROM bookmarks WHERE item_type = ? AND item_id = ?`).get(itemType, itemId);
  let active = false;
  if (exists) {
    db.prepare(`DELETE FROM bookmarks WHERE id = ?`).run(exists.id);
    if (itemType === 'topic') {
      db.prepare(`UPDATE user_progress SET bookmarked = 0 WHERE topic_id = ?`).run(itemId);
    }
  } else {
    db.prepare(`INSERT INTO bookmarks (item_type, item_id, note) VALUES (?, ?, ?)`).run(itemType, itemId, note);
    if (itemType === 'topic') {
      db.prepare(`
        INSERT INTO user_progress (topic_id, bookmarked) VALUES (?, 1)
        ON CONFLICT(topic_id) DO UPDATE SET bookmarked = 1
      `).run(itemId);
    }
    active = true;
  }
  sendJson(res, 200, { active });
}

function handleToggleRevision(db, body, res) {
  const { itemType, itemId, note = '', markReviewed = false } = body;
  if (!['topic', 'pyq', 'formula'].includes(itemType) || !itemId) {
    return sendJson(res, 400, { error: 'Invalid revision request' });
  }
  const exists = db.prepare(`SELECT * FROM revision_items WHERE item_type = ? AND item_id = ?`).get(itemType, itemId);
  if (markReviewed && exists) {
    const nowIso = new Date().toISOString();
    db.prepare(`UPDATE revision_items SET review_count = review_count + 1, last_reviewed_at = ? WHERE id = ?`).run(nowIso, exists.id);
    return sendJson(res, 200, { active: true, reviewed: true });
  }

  let active = false;
  if (exists) {
    db.prepare(`DELETE FROM revision_items WHERE id = ?`).run(exists.id);
    if (itemType === 'topic') {
      db.prepare(`UPDATE user_progress SET needs_revision = 0 WHERE topic_id = ?`).run(itemId);
    }
  } else {
    db.prepare(`INSERT INTO revision_items (item_type, item_id, note) VALUES (?, ?, ?)`).run(itemType, itemId, note);
    if (itemType === 'topic') {
      db.prepare(`
        INSERT INTO user_progress (topic_id, needs_revision) VALUES (?, 1)
        ON CONFLICT(topic_id) DO UPDATE SET needs_revision = 1
      `).run(itemId);
    }
    active = true;
  }
  sendJson(res, 200, { active });
}

function handleRevisionCenter(db, urlObj, res) {
  const topicIdsParam = urlObj.searchParams.get('topicIds');
  const selectedTopicIds = topicIdsParam
    ? topicIdsParam.split(',').map(Number).filter(n => Number.isInteger(n) && n > 0)
    : [];

  const topicFilterSql = (alias) => selectedTopicIds.length > 0
    ? `AND ${alias} IN (${selectedTopicIds.join(',')})`
    : '';

  const revisionTopics = db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral, u.title AS unit_title,
           te.quick_revision_notes, te.exam_points_json, te.common_mistakes_json,
           ri.review_count, ri.last_reviewed_at
    FROM revision_items ri
    JOIN topics t ON t.id = ri.item_id
    JOIN units u ON u.id = t.unit_id
    LEFT JOIN topic_explanations te ON te.topic_id = t.id
    WHERE ri.item_type = 'topic' ${topicFilterSql('t.id')}
    ORDER BY u.unit_number, t.order_index
  `).all().map(r => ({
    ...r,
    examPoints: safeJsonParse(r.exam_points_json, []),
    commonMistakes: safeJsonParse(r.common_mistakes_json, [])
  }));

  const bookmarkedFormulas = db.prepare(`
    SELECT f.*, t.slug AS topic_slug, t.title AS topic_title, u.unit_number, u.roman_numeral
    FROM formulas f
    JOIN topics t ON t.id = f.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE (
      EXISTS (SELECT 1 FROM bookmarks b WHERE b.item_type = 'formula' AND b.item_id = f.id)
      OR EXISTS (SELECT 1 FROM revision_items ri WHERE ri.item_type = 'formula' AND ri.item_id = f.id)
    ) ${topicFilterSql('t.id')}
    ORDER BY u.unit_number, f.topic_id, f.order_index
  `).all().map(f => ({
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
  }));

  const highYieldFormulas = db.prepare(`
    SELECT f.*, t.slug AS topic_slug, t.title AS topic_title, u.unit_number, u.roman_numeral
    FROM formulas f
    JOIN topics t ON t.id = f.topic_id
    JOIN units u ON u.id = t.unit_id
    WHERE f.is_high_yield = 1 ${topicFilterSql('t.id')}
    ORDER BY u.unit_number, f.topic_id, f.order_index
    LIMIT 120
  `).all().map(f => ({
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

  const incorrectPyqRows = db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    LEFT JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE (
      SELECT ua.is_correct FROM user_attempts ua
      WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id
      ORDER BY ua.id DESC LIMIT 1
    ) = 0
    ${selectedTopicIds.length > 0 ? `AND qtm.topic_id IN (${selectedTopicIds.join(',')})` : ''}
    LIMIT 100
  `).all();

  const attemptedPyqRows = db.prepare(`
    SELECT DISTINCT pq.*
    FROM pyq_questions pq
    LEFT JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
    WHERE EXISTS (
      SELECT 1 FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id
    )
    ${selectedTopicIds.length > 0 ? `AND qtm.topic_id IN (${selectedTopicIds.join(',')})` : ''}
    LIMIT 100
  `).all();

  const allTopics = db.prepare(`
    SELECT t.id, t.slug, t.title, u.unit_number, u.roman_numeral
    FROM topics t JOIN units u ON u.id = t.unit_id
    ORDER BY u.unit_number, t.order_index
  `).all();

  const importantNotes = db.prepare(`
    SELECT t.id AS topic_id, t.slug, t.title, u.unit_number, u.roman_numeral,
           te.quick_revision_notes, te.exam_points_json, te.common_mistakes_json
    FROM topics t
    JOIN units u ON u.id = t.unit_id
    JOIN topic_explanations te ON te.topic_id = t.id
    LEFT JOIN user_progress up ON up.topic_id = t.id
    WHERE (up.bookmarked = 1 OR up.needs_revision = 1 ${selectedTopicIds.length > 0 ? `OR t.id IN (${selectedTopicIds.join(',')})` : ''})
    ${selectedTopicIds.length > 0 ? `AND t.id IN (${selectedTopicIds.join(',')})` : ''}
    ORDER BY u.unit_number, t.order_index
  `).all().map(r => ({
    ...r,
    examPoints: safeJsonParse(r.exam_points_json, []),
    commonMistakes: safeJsonParse(r.common_mistakes_json, [])
  }));

  sendJson(res, 200, {
    allTopics,
    selectedTopicIds,
    revisionTopics,
    bookmarkedFormulas,
    highYieldFormulas,
    importantNotes,
    incorrectPyqs: incorrectPyqRows.map(r => formatPyqRow(db, r)),
    attemptedPyqs: attemptedPyqRows.map(r => formatPyqRow(db, r))
  });
}

function buildQuestionRefsForMode(db, body) {
  const {
    mode,
    unitNumber,
    topicId,
    subtopicId,
    year,
    unitNumbers = [],
    count = 25,
    sourceMix = 'mixed' // 'pyq_only' | 'generated_only' | 'mixed'
  } = body;

  const refs = [];
  const addRef = (kind, id) => {
    if (!refs.some(r => r.kind === kind && r.id === id)) {
      refs.push({ kind, id });
    }
  };

  if (mode === 'full_mock') {
    // Official Code 400 weightages across 10 units = 200 questions
    const units = db.prepare(`SELECT id, unit_number, question_weightage FROM units ORDER BY unit_number`).all();
    for (const u of units) {
      const target = u.question_weightage;
      const pyqs = db.prepare(`
        SELECT DISTINCT pq.id
        FROM pyq_questions pq
        JOIN question_topic_mapping qtm ON qtm.pyq_id = pq.id
        WHERE qtm.unit_id = ? AND qtm.is_primary = 1 AND pq.verified_answer IS NOT NULL
        ORDER BY RANDOM()
        LIMIT ?
      `).all(u.id, target);
      for (const p of pyqs) addRef('pyq', p.id);

      const remaining = target - pyqs.length;
      if (remaining > 0) {
        const gen = db.prepare(`
          SELECT id FROM practice_questions WHERE unit_id = ? ORDER BY RANDOM() LIMIT ?
        `).all(u.id, remaining);
        for (const g of gen) addRef('practice', g.id);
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
      WHERE (SELECT ua.is_correct FROM user_attempts ua WHERE ua.question_kind = 'pyq' AND ua.question_id = pq.id ORDER BY ua.id DESC LIMIT 1) = 0
      LIMIT ?
    `).all(count);
    for (const p of badPyqs) addRef('pyq', p.id);
    const badPrac = db.prepare(`
      SELECT DISTINCT pr.id FROM practice_questions pr
      WHERE (SELECT ua.is_correct FROM user_attempts ua WHERE ua.question_kind = 'practice' AND ua.question_id = pr.id ORDER BY ua.id DESC LIMIT 1) = 0
      LIMIT ?
    `).all(Math.max(0, count - refs.length));
    for (const p of badPrac) addRef('practice', p.id);
    return {
      title: `Incorrect Questions Revision Test`,
      durationSeconds: Math.max(10, refs.length * 60),
      refs
    };
  }

  if (mode === 'bookmarked') {
    const bmPyqs = db.prepare(`SELECT item_id AS id FROM bookmarks WHERE item_type = 'pyq' LIMIT ?`).all(count);
    for (const p of bmPyqs) addRef('pyq', p.id);
    const bmPrac = db.prepare(`SELECT item_id AS id FROM bookmarks WHERE item_type = 'practice' LIMIT ?`).all(Math.max(0, count - refs.length));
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

  if (sourceMix !== 'generated_only') {
    const pyqs = db.prepare(`${pyqSql} ORDER BY RANDOM() LIMIT ?`).all(...pyqParams, targetCount);
    for (const p of pyqs) addRef('pyq', p.id);
  }
  if (sourceMix !== 'pyq_only' && refs.length < targetCount) {
    const gen = db.prepare(`${pracSql} ORDER BY RANDOM() LIMIT ?`).all(...pracParams, targetCount - refs.length);
    for (const g of gen) addRef('practice', g.id);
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

function handleCreatePracticeExam(db, body, res) {
  const { title, durationSeconds, refs } = buildQuestionRefsForMode(db, body);
  if (refs.length === 0) {
    return sendJson(res, 400, { error: 'No matching questions found for this practice configuration.' });
  }

  const testInsert = db.prepare(`
    INSERT INTO mock_tests (title, mode, config_json, question_refs_json, total_questions, duration_seconds)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(title, body.mode || 'mixed', JSON.stringify(body), JSON.stringify(refs), refs.length, durationSeconds);

  const mockTestId = Number(testInsert.lastInsertRowid);
  const attemptInsert = db.prepare(`
    INSERT INTO mock_test_attempts (mock_test_id, status, remaining_seconds, answers_json, review_flags_json)
    VALUES (?, 'in_progress', ?, '{}', '{}')
  `).run(mockTestId, durationSeconds);

  sendJson(res, 200, {
    attemptId: Number(attemptInsert.lastInsertRowid),
    mockTestId,
    title,
    totalQuestions: refs.length,
    durationSeconds
  });
}

function handleGetAttempt(db, attemptId, res) {
  const row = db.prepare(`
    SELECT mta.*, mt.title, mt.mode, mt.question_refs_json, mt.total_questions, mt.duration_seconds
    FROM mock_test_attempts mta
    JOIN mock_tests mt ON mt.id = mta.mock_test_id
    WHERE mta.id = ?
  `).get(attemptId);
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
      timeTakenSeconds: row.time_taken_seconds,
      remainingSeconds: row.remaining_seconds,
      currentIndex: row.current_index,
      answers: safeJsonParse(row.answers_json, {}),
      reviewFlags: safeJsonParse(row.review_flags_json, {}),
      score: row.score,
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

function handlePatchAttempt(db, attemptId, body, res) {
  const row = db.prepare(`SELECT id, status FROM mock_test_attempts WHERE id = ?`).get(attemptId);
  if (!row) return sendJson(res, 404, { error: 'Exam attempt not found' });
  if (row.status === 'submitted') return sendJson(res, 400, { error: 'Attempt already submitted' });

  db.prepare(`
    UPDATE mock_test_attempts
    SET answers_json = COALESCE(?, answers_json),
        review_flags_json = COALESCE(?, review_flags_json),
        current_index = COALESCE(?, current_index),
        remaining_seconds = COALESCE(?, remaining_seconds),
        time_taken_seconds = COALESCE(?, time_taken_seconds)
    WHERE id = ?
  `).run(
    body.answers ? JSON.stringify(body.answers) : null,
    body.reviewFlags ? JSON.stringify(body.reviewFlags) : null,
    body.currentIndex !== undefined ? Number(body.currentIndex) : null,
    body.remainingSeconds !== undefined ? Number(body.remainingSeconds) : null,
    body.timeTakenSeconds !== undefined ? Number(body.timeTakenSeconds) : null,
    attemptId
  );
  sendJson(res, 200, { ok: true });
}

function handleSubmitAttempt(db, attemptId, body, res) {
  const row = db.prepare(`
    SELECT mta.*, mt.mode, mt.question_refs_json, mt.duration_seconds
    FROM mock_test_attempts mta
    JOIN mock_tests mt ON mt.id = mta.mock_test_id
    WHERE mta.id = ?
  `).get(attemptId);
  if (!row) return sendJson(res, 404, { error: 'Exam attempt not found' });
  if (row.status === 'submitted') return handleGetAttempt(db, attemptId, res);

  const answers = body.answers || safeJsonParse(row.answers_json, {});
  const reviewFlags = body.reviewFlags || safeJsonParse(row.review_flags_json, {});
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
    const primaryMap = q.mappings?.[0];
    const unitKey = primaryMap ? `${primaryMap.roman_numeral}:${primaryMap.unit_number}:${primaryMap.unit_id}` : '0:0:0';
    if (!unitStats.has(unitKey) && primaryMap) {
      unitStats.set(unitKey, {
        unitId: primaryMap.unit_id,
        unitNumber: primaryMap.unit_number,
        romanNumeral: primaryMap.roman_numeral,
        total: 0, correct: 0, incorrect: 0, unanswered: 0
      });
    }
    const uStat = unitStats.get(unitKey);
    if (uStat) uStat.total += 1;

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

    db.prepare(`
      INSERT INTO user_attempts (question_kind, question_id, selected_option, is_correct, practice_mode, mock_attempt_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(q.kind, q.id, selected, isCorrect, row.mode, attemptId);
  }

  const answeredTotal = correctCount + incorrectCount;
  const accuracyPct = answeredTotal > 0 ? Math.round((correctCount / answeredTotal) * 1000) / 10 : 0;
  const unitBreakdown = Array.from(unitStats.values()).sort((a, b) => a.unitNumber - b.unitNumber);
  const weakTopics = Array.from(topicStats.values())
    .filter(t => t.incorrect > 0)
    .sort((a, b) => (b.incorrect / b.total) - (a.incorrect / a.total))
    .slice(0, 8);

  const nowIso = new Date().toISOString();
  db.prepare(`
    UPDATE mock_test_attempts
    SET status = 'submitted',
        submitted_at = ?,
        time_taken_seconds = ?,
        remaining_seconds = 0,
        answers_json = ?,
        review_flags_json = ?,
        score = ?,
        correct_count = ?,
        incorrect_count = ?,
        unanswered_count = ?,
        accuracy_pct = ?,
        unit_breakdown_json = ?,
        weak_topics_json = ?
    WHERE id = ?
  `).run(
    nowIso,
    timeTakenSeconds,
    JSON.stringify(answers),
    JSON.stringify(reviewFlags),
    correctCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracyPct,
    JSON.stringify(unitBreakdown),
    JSON.stringify(weakTopics),
    attemptId
  );

  recordDailyActivity(db, {
    questionsDelta: answeredTotal,
    correctDelta: correctCount,
    secondsDelta: timeTakenSeconds
  });

  return handleGetAttempt(db, attemptId, res);
}

function serveStaticFile(reqPath, res) {
  // Check public/assets or public/diagrams first
  const cleanPath = decodeURIComponent(reqPath.split('?')[0]);
  if (cleanPath.startsWith('/diagrams/') || cleanPath.startsWith('/assets/')) {
    const filePath = path.join(PUBLIC_DIR, cleanPath.replace(/^\//, ''));
    if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      return true;
    }
  }

  if (fs.existsSync(DIST_DIR)) {
    let target = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\//, ''));
    if (!target.startsWith(DIST_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(DIST_DIR, 'index.html');
    }
    if (fs.existsSync(target)) {
      const ext = path.extname(target).toLowerCase();
      const base = path.basename(target);
      const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
      if (base === 'sw.js' || base === 'registerSW.js' || base === 'manifest.webmanifest' || base === 'index.html') {
        headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
      }
      res.writeHead(200, headers);
      fs.createReadStream(target).pipe(res);
      return true;
    }
  }
  return false;
}

const db = initSchema(getDb());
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
        return sendJson(res, 200, { available: isTeacherConfigured(), model: 'gemini-helium' });
      }
      if (req.method === 'GET' && pathname === '/api/yct/status') {
        return sendJson(res, 200, { pdfs: getYctPdfStatus(ROOT_DIR) });
      }
      if (req.method === 'GET' && pathname === '/api/yct/page') {
        try {
          const result = await renderYctPage({
            rootDir: ROOT_DIR,
            vol: urlObj.searchParams.get('vol') || 'Vol-I',
            page: urlObj.searchParams.get('page')
          });
          res.writeHead(200, {
            'Content-Type': 'image/webp',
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
            'Content-Type': 'image/webp',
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
            language: body?.language === 'ta-en' ? 'ta-en' : 'en',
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
      if (req.method === 'GET' && pathname === '/api/dashboard') {
        return handleDashboard(db, res);
      }
      if (req.method === 'GET' && pathname === '/api/units') {
        return sendJson(res, 200, { units: getUnitSummaries(db) });
      }
      const unitMatch = pathname.match(/^\/api\/units\/(\d+)$/);
      if (req.method === 'GET' && unitMatch) {
        return handleUnitDetail(db, Number(unitMatch[1]), urlObj, res);
      }
      const topicProgressMatch = pathname.match(/^\/api\/topics\/([^/]+)\/progress$/);
      if (req.method === 'POST' && topicProgressMatch) {
        const body = await readJsonBody(req);
        return handleTopicProgressUpdate(db, decodeURIComponent(topicProgressMatch[1]), body, res);
      }
      const topicPracticeMatch = pathname.match(/^\/api\/topics\/([^/]+)\/practice-set$/);
      if (req.method === 'POST' && topicPracticeMatch) {
        const body = await readJsonBody(req);
        return handleTopicPracticeSet(db, decodeURIComponent(topicPracticeMatch[1]), body, res);
      }
      const topicMatch = pathname.match(/^\/api\/topics\/([^/]+)$/);
      if (req.method === 'GET' && topicMatch) {
        return handleTopicDetail(db, decodeURIComponent(topicMatch[1]), urlObj, res);
      }
      if (req.method === 'GET' && pathname === '/api/pyqs') {
        return handlePyqBank(db, urlObj, res);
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
        const body = await readJsonBody(req);
        return handleSingleAttempt(db, body, res);
      }
      if (req.method === 'POST' && pathname === '/api/bookmarks/toggle') {
        const body = await readJsonBody(req);
        return handleToggleBookmark(db, body, res);
      }
      if (req.method === 'POST' && pathname === '/api/revision/toggle') {
        const body = await readJsonBody(req);
        return handleToggleRevision(db, body, res);
      }
      if (req.method === 'GET' && pathname === '/api/revision') {
        return handleRevisionCenter(db, urlObj, res);
      }
      if (req.method === 'POST' && pathname === '/api/practice/create') {
        const body = await readJsonBody(req);
        return handleCreatePracticeExam(db, body, res);
      }
      if (req.method === 'GET' && pathname === '/api/practice/attempts') {
        const rows = db.prepare(`
          SELECT mta.id, mt.title, mt.mode, mt.total_questions, mta.status,
                 mta.score, mta.correct_count, mta.incorrect_count, mta.unanswered_count,
                 mta.accuracy_pct, mta.time_taken_seconds, mta.started_at, mta.submitted_at
          FROM mock_test_attempts mta
          JOIN mock_tests mt ON mt.id = mta.mock_test_id
          ORDER BY mta.id DESC LIMIT 30
        `).all();
        return sendJson(res, 200, { attempts: rows });
      }
      const attemptSubmitMatch = pathname.match(/^\/api\/practice\/attempts\/(\d+)\/submit$/);
      if (req.method === 'POST' && attemptSubmitMatch) {
        const body = await readJsonBody(req);
        return handleSubmitAttempt(db, Number(attemptSubmitMatch[1]), body, res);
      }
      const attemptMatch = pathname.match(/^\/api\/practice\/attempts\/(\d+)$/);
      if (attemptMatch) {
        const attemptId = Number(attemptMatch[1]);
        if (req.method === 'GET') return handleGetAttempt(db, attemptId, res);
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          return handlePatchAttempt(db, attemptId, body, res);
        }
      }

      return sendJson(res, 404, { error: `Unknown API endpoint: ${pathname}` });
    }

    if (serveStaticFile(pathname, res)) return;

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('TNPSC AE EEE Platform API Server running. Run `npm run build` to serve production UI or run Vite dev server.');
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TNPSC AE EEE Platform server listening on http://0.0.0.0:${PORT}`);
});
