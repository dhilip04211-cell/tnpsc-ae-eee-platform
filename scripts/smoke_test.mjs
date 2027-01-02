import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}: ${err.message}`);
    failed++;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const extraPath = path.join(root, 'public', 'data', 'tnpsc-extra-pyqs.json');
const bundlePath = path.join(root, 'public', 'data', 'bundle.json');
const mathPath = path.join(root, 'src', 'utils', 'teacherMath.jsx');

const extra = JSON.parse(fs.readFileSync(extraPath, 'utf8'));
const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));

check('7 Drive PYQ bank has 1,400 total questions', () => {
  assert(Array.isArray(extra.questions), 'extra.questions must be an array');
  assert(extra.questions.length === 1400, `Expected 1400, got ${extra.questions.length}`);
});

check('7 Drive PYQs have zero OCR garble characters', () => {
  const garbleRe = /[\u0100-\u024F\u0300-\u036F]/;
  const bad = extra.questions.filter((q) => {
    const combined = `${q.questionText || ''} ${Object.values(q.options || {}).join(' ')} ${q.explanation || ''}`;
    return garbleRe.test(combined);
  });
  assert(bad.length === 0, `Found ${bad.length} OCR garble items (first: ${bad[0]?.id})`);
});

check('Unit 10 (Renewable) has no microprocessor/microcontroller questions', () => {
  const u10Bad = extra.questions.filter(
    (q) =>
      q.inSyllabus !== false &&
      Number(q.unitNumber) === 10 &&
      /\b(8085|8086|8051|microprocessor|microcontroller)\b/i.test(q.questionText || '')
  );
  assert(u10Bad.length === 0, `Found ${u10Bad.length} Unit 10 contamination items (first: ${u10Bad[0]?.id})`);
});

check('Unit 6 (Electrical Machines) has no renewable energy questions', () => {
  const u6Bad = extra.questions.filter(
    (q) =>
      q.inSyllabus !== false &&
      Number(q.unitNumber) === 6 &&
      /\b(solar cell|photovoltaic|wind turbine|fuel cell|micro\s*hydel|tidal energy|geothermal)\b/i.test(q.questionText || '')
  );
  assert(u6Bad.length === 0, `Found ${u6Bad.length} Unit 6 contamination items (first: ${u6Bad[0]?.id})`);
});

check('All matched Drive PYQs have valid unitNumber (1..10) and topic metadata', () => {
  const matched = extra.questions.filter((q) => q.inSyllabus !== false);
  assert(matched.length >= 1200, `Expected >=1200 matched, got ${matched.length}`);
  const missingMeta = matched.filter(
    (q) =>
      !(Number(q.unitNumber) >= 1 && Number(q.unitNumber) <= 10) ||
      !q.topicId ||
      !q.topicSlug ||
      !q.topicTitle
  );
  assert(
    missingMeta.length === 0,
    `Found ${missingMeta.length} matched Drive PYQs missing unit/topic metadata (first: ${missingMeta[0]?.id})`
  );
});

check('Bundle contains 10 units and 88 topics', () => {
  assert(Array.isArray(bundle.units) && bundle.units.length === 10, `Expected 10 units, got ${bundle.units?.length}`);
  assert(Array.isArray(bundle.topics) && bundle.topics.length === 88, `Expected 88 topics, got ${bundle.topics?.length}`);
});

check('All 88 topics have worked solved numerical examples', () => {
  const exps = bundle.explanations || bundle.topicExplanations || [];
  const byTopic = new Map();
  let totalExamples = 0;
  for (const e of exps) {
    let list = e.solvedExamples || e.solved_examples_json || [];
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch { list = []; }
    }
    if (Array.isArray(list) && list.length > 0) {
      byTopic.set(Number(e.topic_id || e.topicId), list.length);
      totalExamples += list.length;
    }
  }
  const missing = bundle.topics.filter((t) => !byTopic.has(Number(t.id)));
  assert(missing.length === 0, `Topics missing solved examples: ${missing.length} (first: ${missing[0]?.slug})`);
  assert(totalExamples >= 88, `Expected >=88 solved examples, got ${totalExamples}`);
  console.log(`      Total worked examples across 88 topics: ${totalExamples}`);
});

check('teacherMath.jsx helper exists and exports notebook math renderers', () => {
  const src = fs.readFileSync(mathPath, 'utf8');
  assert(src.includes('TextbookFormulaBlock'), 'Missing TextbookFormulaBlock export');
  assert(src.includes('MathInline'), 'Missing MathInline export');
});

check('Expanded Formula Bank has 300+ formulas across all 88 topics', () => {
  const formulas = bundle.formulas || [];
  assert(Array.isArray(formulas) && formulas.length >= 300, `Expected >=300 formulas, got ${formulas.length}`);
  console.log(`      Total formulas in bundle: ${formulas.length}`);
});

check('Expanded Practice MCQ Bank has 300+ questions', () => {
  const practice = bundle.practiceQuestions || bundle.practice_questions || [];
  assert(Array.isArray(practice) && practice.length >= 300, `Expected >=300 practice questions, got ${practice.length}`);
  console.log(`      Total practice MCQs in bundle: ${practice.length}`);
});

check('Core diagram PYQs filter accurately (36 items)', () => {
  const pyqs = bundle.pyqQuestions || bundle.pyqs || [];
  const diagrams = pyqs.filter((q) => Boolean(q.has_diagram || q.hasDiagram));
  assert(diagrams.length === 36, `Expected 36 core diagram PYQs, got ${diagrams.length}`);
});

check('pyqAnalytics helpers compute repeat clusters, heatmap, and predicted /300 score', async () => {
  const mod = await import('../src/utils/pyqAnalytics.js');
  const score = mod.computePredictedScore300({ totalQuestions: 200, score: 150 });
  assert(score.predicted300 === 225, `Expected predicted300=225, got ${score.predicted300}`);
  const sample = [
    { id: 'd1', unitNumber: 1, examYear: 2024, questionText: 'Thevenin equivalent resistance across open terminals of linear network', topicSlug: 'thevenin', topicTitle: 'Thevenin' },
    { id: 'd2', unitNumber: 1, examYear: 2025, questionText: 'Thevenin equivalent resistance across open terminals of linear network', topicSlug: 'thevenin', topicTitle: 'Thevenin' }
  ];
  const clusters = mod.buildRepeatClusters(sample, []);
  assert(clusters.has('drive:d1') && clusters.get('drive:d1').count === 2, 'Repeat cluster failed to detect duplicate');
  const hm = mod.buildPyqTrendHeatmap({ units: [], driveMatched: sample, driveAttempts: {}, repeatClusters: clusters });
  assert(hm.rows.length === 10 && hm.adaptiveBoosters.length >= 1, 'Heatmap failed to generate 10 rows & boosters');
});

check('Mobile viewport containment CSS rules are present', () => {
  const css = fs.readFileSync(path.join(root, 'src', 'styles.css'), 'utf8');
  assert(css.includes('100vw'), 'Missing 100vw containment rule in styles.css');
  assert(css.includes('overflow-x: clip'), 'Missing overflow-x: clip mobile containment rule in styles.css');
});

check('Resume-where-you-left-off tracker and App hook are wired', async () => {
  const tracker = await import('../src/utils/resumeTracker.js');
  assert(typeof tracker.captureAndSaveResumePosition === 'function', 'Missing captureAndSaveResumePosition');
  assert(typeof tracker.markQuestionAttended === 'function', 'Missing markQuestionAttended');
  assert(typeof tracker.scrollToResumeAnchor === 'function', 'Missing scrollToResumeAnchor');
  const appSrc = fs.readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8');
  assert(appSrc.includes('ResumeWhereLeftOff'), 'ResumeWhereLeftOff not mounted in App.jsx');
});

console.log(`\nSmoke test summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
