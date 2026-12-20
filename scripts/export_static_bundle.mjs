import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'bundle.json');

async function main() {
  let dbMod;
  try {
    dbMod = await import('../server/db.js');
  } catch (err) {
    if (fs.existsSync(OUT_PATH)) {
      console.log('node:sqlite unavailable; using committed public/data/bundle.json');
      return;
    }
    throw err;
  }

  const { getDb, initSchema, safeJsonParse } = dbMod;
  const db = initSchema(getDb());

  const unitCount = db.prepare('SELECT COUNT(*) AS cnt FROM units').get().cnt;
  if (unitCount === 0) {
    console.log('Seeding SQLite database before exporting static bundle...');
    execFileSync(process.execPath, [path.join(ROOT_DIR, 'db', 'init_db.js')], { stdio: 'inherit' });
  }

  const units = db.prepare('SELECT * FROM units ORDER BY unit_number').all();
  const topics = db.prepare('SELECT * FROM topics ORDER BY unit_id, order_index').all();
  const subtopics = db.prepare('SELECT * FROM subtopics ORDER BY topic_id, order_index').all();
  const explanations = db.prepare('SELECT * FROM topic_explanations').all().map(e => ({
    topic_id: e.topic_id,
    conceptOverview: e.concept_overview,
    fundamentalsToAe: e.fundamentals_to_ae,
    tamilExplanation: e.tamil_explanation,
    workingPrinciples: e.working_principles,
    applications: e.applications,
    comparisons: safeJsonParse(e.comparisons_json, []),
    diagrams: safeJsonParse(e.diagrams_json, []),
    solvedExamples: safeJsonParse(e.solved_examples_json, []),
    examPoints: safeJsonParse(e.exam_points_json, []),
    commonMistakes: safeJsonParse(e.common_mistakes_json, []),
    quickRevisionNotes: e.quick_revision_notes || ''
  }));
  const formulas = db.prepare('SELECT * FROM formulas ORDER BY topic_id, order_index, id').all().map(f => ({
    id: f.id,
    topic_id: f.topic_id,
    order_index: f.order_index,
    title: f.title,
    formulaLatex: f.formula_latex,
    symbols: safeJsonParse(f.symbols_json, []),
    unitsNote: f.units_note || '',
    shortcutTip: f.shortcut_tip || '',
    isHighYield: Boolean(f.is_high_yield)
  }));
  const pyqQuestions = db.prepare('SELECT * FROM pyq_questions ORDER BY id').all();
  const pyqOptions = db.prepare('SELECT pyq_id, option_key, option_text FROM pyq_options ORDER BY pyq_id, option_key').all();
  const pyqSources = db.prepare('SELECT pyq_id, exam_year, paper_code, question_number, pdf_page, continued_on_page, pdf_tick, source_pdf FROM pyq_sources ORDER BY exam_year, question_number').all();
  const mappings = db.prepare('SELECT pyq_id, unit_id, topic_id, subtopic_id, is_primary FROM question_topic_mapping ORDER BY pyq_id, is_primary DESC, unit_id, topic_id').all();
  const practiceQuestions = db.prepare('SELECT * FROM practice_questions ORDER BY id').all();

  const bundle = {
    generatedAt: new Date().toISOString(),
    units,
    topics,
    subtopics,
    explanations,
    formulas,
    pyqQuestions,
    pyqOptions,
    pyqSources,
    mappings,
    practiceQuestions
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(bundle));
  const kb = Math.round(fs.statSync(OUT_PATH).size / 1024);
  console.log(`Exported static data bundle: public/data/bundle.json (${kb} KB)`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
