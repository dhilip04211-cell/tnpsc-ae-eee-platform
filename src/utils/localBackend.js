import { emitSyllabusStateChanged } from './studyStore';
import { recordExtraPyqAttempt } from './extraPyqProgress';

const STORAGE_KEY = 'tnpsc_ae_eee_local_state_v1';
const ROMAN_UNITS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

let bundlePromise = null;

function todayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultState() {
  return {
    progress: {}, // { [topicId]: { completed, completed_at, bookmarked, needs_revision, last_studied_at, study_seconds } }
    attempts: [], // [{ id, question_kind, question_id, selected_option, is_correct, time_spent_seconds, practice_mode, mock_attempt_id, attempted_at }]
    bookmarks: [], // [{ item_type, item_id, note, created_at }]
    revisionItems: [], // [{ item_type, item_id, note, review_count, last_reviewed_at, created_at }]
    dailyActivity: {}, // { [date]: { study_date, topics_studied, questions_answered, correct_answers, study_seconds } }
    mockTests: [], // [{ id, title, mode, config, questionRefs, total_questions, duration_seconds, created_at }]
    mockAttempts: [], // [{ id, mock_test_id, status, started_at, submitted_at, ... }]
    nextIds: { attempt: 1, mockTest: 1, mockAttempt: 1 }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      nextIds: { ...defaultState().nextIds, ...(parsed.nextIds || {}) }
    };
  } catch {
    return defaultState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function getBundle() {
  if (!bundlePromise) {
    bundlePromise = Promise.all([
      fetch('/data/bundle.json').then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load study dataset (${res.status})`);
        return res.json();
      }),
      fetch('/data/tnpsc-extra-pyqs.json')
        .then(async (res) => (res.ok ? res.json() : { questions: [] }))
        .catch(() => ({ questions: [] }))
    ])
      .then(([raw, extraRaw]) => buildIndex(raw, Array.isArray(extraRaw?.questions) ? extraRaw.questions : []))
      .catch((err) => {
        bundlePromise = null;
        throw err;
      });
  }
  return bundlePromise;
}

function buildIndex(raw, extraPyqList = []) {
  const unitById = new Map(raw.units.map(u => [u.id, u]));
  const unitByNum = new Map(raw.units.map(u => [u.unit_number, u]));
  const topicById = new Map(raw.topics.map(t => [t.id, t]));
  const topicBySlug = new Map(raw.topics.map(t => [t.slug, t]));
  const subtopicById = new Map(raw.subtopics.map(s => [s.id, s]));
  const expByTopicId = new Map(raw.explanations.map(e => [e.topic_id, e]));
  const pyqById = new Map(raw.pyqQuestions.map(q => [q.id, q]));
  const practiceById = new Map(raw.practiceQuestions.map(q => [q.id, q]));
  const extraPyqById = new Map(extraPyqList.map(q => [String(q.id), q]));

  const subtopicsByTopic = new Map();
  for (const s of raw.subtopics) {
    if (!subtopicsByTopic.has(s.topic_id)) subtopicsByTopic.set(s.topic_id, []);
    subtopicsByTopic.get(s.topic_id).push(s);
  }

  const formulasByTopic = new Map();
  for (const f of raw.formulas) {
    if (!formulasByTopic.has(f.topic_id)) formulasByTopic.set(f.topic_id, []);
    formulasByTopic.get(f.topic_id).push(f);
  }

  const optionsByPyq = new Map();
  for (const o of raw.pyqOptions) {
    if (!optionsByPyq.has(o.pyq_id)) optionsByPyq.set(o.pyq_id, {});
    optionsByPyq.get(o.pyq_id)[o.option_key] = o.option_text;
  }

  const sourcesByPyq = new Map();
  for (const s of raw.pyqSources) {
    if (!sourcesByPyq.has(s.pyq_id)) sourcesByPyq.set(s.pyq_id, []);
    sourcesByPyq.get(s.pyq_id).push({
      exam_year: s.exam_year,
      paper_code: s.paper_code,
      question_number: s.question_number,
      pdf_page: s.pdf_page,
      continued_on_page: s.continued_on_page,
      pdf_tick: s.pdf_tick,
      source_pdf: s.source_pdf
    });
  }

  const mappingsByPyq = new Map();
  for (const m of raw.mappings) {
    if (!mappingsByPyq.has(m.pyq_id)) mappingsByPyq.set(m.pyq_id, []);
    mappingsByPyq.get(m.pyq_id).push(m);
  }

  return {
    ...raw,
    extraPyqList,
    extraPyqById,
    unitById,
    unitByNum,
    topicById,
    topicBySlug,
    subtopicById,
    expByTopicId,
    pyqById,
    practiceById,
    subtopicsByTopic,
    formulasByTopic,
    optionsByPyq,
    sourcesByPyq,
    mappingsByPyq
  };
}

function recordDailyActivity(state, { topicsDelta = 0, questionsDelta = 0, correctDelta = 0, secondsDelta = 0 }) {
  const today = todayDateStr();
  const prev = state.dailyActivity[today] || {
    study_date: today,
    topics_studied: 0,
    questions_answered: 0,
    correct_answers: 0,
    study_seconds: 0
  };
  state.dailyActivity[today] = {
    study_date: today,
    topics_studied: prev.topics_studied + topicsDelta,
    questions_answered: prev.questions_answered + questionsDelta,
    correct_answers: prev.correct_answers + correctDelta,
    study_seconds: prev.study_seconds + secondsDelta
  };
}

function getLatestAttempt(state, kind, id) {
  for (let i = state.attempts.length - 1; i >= 0; i--) {
    const a = state.attempts[i];
    if (a.question_kind === kind && a.question_id === id) {
      return {
        selected_option: a.selected_option,
        is_correct: a.is_correct,
        attempted_at: a.attempted_at
      };
    }
  }
  return null;
}

function hasBookmark(state, itemType, itemId) {
  return state.bookmarks.some(b => b.item_type === itemType && b.item_id === itemId);
}

function hasRevision(state, itemType, itemId) {
  return state.revisionItems.some(r => r.item_type === itemType && r.item_id === itemId);
}

function formatPyqRow(bundle, state, row) {
  const optMap = bundle.optionsByPyq.get(row.id) || {};
  const sources = bundle.sourcesByPyq.get(row.id) || [];
  const rawMaps = bundle.mappingsByPyq.get(row.id) || [];
  const mappings = rawMaps.map(m => {
    const u = bundle.unitById.get(m.unit_id);
    const t = bundle.topicById.get(m.topic_id);
    const st = m.subtopic_id ? bundle.subtopicById.get(m.subtopic_id) : null;
    return {
      unit_id: m.unit_id,
      unit_number: u?.unit_number,
      roman_numeral: u?.roman_numeral,
      unit_title: u?.title,
      topic_id: m.topic_id,
      topic_slug: t?.slug,
      topic_title: t?.title,
      subtopic_id: m.subtopic_id,
      subtopic_title: st?.title || null,
      is_primary: m.is_primary
    };
  });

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
    latestAttempt: getLatestAttempt(state, 'pyq', row.id),
    bookmarked: hasBookmark(state, 'pyq', row.id),
    inRevision: hasRevision(state, 'pyq', row.id)
  };
}

function getUnitSummaries(bundle, state) {
  return bundle.units.map(u => {
    const unitTopics = bundle.topics.filter(t => t.unit_id === u.id);
    const totalTopics = unitTopics.length;
    const completedTopics = unitTopics.filter(t => state.progress[t.id]?.completed).length;

    const primaryPyqIds = new Set();
    const mappedPyqIds = new Set();
    for (const m of bundle.mappings) {
      if (m.unit_id === u.id) {
        mappedPyqIds.add(m.pyq_id);
        if (m.is_primary === 1) primaryPyqIds.add(m.pyq_id);
      }
    }

    const unitPracticeIds = new Set(
      bundle.practiceQuestions.filter(p => p.unit_id === u.id).map(p => p.id)
    );

    let attempted = 0;
    let correct = 0;
    for (const a of state.attempts) {
      if (
        (a.question_kind === 'pyq' && primaryPyqIds.has(a.question_id)) ||
        (a.question_kind === 'practice' && unitPracticeIds.has(a.question_id))
      ) {
        attempted++;
        correct += a.is_correct ? 1 : 0;
      }
    }

    return {
      id: u.id,
      unitNumber: u.unit_number,
      romanNumeral: u.roman_numeral,
      title: u.title,
      questionWeightage: u.question_weightage,
      totalTopics,
      completedTopics,
      completionPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      primaryPyqCount: primaryPyqIds.size,
      mappedPyqCount: mappedPyqIds.size,
      practiceCount: unitPracticeIds.size,
      attemptedCount: attempted,
      correctCount: correct,
      accuracyPct: attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null
    };
  });
}

function hydrateQuestionForExam(bundle, ref, includeSolutions) {
  if (ref.kind === 'pyq') {
    const q = bundle.pyqById.get(ref.id);
    if (!q) return null;
    const base = {
      key: `pyq-${q.id}`,
      kind: 'pyq',
      id: q.id,
      sourceLabel: 'Official PYQ',
      questionText: q.question_text,
      hasDiagram: Boolean(q.has_diagram),
      diagramDescription: q.diagram_description || '',
      diagramImagePath: q.diagram_image_path || '',
      options: bundle.optionsByPyq.get(q.id) || {},
      sources: (bundle.sourcesByPyq.get(q.id) || []).map(s => ({
        exam_year: s.exam_year,
        question_number: s.question_number,
        pdf_page: s.pdf_page
      })),
      mappings: (bundle.mappingsByPyq.get(q.id) || []).map(m => {
        const u = bundle.unitById.get(m.unit_id);
        const t = bundle.topicById.get(m.topic_id);
        return {
          unit_id: m.unit_id,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          topic_id: m.topic_id,
          topic_title: t?.title
        };
      })
    };
    if (includeSolutions) {
      base.correctOption = q.verified_answer;
      base.verificationStatus = q.verification_status;
      base.explanation = q.explanation;
    }
    return base;
  }

  if (ref.kind === 'extra_pyq') {
    const q = bundle.extraPyqById?.get(String(ref.id));
    if (!q) return null;
    const unitNum = q.inSyllabus === false ? null : Number(q.unitNumber || 0) || null;
    const roman = unitNum ? ROMAN_UNITS[unitNum] || '' : '';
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
      sources: [
        {
          exam_year: q.examYear || q.paperLabel,
          paper_code: q.paperCode || '',
          question_number: q.questionNumber,
          pdf_page: q.pdfPage,
          paperSlug: q.paperSlug,
          driveFileId: q.driveFileId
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

  const q = bundle.practiceById.get(ref.id);
  if (!q) return null;
  const u = bundle.unitById.get(q.unit_id);
  const t = bundle.topicById.get(q.topic_id);
  const base = {
    key: `practice-${q.id}`,
    kind: 'practice',
    id: q.id,
    sourceLabel: 'Generated Syllabus Practice (New)',
    questionText: q.question_text,
    hasDiagram: false,
    options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
    sources: [],
    mappings: [
      {
        unit_id: q.unit_id,
        unit_number: u?.unit_number,
        roman_numeral: u?.roman_numeral,
        topic_id: q.topic_id,
        topic_title: t?.title
      }
    ]
  };
  if (includeSolutions) {
    base.correctOption = q.correct_option;
    base.verificationStatus = 'generated';
    base.explanation = q.explanation;
  }
  return base;
}

function formatAttemptResponse(bundle, state, attemptId) {
  const row = state.mockAttempts.find(a => a.id === Number(attemptId));
  if (!row) throw new Error('Exam attempt not found');
  const mt = state.mockTests.find(m => m.id === row.mock_test_id);
  const includeSolutions = row.status === 'submitted';
  const questions = (mt?.questionRefs || [])
    .map(r => hydrateQuestionForExam(bundle, r, includeSolutions))
    .filter(Boolean);

  return {
    attempt: {
      id: row.id,
      mockTestId: row.mock_test_id,
      title: mt?.title || 'Mock Test',
      mode: mt?.mode || 'mixed',
      status: row.status,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      totalQuestions: mt?.total_questions || questions.length,
      durationSeconds: mt?.duration_seconds || 0,
      timeTakenSeconds: row.time_taken_seconds || 0,
      remainingSeconds: row.remaining_seconds || 0,
      currentIndex: row.current_index || 0,
      answers: row.answers || {},
      reviewFlags: row.review_flags || {},
      score: row.score || 0,
      correctCount: row.correct_count || 0,
      incorrectCount: row.incorrect_count || 0,
      unansweredCount: row.unanswered_count || 0,
      accuracyPct: row.accuracy_pct || 0,
      unitBreakdown: row.unit_breakdown || [],
      weakTopics: row.weak_topics || []
    },
    questions
  };
}

export const localBackend = {
  async getDashboard() {
    const bundle = await getBundle();
    const state = loadState();
    const unitSummaries = getUnitSummaries(bundle, state);
    const totalTopics = unitSummaries.reduce((acc, u) => acc + u.totalTopics, 0);
    const completedTopics = unitSummaries.reduce((acc, u) => acc + u.completedTopics, 0);
    const remainingTopics = totalTopics - completedTopics;
    const completionPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 1000) / 10 : 0;

    const yearCounts = new Map();
    for (const s of bundle.pyqSources) {
      yearCounts.set(s.exam_year, (yearCounts.get(s.exam_year) || 0) + 1);
    }
    const pyqByYear = Array.from(yearCounts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, count]) => ({ year, count }));

    const uniquePyqAttempted = new Set();
    const uniquePracAttempted = new Set();
    let totalCorrect = 0;
    for (const a of state.attempts) {
      totalCorrect += a.is_correct ? 1 : 0;
      if (a.question_kind === 'pyq') uniquePyqAttempted.add(a.question_id);
      else uniquePracAttempted.add(a.question_id);
    }
    const totalAttempted = state.attempts.length;
    const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 1000) / 10 : null;

    const recentTopics = Object.entries(state.progress)
      .filter(([, p]) => p.last_studied_at)
      .sort((a, b) => String(b[1].last_studied_at).localeCompare(String(a[1].last_studied_at)))
      .slice(0, 6)
      .map(([tid, p]) => {
        const t = bundle.topicById.get(Number(tid));
        if (!t) return null;
        const u = bundle.unitById.get(t.unit_id);
        return {
          id: t.id,
          slug: t.slug,
          title: t.title,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          unit_title: u?.title,
          completed: p.completed ? 1 : 0,
          bookmarked: p.bookmarked ? 1 : 0,
          needs_revision: p.needs_revision ? 1 : 0,
          last_studied_at: p.last_studied_at
        };
      })
      .filter(Boolean);

    let continueTopic = recentTopics[0] || null;
    if (!continueTopic) {
      const firstTopic = bundle.topics.find(t => !state.progress[t.id]?.completed) || bundle.topics[0];
      if (firstTopic) {
        const u = bundle.unitById.get(firstTopic.unit_id);
        continueTopic = {
          id: firstTopic.id,
          slug: firstTopic.slug,
          title: firstTopic.title,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          unit_title: u?.title
        };
      }
    }

    const dailyProgress = Object.values(state.dailyActivity)
      .sort((a, b) => String(a.study_date).localeCompare(String(b.study_date)))
      .slice(-14);

    const attemptedUnits = unitSummaries.filter(u => u.attemptedCount > 0);
    const strongUnits = [...attemptedUnits]
      .filter(u => (u.accuracyPct ?? 0) >= 65)
      .sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0))
      .slice(0, 3);
    const weakUnits = [...attemptedUnits]
      .filter(u => (u.accuracyPct ?? 100) < 65)
      .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))
      .slice(0, 3);

    const recentMocks = [...state.mockAttempts]
      .sort((a, b) => b.id - a.id)
      .slice(0, 5)
      .map(mta => {
        const mt = state.mockTests.find(m => m.id === mta.mock_test_id);
        return {
          id: mta.id,
          title: mt?.title || 'Mock Test',
          mode: mt?.mode || 'mixed',
          total_questions: mt?.total_questions || 0,
          status: mta.status,
          score: mta.score,
          accuracy_pct: mta.accuracy_pct,
          submitted_at: mta.submitted_at,
          started_at: mta.started_at
        };
      });

    return {
      overview: {
        totalUnits: unitSummaries.length,
        totalSyllabusQuestions: 200,
        totalTopics,
        completedTopics,
        remainingTopics,
        completionPct,
        totalUniquePyqs: bundle.pyqQuestions.length,
        totalPaperOccurrences: bundle.pyqSources.length,
        pyqByYear,
        totalPracticeBank: bundle.practiceQuestions.length,
        totalAttempted,
        totalCorrect,
        overallAccuracy,
        uniquePyqsAttempted: uniquePyqAttempted.size,
        uniquePracticeAttempted: uniquePracAttempted.size
      },
      units: unitSummaries,
      strongUnits,
      weakUnits,
      recentTopics,
      continueTopic,
      dailyProgress,
      recentMocks
    };
  },

  async getUnits() {
    const bundle = await getBundle();
    const state = loadState();
    return { units: getUnitSummaries(bundle, state) };
  },

  async getUnit(unitNumber, q = '') {
    const bundle = await getBundle();
    const state = loadState();
    const unit = bundle.unitByNum.get(Number(unitNumber));
    if (!unit) throw new Error('Unit not found');
    const searchQ = (q || '').trim().toLowerCase();

    const unitTopics = bundle.topics.filter(t => t.unit_id === unit.id);
    const enrichedTopics = unitTopics
      .map(t => {
        const p = state.progress[t.id] || {};
        const subtopics = (bundle.subtopicsByTopic.get(t.id) || []).map(st => ({
          id: st.id,
          order_index: st.order_index,
          title: st.title,
          official_phrase: st.official_phrase
        }));
        const pyqIds = new Set(bundle.mappings.filter(m => m.topic_id === t.id).map(m => m.pyq_id));
        const pracIds = new Set(bundle.practiceQuestions.filter(pq => pq.topic_id === t.id).map(pq => pq.id));
        const formulaCount = (bundle.formulasByTopic.get(t.id) || []).length;

        let attempted = 0;
        let correct = 0;
        for (const a of state.attempts) {
          if (
            (a.question_kind === 'pyq' && pyqIds.has(a.question_id)) ||
            (a.question_kind === 'practice' && pracIds.has(a.question_id))
          ) {
            attempted++;
            correct += a.is_correct ? 1 : 0;
          }
        }

        return {
          id: t.id,
          slug: t.slug,
          orderIndex: t.order_index,
          title: t.title,
          officialPhrase: t.official_phrase,
          summary: t.summary,
          highYieldWeight: t.high_yield_weight,
          completed: Boolean(p.completed),
          bookmarked: Boolean(p.bookmarked),
          needsRevision: Boolean(p.needs_revision),
          lastStudiedAt: p.last_studied_at || null,
          studySeconds: p.study_seconds || 0,
          subtopics,
          pyqCount: pyqIds.size,
          practiceCount: pracIds.size,
          formulaCount,
          attemptedCount: attempted,
          correctCount: correct,
          accuracyPct: attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null
        };
      })
      .filter(t => {
        if (!searchQ) return true;
        if (t.title.toLowerCase().includes(searchQ)) return true;
        if (t.officialPhrase.toLowerCase().includes(searchQ)) return true;
        return t.subtopics.some(st => st.title.toLowerCase().includes(searchQ));
      });

    const completedCount = unitTopics.filter(t => state.progress[t.id]?.completed).length;

    return {
      unit: {
        id: unit.id,
        unitNumber: unit.unit_number,
        romanNumeral: unit.roman_numeral,
        title: unit.title,
        questionWeightage: unit.question_weightage,
        officialSyllabusText: unit.official_syllabus_text,
        description: unit.description,
        totalTopics: unitTopics.length,
        completedTopics: completedCount,
        completionPct: unitTopics.length > 0 ? Math.round((completedCount / unitTopics.length) * 100) : 0
      },
      topics: enrichedTopics
    };
  },

  async getTopic(slug, year = '') {
    const bundle = await getBundle();
    const state = loadState();
    const topic = bundle.topicBySlug.get(slug);
    if (!topic) throw new Error('Topic not found');
    const unit = bundle.unitById.get(topic.unit_id);

    const nowIso = new Date().toISOString();
    const existing = state.progress[topic.id] || {
      completed: false,
      completed_at: null,
      bookmarked: false,
      needs_revision: false,
      study_seconds: 0
    };
    state.progress[topic.id] = { ...existing, last_studied_at: nowIso };
    saveState(state);

    const subtopics = bundle.subtopicsByTopic.get(topic.id) || [];
    const exp = bundle.expByTopicId.get(topic.id) || null;
    const formulas = (bundle.formulasByTopic.get(topic.id) || []).map(f => ({
      id: f.id,
      title: f.title,
      formulaLatex: f.formulaLatex,
      symbols: f.symbols || [],
      unitsNote: f.unitsNote || '',
      shortcutTip: f.shortcutTip || '',
      isHighYield: Boolean(f.isHighYield),
      bookmarked: hasBookmark(state, 'formula', f.id),
      inRevision: hasRevision(state, 'formula', f.id)
    }));

    const topicPyqIds = new Set(bundle.mappings.filter(m => m.topic_id === topic.id).map(m => m.pyq_id));
    const yrNum = ['2024', '2025', '2026'].includes(String(year)) ? Number(year) : null;
    const pyqRows = Array.from(topicPyqIds)
      .map(id => bundle.pyqById.get(id))
      .filter(Boolean)
      .filter(pq => {
        if (!yrNum) return true;
        return (bundle.sourcesByPyq.get(pq.id) || []).some(s => s.exam_year === yrNum);
      })
      .sort((a, b) => {
        const sa = (bundle.sourcesByPyq.get(a.id) || [])[0];
        const sb = (bundle.sourcesByPyq.get(b.id) || [])[0];
        const ka = sa ? sa.exam_year * 1000 + sa.question_number : 9999999;
        const kb = sb ? sb.exam_year * 1000 + sb.question_number : 9999999;
        return ka - kb;
      });

    const allOrdered = [...bundle.topics].sort((a, b) => {
      const ua = bundle.unitById.get(a.unit_id)?.unit_number || 0;
      const ub = bundle.unitById.get(b.unit_id)?.unit_number || 0;
      if (ua !== ub) return ua - ub;
      return a.order_index - b.order_index;
    });
    const idx = allOrdered.findIndex(t => t.id === topic.id);
    const prevRaw = idx > 0 ? allOrdered[idx - 1] : null;
    const nextRaw = idx >= 0 && idx < allOrdered.length - 1 ? allOrdered[idx + 1] : null;

    const p = state.progress[topic.id];

    return {
      topic: {
        id: topic.id,
        slug: topic.slug,
        title: topic.title,
        officialPhrase: topic.official_phrase,
        summary: topic.summary,
        highYieldWeight: topic.high_yield_weight,
        unitId: topic.unit_id,
        unitNumber: unit?.unit_number,
        romanNumeral: unit?.roman_numeral,
        unitTitle: unit?.title,
        questionWeightage: unit?.question_weightage
      },
      subtopics,
      progress: {
        completed: Boolean(p.completed),
        completedAt: p.completed_at || null,
        bookmarked: Boolean(p.bookmarked),
        needsRevision: Boolean(p.needs_revision),
        lastStudiedAt: p.last_studied_at || null,
        studySeconds: p.study_seconds || 0
      },
      explanation: exp
        ? {
            conceptOverview: exp.conceptOverview,
            fundamentalsToAe: exp.fundamentalsToAe,
            tamilExplanation: exp.tamilExplanation,
            workingPrinciples: exp.workingPrinciples,
            applications: exp.applications,
            comparisons: exp.comparisons || [],
            diagrams: exp.diagrams || [],
            solvedExamples: exp.solvedExamples || [],
            examPoints: exp.examPoints || [],
            commonMistakes: exp.commonMistakes || [],
            quickRevisionNotes: exp.quickRevisionNotes || ''
          }
        : null,
      formulas,
      pyqs: pyqRows.map(r => formatPyqRow(bundle, state, r)),
      practiceCount: bundle.practiceQuestions.filter(pq => pq.topic_id === topic.id).length,
      prevTopic: prevRaw
        ? {
            slug: prevRaw.slug,
            title: prevRaw.title,
            unit_number: bundle.unitById.get(prevRaw.unit_id)?.unit_number
          }
        : null,
      nextTopic: nextRaw
        ? {
            slug: nextRaw.slug,
            title: nextRaw.title,
            unit_number: bundle.unitById.get(nextRaw.unit_id)?.unit_number
          }
        : null
    };
  },

  async updateTopicProgress(slug, payload) {
    const bundle = await getBundle();
    const state = loadState();
    const topic = bundle.topicBySlug.get(slug);
    if (!topic) throw new Error('Topic not found');

    const prev = state.progress[topic.id] || {
      completed: false,
      completed_at: null,
      bookmarked: false,
      needs_revision: false,
      study_seconds: 0
    };
    const nowIso = new Date().toISOString();
    const completed = payload.completed !== undefined ? Boolean(payload.completed) : Boolean(prev.completed);
    const completed_at = payload.completed !== undefined ? (completed ? nowIso : null) : prev.completed_at;
    const bookmarked = payload.bookmarked !== undefined ? Boolean(payload.bookmarked) : Boolean(prev.bookmarked);
    const needs_revision = payload.needsRevision !== undefined ? Boolean(payload.needsRevision) : Boolean(prev.needs_revision);
    const addSec = Number(payload.addStudySeconds || 0);

    state.progress[topic.id] = {
      completed,
      completed_at,
      bookmarked,
      needs_revision,
      last_studied_at: nowIso,
      study_seconds: (prev.study_seconds || 0) + addSec
    };

    if (payload.bookmarked !== undefined) {
      const idx = state.bookmarks.findIndex(b => b.item_type === 'topic' && b.item_id === topic.id);
      if (bookmarked && idx === -1) state.bookmarks.push({ item_type: 'topic', item_id: topic.id, note: '', created_at: nowIso });
      if (!bookmarked && idx !== -1) state.bookmarks.splice(idx, 1);
    }
    if (payload.needsRevision !== undefined) {
      const idx = state.revisionItems.findIndex(r => r.item_type === 'topic' && r.item_id === topic.id);
      if (needs_revision && idx === -1) {
        state.revisionItems.push({ item_type: 'topic', item_id: topic.id, note: '', review_count: 0, last_reviewed_at: null, created_at: nowIso });
      }
      if (!needs_revision && idx !== -1) state.revisionItems.splice(idx, 1);
    }

    const topicsDelta = !prev.completed && completed ? 1 : 0;
    if (topicsDelta > 0 || addSec > 0) {
      recordDailyActivity(state, { topicsDelta, secondsDelta: addSec });
    }
    saveState(state);
    emitSyllabusStateChanged('progress');

    const updated = state.progress[topic.id];
    return {
      completed: updated.completed,
      completedAt: updated.completed_at,
      bookmarked: updated.bookmarked,
      needsRevision: updated.needs_revision,
      lastStudiedAt: updated.last_studied_at,
      studySeconds: updated.study_seconds
    };
  },

  async generateTopicPractice(slug, limit = 15) {
    const bundle = await getBundle();
    const state = loadState();
    const topic = bundle.topicBySlug.get(slug);
    if (!topic) throw new Error('Topic not found');

    const cap = Math.min(Number(limit || 15), 40);
    const pyqIds = Array.from(new Set(bundle.mappings.filter(m => m.topic_id === topic.id).map(m => m.pyq_id)));
    const formattedPyqs = pyqIds
      .map(id => bundle.pyqById.get(id))
      .filter(Boolean)
      .map(r => formatPyqRow(bundle, state, r));

    const unattemptedPyqs = formattedPyqs.filter(q => !q.latestAttempt);
    const incorrectPyqs = formattedPyqs.filter(q => q.latestAttempt && !q.latestAttempt.is_correct);
    const otherPyqs = formattedPyqs.filter(q => q.latestAttempt && q.latestAttempt.is_correct);

    const generatedRows = shuffle(bundle.practiceQuestions.filter(r => r.topic_id === topic.id)).map(r => ({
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
      mappings: [{ unit_id: r.unit_id, topic_id: r.topic_id, topic_title: topic.title }]
    }));

    const selected = [];
    const pushUnique = (list, tag) => {
      for (const item of list) {
        if (selected.length >= cap) break;
        if (!selected.some(s => s.kind === item.kind && s.id === item.id)) {
          selected.push({ ...item, selectionReason: tag });
        }
      }
    };

    pushUnique(incorrectPyqs, 'Previously Incorrect PYQ');
    pushUnique(unattemptedPyqs, 'Unattempted Original PYQ');
    pushUnique(generatedRows, 'Generated Syllabus Practice');
    pushUnique(otherPyqs, 'Original PYQ Review');

    return { topicId: topic.id, topicTitle: topic.title, questions: selected };
  },

  async getTopicsIndex() {
    const bundle = await getBundle();
    const topics = [...bundle.topics]
      .sort((a, b) => {
        const ua = bundle.unitById.get(a.unit_id)?.unit_number || 0;
        const ub = bundle.unitById.get(b.unit_id)?.unit_number || 0;
        return ua !== ub ? ua - ub : a.order_index - b.order_index;
      })
      .map(t => {
        const u = bundle.unitById.get(t.unit_id);
        return {
          id: t.id,
          slug: t.slug,
          title: t.title,
          unit_id: t.unit_id,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          unit_title: u?.title
        };
      });
    const subtopics = bundle.subtopics.map(s => ({ id: s.id, topic_id: s.topic_id, title: s.title }));
    return { topics, subtopics };
  },

  async getPyqs(params = {}) {
    const bundle = await getBundle();
    const state = loadState();
    const year = params.year && params.year !== 'all' ? String(params.year) : '';
    const unit = params.unit && params.unit !== 'all' ? Number(params.unit) : null;
    const topicId = params.topicId && params.topicId !== 'all' ? Number(params.topicId) : null;
    const status = params.status || 'all';
    const verification = params.verification || 'all';
    const hasDiagramOnly = params.hasDiagram === '1' || params.hasDiagram === 'true' || params.hasDiagram === true;
    const q = (params.q || '').trim().toLowerCase();
    const page = Math.max(1, Number(params.page || 1));
    const limit = Math.min(50, Math.max(1, Number(params.limit || 20)));

    const filtered = bundle.pyqQuestions.filter(pq => {
      const sources = bundle.sourcesByPyq.get(pq.id) || [];
      const maps = bundle.mappingsByPyq.get(pq.id) || [];

      if (year && ['2024', '2025', '2026'].includes(year)) {
        if (!sources.some(s => s.exam_year === Number(year))) return false;
      }
      if (unit && unit >= 1 && unit <= 10) {
        if (!maps.some(m => m.unit_id === unit)) return false;
      }
      if (topicId && topicId > 0) {
        if (!maps.some(m => m.topic_id === topicId)) return false;
      }
      if (verification !== 'all' && pq.verification_status !== verification) {
        return false;
      }
      if (hasDiagramOnly && !pq.has_diagram) {
        return false;
      }
      if (q) {
        const qNum = Number(q);
        const textMatch = pq.question_text.toLowerCase().includes(q);
        if (Number.isInteger(qNum) && qNum >= 1 && qNum <= 200) {
          if (!textMatch && !sources.some(s => s.question_number === qNum)) return false;
        } else {
          const opts = Object.values(bundle.optionsByPyq.get(pq.id) || {});
          if (!textMatch && !opts.some(o => String(o).toLowerCase().includes(q))) return false;
        }
      }

      if (status !== 'all') {
        const latest = getLatestAttempt(state, 'pyq', pq.id);
        if (status === 'attempted' && !latest) return false;
        if (status === 'unattempted' && latest) return false;
        if (status === 'correct' && (!latest || !latest.is_correct)) return false;
        if (status === 'incorrect' && (!latest || latest.is_correct)) return false;
        if (status === 'bookmarked' && !hasBookmark(state, 'pyq', pq.id)) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      const ka = Math.min(...(bundle.sourcesByPyq.get(a.id) || []).map(s => s.exam_year * 1000 + s.question_number), 9999999);
      const kb = Math.min(...(bundle.sourcesByPyq.get(b.id) || []).map(s => s.exam_year * 1000 + s.question_number), 9999999);
      return ka - kb;
    });

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const items = filtered.slice(offset, offset + limit).map(r => formatPyqRow(bundle, state, r));

    return {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items
    };
  },

  async submitAttempt(payload) {
    const bundle = await getBundle();
    const state = loadState();
    const { questionKind, questionId, selectedOption, practiceMode = 'instant', timeSpentSeconds = 0 } = payload;
    if (!['pyq', 'practice'].includes(questionKind) || !questionId || !['A', 'B', 'C', 'D', 'E'].includes(selectedOption)) {
      throw new Error('Invalid attempt payload');
    }

    let correctOption = null;
    let explanation = '';
    let verificationStatus = 'verified';

    if (questionKind === 'pyq') {
      const q = bundle.pyqById.get(Number(questionId));
      if (!q) throw new Error('PYQ not found');
      correctOption = q.verified_answer;
      explanation = q.explanation;
      verificationStatus = q.verification_status;
    } else {
      const q = bundle.practiceById.get(Number(questionId));
      if (!q) throw new Error('Practice question not found');
      correctOption = q.correct_option;
      explanation = q.explanation;
    }

    const isCorrect = correctOption ? (selectedOption === correctOption ? 1 : 0) : 0;
    state.attempts.push({
      id: state.nextIds.attempt++,
      question_kind: questionKind,
      question_id: Number(questionId),
      selected_option: selectedOption,
      is_correct: isCorrect,
      time_spent_seconds: Number(timeSpentSeconds || 0),
      practice_mode: practiceMode,
      mock_attempt_id: null,
      attempted_at: new Date().toISOString()
    });
    recordDailyActivity(state, { questionsDelta: 1, correctDelta: isCorrect, secondsDelta: Number(timeSpentSeconds || 0) });
    saveState(state);
    emitSyllabusStateChanged('attempt');

    return {
      isCorrect: Boolean(isCorrect),
      selectedOption,
      correctOption,
      verificationStatus,
      explanation
    };
  },

  async toggleBookmark(itemType, itemId, note = '') {
    if (!['topic', 'pyq', 'formula', 'practice'].includes(itemType) || !itemId) {
      throw new Error('Invalid bookmark request');
    }
    const state = loadState();
    const id = Number(itemId);
    const idx = state.bookmarks.findIndex(b => b.item_type === itemType && b.item_id === id);
    let active = false;
    if (idx !== -1) {
      state.bookmarks.splice(idx, 1);
      if (itemType === 'topic' && state.progress[id]) {
        state.progress[id].bookmarked = false;
      }
    } else {
      state.bookmarks.push({ item_type: itemType, item_id: id, note, created_at: new Date().toISOString() });
      if (itemType === 'topic') {
        state.progress[id] = { ...(state.progress[id] || {}), bookmarked: true };
      }
      active = true;
    }
    saveState(state);
    emitSyllabusStateChanged('bookmark');
    return { active };
  },

  async toggleRevision(itemType, itemId, extra = {}) {
    if (!['topic', 'pyq', 'formula'].includes(itemType) || !itemId) {
      throw new Error('Invalid revision request');
    }
    const state = loadState();
    const id = Number(itemId);
    const idx = state.revisionItems.findIndex(r => r.item_type === itemType && r.item_id === id);
    if (extra.markReviewed && idx !== -1) {
      state.revisionItems[idx].review_count = (state.revisionItems[idx].review_count || 0) + 1;
      state.revisionItems[idx].last_reviewed_at = new Date().toISOString();
      saveState(state);
      return { active: true, reviewed: true };
    }

    let active = false;
    if (idx !== -1) {
      state.revisionItems.splice(idx, 1);
      if (itemType === 'topic' && state.progress[id]) {
        state.progress[id].needs_revision = false;
      }
    } else {
      state.revisionItems.push({
        item_type: itemType,
        item_id: id,
        note: extra.note || '',
        review_count: 0,
        last_reviewed_at: null,
        created_at: new Date().toISOString()
      });
      if (itemType === 'topic') {
        state.progress[id] = { ...(state.progress[id] || {}), needs_revision: true };
      }
      active = true;
    }
    saveState(state);
    emitSyllabusStateChanged('revision');
    return { active };
  },

  async getRevision(topicIds = []) {
    const bundle = await getBundle();
    const state = loadState();
    const selectedTopicIds = (topicIds || []).map(Number).filter(n => Number.isInteger(n) && n > 0);
    const topicSet = new Set(selectedTopicIds);

    const inSelected = (tid) => topicSet.size === 0 || topicSet.has(tid);

    const revisionTopics = state.revisionItems
      .filter(ri => ri.item_type === 'topic' && inSelected(ri.item_id))
      .map(ri => {
        const t = bundle.topicById.get(ri.item_id);
        if (!t) return null;
        const u = bundle.unitById.get(t.unit_id);
        const exp = bundle.expByTopicId.get(t.id);
        return {
          id: t.id,
          slug: t.slug,
          title: t.title,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          unit_title: u?.title,
          quick_revision_notes: exp?.quickRevisionNotes || '',
          examPoints: exp?.examPoints || [],
          commonMistakes: exp?.commonMistakes || [],
          review_count: ri.review_count || 0,
          last_reviewed_at: ri.last_reviewed_at || null
        };
      })
      .filter(Boolean);

    const mapFormula = (f) => {
      const t = bundle.topicById.get(f.topic_id);
      const u = t ? bundle.unitById.get(t.unit_id) : null;
      return {
        id: f.id,
        title: f.title,
        formulaLatex: f.formulaLatex,
        symbols: f.symbols || [],
        unitsNote: f.unitsNote || '',
        shortcutTip: f.shortcutTip || '',
        isHighYield: Boolean(f.isHighYield),
        topicId: f.topic_id,
        topicSlug: t?.slug,
        topicTitle: t?.title,
        unitNumber: u?.unit_number,
        romanNumeral: u?.roman_numeral
      };
    };

    const bookmarkedFormulas = bundle.formulas
      .filter(f => (hasBookmark(state, 'formula', f.id) || hasRevision(state, 'formula', f.id)) && inSelected(f.topic_id))
      .map(mapFormula);

    const highYieldFormulas = bundle.formulas
      .filter(f => f.isHighYield && inSelected(f.topic_id))
      .slice(0, 120)
      .map(mapFormula);

    const incorrectPyqs = bundle.pyqQuestions
      .filter(pq => {
        const latest = getLatestAttempt(state, 'pyq', pq.id);
        if (!latest || latest.is_correct) return false;
        if (topicSet.size > 0 && !(bundle.mappingsByPyq.get(pq.id) || []).some(m => topicSet.has(m.topic_id))) return false;
        return true;
      })
      .slice(0, 100)
      .map(r => formatPyqRow(bundle, state, r));

    const attemptedPyqs = bundle.pyqQuestions
      .filter(pq => {
        const latest = getLatestAttempt(state, 'pyq', pq.id);
        if (!latest) return false;
        if (topicSet.size > 0 && !(bundle.mappingsByPyq.get(pq.id) || []).some(m => topicSet.has(m.topic_id))) return false;
        return true;
      })
      .slice(0, 100)
      .map(r => formatPyqRow(bundle, state, r));

    const allTopics = [...bundle.topics]
      .sort((a, b) => {
        const ua = bundle.unitById.get(a.unit_id)?.unit_number || 0;
        const ub = bundle.unitById.get(b.unit_id)?.unit_number || 0;
        return ua !== ub ? ua - ub : a.order_index - b.order_index;
      })
      .map(t => {
        const u = bundle.unitById.get(t.unit_id);
        return { id: t.id, slug: t.slug, title: t.title, unit_number: u?.unit_number, roman_numeral: u?.roman_numeral };
      });

    const importantNotes = bundle.topics
      .filter(t => {
        if (!bundle.expByTopicId.has(t.id)) return false;
        if (topicSet.size > 0) return topicSet.has(t.id);
        return Boolean(state.progress[t.id]?.bookmarked || state.progress[t.id]?.needs_revision);
      })
      .map(t => {
        const u = bundle.unitById.get(t.unit_id);
        const exp = bundle.expByTopicId.get(t.id);
        return {
          topic_id: t.id,
          slug: t.slug,
          title: t.title,
          unit_number: u?.unit_number,
          roman_numeral: u?.roman_numeral,
          quick_revision_notes: exp?.quickRevisionNotes || '',
          examPoints: exp?.examPoints || [],
          commonMistakes: exp?.commonMistakes || []
        };
      });

    return {
      allTopics,
      selectedTopicIds,
      revisionTopics,
      bookmarkedFormulas,
      highYieldFormulas,
      importantNotes,
      incorrectPyqs,
      attemptedPyqs
    };
  },

  async createPracticeExam(config) {
    const bundle = await getBundle();
    const state = loadState();
    const {
      mode,
      unitNumber,
      topicId,
      subtopicId,
      year,
      unitNumbers = [],
      count = 25,
      sourceMix = 'mixed',
      paperSlug = '',
      matchScope = 'matched'
    } = config;

    const refs = [];
    const addRef = (kind, id) => {
      if (!refs.some(r => r.kind === kind && String(r.id) === String(id))) refs.push({ kind, id });
    };

    const pickExtraForUnits = (uNums, need, scope = 'matched') => {
      const allowed = uNums.length > 0 ? new Set(uNums.map(Number)) : null;
      const pool = (bundle.extraPyqList || []).filter((q) => {
        if (scope === 'matched' && q.inSyllabus === false) return false;
        if (scope === 'unmatched' && q.inSyllabus !== false) return false;
        if (scope !== 'unmatched' && allowed && !allowed.has(Number(q.unitNumber))) return false;
        return Boolean((q.verifiedAnswer || q.pdfTick) && q.options && Object.keys(q.options).length >= 2);
      });
      return shuffle(pool).slice(0, need).map((q) => String(q.id));
    };

    let title = 'Practice Test';
    let durationSeconds = 1200;

    if (mode === 'drive_pyq' && paperSlug) {
      const scope = ['matched', 'unmatched', 'all'].includes(matchScope) ? matchScope : 'all';
      const driveItems = (bundle.extraPyqList || [])
        .filter((q) => {
          if (q.paperSlug !== String(paperSlug)) return false;
          if (scope === 'matched' && q.inSyllabus === false) return false;
          if (scope === 'unmatched' && q.inSyllabus !== false) return false;
          return Boolean(q.options && Object.keys(q.options).length >= 2);
        })
        .sort((a, b) => Number(a.questionNumber || 0) - Number(b.questionNumber || 0));
      driveItems.forEach(q => addRef('extra_pyq', String(q.id)));
      const scopeLabel = scope === 'matched' ? 'Matched' : scope === 'unmatched' ? 'Unmatched' : 'All Questions';
      title = `TNPSC Drive PYQ Paper (${paperSlug} · ${scopeLabel} · ${refs.length} Qs)`;
      durationSeconds = Math.max(15, refs.length) * 54;
    } else if (mode === 'full_mock') {
      const useExtra = ['extra_pyq_only', 'all_pyq_combined', 'all_with_extra_pyq', 'all_with_yct_and_extra'].includes(sourceMix);
      const useCore = !['generated_only', 'yct_only', 'extra_pyq_only'].includes(sourceMix);
      const useGen = !['pyq_only', 'yct_only', 'extra_pyq_only', 'all_pyq_combined'].includes(sourceMix);

      for (const u of bundle.units) {
        const target = u.question_weightage;
        const unitStartLen = refs.length;
        const pyqTarget = !useCore
          ? 0
          : sourceMix === 'pyq_only'
            ? target
            : sourceMix === 'all_pyq_combined'
              ? Math.ceil(target * 0.4)
              : ['all_with_extra_pyq', 'all_with_yct_and_extra', 'all_with_yct'].includes(sourceMix)
                ? Math.ceil(target * 0.35)
                : Math.ceil(target * 0.7);

        if (pyqTarget > 0) {
          shuffle(
            bundle.pyqQuestions.filter(pq => {
              if (!pq.verified_answer) return false;
              return (bundle.mappingsByPyq.get(pq.id) || []).some(m => m.unit_id === u.id && m.is_primary === 1);
            })
          ).slice(0, pyqTarget).forEach(p => {
            if (refs.length - unitStartLen < target) addRef('pyq', p.id);
          });
        }

        if (useExtra && refs.length - unitStartLen < target) {
          const extraNeed =
            sourceMix === 'extra_pyq_only'
              ? target
              : sourceMix === 'all_pyq_combined'
                ? target - (refs.length - unitStartLen)
                : Math.max(1, Math.ceil(target * 0.35));
          pickExtraForUnits([u.unit_number], extraNeed, 'matched').forEach(eid => {
            if (refs.length - unitStartLen < target) addRef('extra_pyq', eid);
          });
        }

        if (useGen && refs.length - unitStartLen < target) {
          shuffle(bundle.practiceQuestions.filter(g => g.unit_id === u.id))
            .slice(0, target - (refs.length - unitStartLen))
            .forEach(g => addRef('practice', g.id));
        }

        if (useCore && refs.length - unitStartLen < target) {
          shuffle(
            bundle.pyqQuestions.filter(pq => {
              if (!pq.verified_answer) return false;
              return (bundle.mappingsByPyq.get(pq.id) || []).some(m => m.unit_id === u.id);
            })
          ).slice(0, target - (refs.length - unitStartLen)).forEach(p => addRef('pyq', p.id));
        }
        if (useExtra && refs.length - unitStartLen < target) {
          pickExtraForUnits([u.unit_number], target - (refs.length - unitStartLen), 'matched')
            .forEach(eid => addRef('extra_pyq', eid));
        }
      }
      refs.splice(200);
      title = 'Full 200-Question AE Code 400 Mock Examination';
      durationSeconds = 180 * 60;
    } else if (mode === 'year_pyq') {
      const yr = Number(year || 2024);
      const yrSources = bundle.pyqSources
        .filter(s => s.exam_year === yr)
        .sort((a, b) => a.question_number - b.question_number);
      yrSources.forEach(s => addRef('pyq', s.pyq_id));
      title = `TNPSC Code 400 — ${yr} Original PYQ Paper (${refs.length} Qs)`;
      durationSeconds = Math.max(15, refs.length) * 54;
    } else if (mode === 'incorrect') {
      bundle.pyqQuestions
        .filter(pq => {
          const l = getLatestAttempt(state, 'pyq', pq.id);
          return l && !l.is_correct;
        })
        .slice(0, count)
        .forEach(p => addRef('pyq', p.id));
      bundle.practiceQuestions
        .filter(pr => {
          const l = getLatestAttempt(state, 'practice', pr.id);
          return l && !l.is_correct;
        })
        .slice(0, Math.max(0, count - refs.length))
        .forEach(p => addRef('practice', p.id));
      title = 'Incorrect Questions Revision Test';
      durationSeconds = Math.max(10, refs.length * 60);
    } else if (mode === 'bookmarked') {
      state.bookmarks.filter(b => b.item_type === 'pyq').slice(0, count).forEach(b => addRef('pyq', b.item_id));
      state.bookmarks
        .filter(b => b.item_type === 'practice')
        .slice(0, Math.max(0, count - refs.length))
        .forEach(b => addRef('practice', b.item_id));
      title = 'Bookmarked Questions Practice Test';
      durationSeconds = Math.max(10, refs.length * 60);
    } else {
      const targetCount = Math.min(200, Math.max(5, Number(count || 20)));
      const unitIds =
        mode === 'unit' && unitNumber
          ? [bundle.unitByNum.get(Number(unitNumber))?.id].filter(Boolean)
          : mode === 'mixed' && Array.isArray(unitNumbers) && unitNumbers.length > 0
            ? unitNumbers.map(n => bundle.unitByNum.get(Number(n))?.id).filter(Boolean)
            : [];
      const selectedUnitNums =
        mode === 'unit' && unitNumber
          ? [Number(unitNumber)]
          : mode === 'mixed' && Array.isArray(unitNumbers) && unitNumbers.length > 0
            ? unitNumbers.map(Number)
            : [];

      let pyqPool = bundle.pyqQuestions.filter(pq => Boolean(pq.verified_answer));
      let pracPool = [...bundle.practiceQuestions];

      if (mode === 'topic' && topicId) {
        const tid = Number(topicId);
        pyqPool = pyqPool.filter(pq => (bundle.mappingsByPyq.get(pq.id) || []).some(m => m.topic_id === tid));
        pracPool = pracPool.filter(g => g.topic_id === tid);
      } else if (mode === 'subtopic' && subtopicId) {
        const sid = Number(subtopicId);
        pyqPool = pyqPool.filter(pq => (bundle.mappingsByPyq.get(pq.id) || []).some(m => m.subtopic_id === sid));
        pracPool = pracPool.filter(g => g.subtopic_id === sid);
      } else if (unitIds.length > 0) {
        const idSet = new Set(unitIds);
        pyqPool = pyqPool.filter(pq => (bundle.mappingsByPyq.get(pq.id) || []).some(m => idSet.has(m.unit_id)));
        pracPool = pracPool.filter(g => idSet.has(g.unit_id));
      }

      if (sourceMix === 'extra_pyq_only') {
        pickExtraForUnits(selectedUnitNums, targetCount, 'matched').forEach(eid => addRef('extra_pyq', eid));
      } else {
        const useExtra = ['all_pyq_combined', 'all_with_extra_pyq', 'all_with_yct_and_extra'].includes(sourceMix);
        const useGen = !['pyq_only', 'all_pyq_combined'].includes(sourceMix);

        if (sourceMix !== 'generated_only') {
          const coreCap =
            sourceMix === 'all_pyq_combined'
              ? Math.ceil(targetCount * 0.45)
              : sourceMix === 'all_with_extra_pyq'
                ? Math.ceil(targetCount * 0.4)
                : sourceMix === 'all_with_yct_and_extra'
                  ? Math.ceil(targetCount * 0.35)
                  : targetCount;
          shuffle(pyqPool).slice(0, coreCap).forEach(p => addRef('pyq', p.id));
        }

        if (useExtra && refs.length < targetCount) {
          const extraNeed =
            sourceMix === 'all_pyq_combined'
              ? targetCount - refs.length
              : Math.max(1, Math.ceil(targetCount * 0.4));
          pickExtraForUnits(selectedUnitNums, extraNeed, 'matched').forEach(eid => addRef('extra_pyq', eid));
        }

        if (useGen && refs.length < targetCount) {
          shuffle(pracPool).slice(0, targetCount - refs.length).forEach(g => addRef('practice', g.id));
        }

        if (useExtra && refs.length < targetCount) {
          pickExtraForUnits(selectedUnitNums, targetCount - refs.length, 'matched').forEach(eid => addRef('extra_pyq', eid));
        }
      }

      if (mode === 'subtopic' && subtopicId && refs.length < 5) {
        const st = bundle.subtopicById.get(Number(subtopicId));
        if (st) {
          shuffle(bundle.mappings.filter(m => m.topic_id === st.topic_id))
            .slice(0, targetCount - refs.length)
            .forEach(m => addRef('pyq', m.pyq_id));
          if (refs.length < targetCount) {
            shuffle(bundle.practiceQuestions.filter(g => g.topic_id === st.topic_id))
              .slice(0, targetCount - refs.length)
              .forEach(g => addRef('practice', g.id));
          }
        }
      }

      const labelMap = {
        topic: 'Topic-Wise Practice Test',
        subtopic: 'Subtopic-Wise Practice Test',
        unit: `Unit ${unitNumber} Practice Test`,
        mixed: 'Mixed-Unit Practice Test'
      };
      title = labelMap[mode] || 'Practice Test';
      durationSeconds = Math.max(10, refs.length) * 60;
    }

    if (refs.length === 0) {
      throw new Error('No matching questions found for this practice configuration.');
    }

    const mockTestId = state.nextIds.mockTest++;
    const attemptId = state.nextIds.mockAttempt++;
    const nowIso = new Date().toISOString();

    state.mockTests.push({
      id: mockTestId,
      title,
      mode: mode || 'mixed',
      config,
      questionRefs: refs,
      total_questions: refs.length,
      duration_seconds: durationSeconds,
      created_at: nowIso
    });

    state.mockAttempts.push({
      id: attemptId,
      mock_test_id: mockTestId,
      status: 'in_progress',
      started_at: nowIso,
      submitted_at: null,
      time_taken_seconds: 0,
      remaining_seconds: durationSeconds,
      current_index: 0,
      answers: {},
      review_flags: {},
      score: 0,
      correct_count: 0,
      incorrect_count: 0,
      unanswered_count: 0,
      accuracy_pct: 0,
      unit_breakdown: [],
      weak_topics: []
    });

    saveState(state);
    emitSyllabusStateChanged('exam_create');

    return {
      attemptId,
      mockTestId,
      title,
      totalQuestions: refs.length,
      durationSeconds
    };
  },

  async getPracticeAttempts() {
    const state = loadState();
    const attempts = [...state.mockAttempts]
      .sort((a, b) => b.id - a.id)
      .slice(0, 30)
      .map(mta => {
        const mt = state.mockTests.find(m => m.id === mta.mock_test_id);
        return {
          id: mta.id,
          title: mt?.title || 'Mock Test',
          mode: mt?.mode || 'mixed',
          total_questions: mt?.total_questions || 0,
          status: mta.status,
          score: mta.score,
          correct_count: mta.correct_count,
          incorrect_count: mta.incorrect_count,
          unanswered_count: mta.unanswered_count,
          accuracy_pct: mta.accuracy_pct,
          time_taken_seconds: mta.time_taken_seconds,
          started_at: mta.started_at,
          submitted_at: mta.submitted_at
        };
      });
    return { attempts };
  },

  async getPracticeAttempt(id) {
    const bundle = await getBundle();
    const state = loadState();
    return formatAttemptResponse(bundle, state, id);
  },

  async savePracticeProgress(id, payload) {
    const state = loadState();
    const row = state.mockAttempts.find(a => a.id === Number(id));
    if (!row) throw new Error('Exam attempt not found');
    if (row.status === 'submitted') throw new Error('Attempt already submitted');

    if (payload.answers) row.answers = payload.answers;
    if (payload.reviewFlags) row.review_flags = payload.reviewFlags;
    if (payload.currentIndex !== undefined) row.current_index = Number(payload.currentIndex);
    if (payload.remainingSeconds !== undefined) row.remaining_seconds = Number(payload.remainingSeconds);
    if (payload.timeTakenSeconds !== undefined) row.time_taken_seconds = Number(payload.timeTakenSeconds);

    saveState(state);
    return { ok: true };
  },

  async submitPracticeExam(id, payload) {
    const bundle = await getBundle();
    const state = loadState();
    const row = state.mockAttempts.find(a => a.id === Number(id));
    if (!row) throw new Error('Exam attempt not found');
    if (row.status === 'submitted') return formatAttemptResponse(bundle, state, id);
    const mt = state.mockTests.find(m => m.id === row.mock_test_id);

    const answers = payload.answers || row.answers || {};
    const reviewFlags = payload.reviewFlags || row.review_flags || {};
    const timeTakenSeconds = Number(
      payload.timeTakenSeconds ?? Math.max(0, (mt?.duration_seconds || 0) - (payload.remainingSeconds ?? row.remaining_seconds))
    );

    const questions = (mt?.questionRefs || []).map(r => hydrateQuestionForExam(bundle, r, true)).filter(Boolean);
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    const unitStats = new Map();
    const topicStats = new Map();
    const nowIso = new Date().toISOString();

    for (const q of questions) {
      const selected = answers[q.key];
      const pm = q.mappings?.[0];
      if (pm) {
        if (!unitStats.has(pm.unit_id)) {
          unitStats.set(pm.unit_id, {
            unitId: pm.unit_id,
            unitNumber: pm.unit_number,
            romanNumeral: pm.roman_numeral,
            total: 0,
            correct: 0,
            incorrect: 0,
            unanswered: 0
          });
        }
        unitStats.get(pm.unit_id).total += 1;

        if (!topicStats.has(pm.topic_id)) {
          topicStats.set(pm.topic_id, {
            topicId: pm.topic_id,
            topicTitle: pm.topic_title,
            unitNumber: pm.unit_number,
            total: 0,
            correct: 0,
            incorrect: 0
          });
        }
        topicStats.get(pm.topic_id).total += 1;
      }

      if (!selected || selected === 'E') {
        unansweredCount += 1;
        if (pm) unitStats.get(pm.unit_id).unanswered += 1;
        continue;
      }

      const isCorrect = q.correctOption && selected === q.correctOption ? 1 : 0;
      if (isCorrect) {
        correctCount += 1;
        if (pm) {
          unitStats.get(pm.unit_id).correct += 1;
          topicStats.get(pm.topic_id).correct += 1;
        }
      } else {
        incorrectCount += 1;
        if (pm) {
          unitStats.get(pm.unit_id).incorrect += 1;
          topicStats.get(pm.topic_id).incorrect += 1;
        }
      }

      if (q.kind === 'extra_pyq') {
        recordExtraPyqAttempt(String(q.id), selected, Boolean(isCorrect));
      }

      state.attempts.push({
        id: state.nextIds.attempt++,
        question_kind: q.kind,
        question_id: q.id,
        selected_option: selected,
        is_correct: isCorrect,
        time_spent_seconds: 0,
        practice_mode: mt?.mode || 'mixed',
        mock_attempt_id: row.id,
        attempted_at: nowIso
      });
    }

    const answeredTotal = correctCount + incorrectCount;
    row.status = 'submitted';
    row.submitted_at = nowIso;
    row.time_taken_seconds = timeTakenSeconds;
    row.remaining_seconds = 0;
    row.answers = answers;
    row.review_flags = reviewFlags;
    row.score = correctCount;
    row.correct_count = correctCount;
    row.incorrect_count = incorrectCount;
    row.unanswered_count = unansweredCount;
    row.accuracy_pct = answeredTotal > 0 ? Math.round((correctCount / answeredTotal) * 1000) / 10 : 0;
    row.unit_breakdown = Array.from(unitStats.values()).sort((a, b) => a.unitNumber - b.unitNumber);
    row.weak_topics = Array.from(topicStats.values())
      .filter(t => t.incorrect > 0)
      .sort((a, b) => b.incorrect / b.total - a.incorrect / a.total)
      .slice(0, 8);

    recordDailyActivity(state, { questionsDelta: answeredTotal, correctDelta: correctCount, secondsDelta: timeTakenSeconds });
    saveState(state);
    emitSyllabusStateChanged('exam_submit');

    return formatAttemptResponse(bundle, state, id);
  }
};
