import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT_DIR, 'public', 'data', 'tnpsc-extra-pyqs.json');

const API_KEY = String(process.env.GEMINI_API_KEY || '').trim();
if (!API_KEY || API_KEY.length < 20) {
  console.error('GEMINI_API_KEY is missing.');
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
});

const MODEL = 'gemini-helium';

const PAPERS = {
  'int-400-2024': {
    slug: 'int-400-2024',
    title: 'SUB Code 400 — Interview Post (12/2024)',
    shortLabel: '2024 Interview 400',
    sourcePdf: 'interview 12_2024_EEE _400.pdf',
    driveFileId: '1Yxct-cfOaF-_0BBixoFHleCSB5TK-q1H',
    category: 'SUB Code 400 Interview',
    year: 2024,
    paperCode: '400',
    localPdf: '/tmp/pyqs/interview_2024_400.pdf',
    startPage: 2,
    endPage: 59
  },
  'ceee-2024': {
    slug: 'ceee-2024',
    title: 'Combined Engineering — CEEE (23/2023 · 2024)',
    shortLabel: 'CEEE 2024',
    sourcePdf: 'combined engineering 23_2023_CEEE_2024.pdf',
    driveFileId: '15fiCiDMkE2gMC2GpNfXiFkVnqsZNQKEs',
    category: 'Combined Engineering',
    year: 2024,
    paperCode: 'CEEE',
    localPdf: '/tmp/pyqs/cese_2024.pdf',
    startPage: 3,
    endPage: 56
  },
  'ceee-2022': {
    slug: 'ceee-2022',
    title: 'Combined Engineering — CEEE (2022)',
    shortLabel: 'CEEE 2022',
    sourcePdf: 'combined engineering CEEE-2022.pdf',
    driveFileId: '1sSLeVcYTTWoVAN5jWX9w-036BAAdGShI',
    category: 'Combined Engineering',
    year: 2022,
    paperCode: 'CEEE',
    localPdf: '/tmp/pyqs/cese_2022.pdf',
    startPage: 3,
    endPage: 64
  },
  'dip-336-2024': {
    slug: 'dip-336-2024',
    title: 'Diploma EEE — Code 336 (11/2024)',
    shortLabel: 'Diploma 336 (2024)',
    sourcePdf: 'diploma 11_2024_EEE_336.pdf',
    driveFileId: '1yBGxIE_AWlglOoF9e99Xg7QZlYNgfMyZ',
    category: 'Diploma EEE',
    year: 2024,
    paperCode: '336',
    localPdf: '/tmp/pyqs/diploma_2024_336.pdf',
    startPage: 2,
    endPage: 82
  }
};

const SYLLABUS_PROMPT = `TNPSC AE Electrical & Electronics Engineering (Subject Code 400) 10-Unit Syllabus:
Unit 1: Electrical Circuits (DC/AC, theorems, transients, resonance, 3-phase, coupled circuits, two-port networks)
Unit 2: Electromagnetic Fields (electrostatics, magnetostatics, Maxwell equations, EM waves)
Unit 3: Signals & Systems (Laplace, Fourier, Z-transform, LTI systems, sampling)
Unit 4: Electrical Machines (DC machines, transformers, induction motors, synchronous machines, special machines)
Unit 5: Measurements & Instrumentation (PMMC/MI/dynamometer meters, bridges, CT/PT, wattmeter, CRO, transducers)
Unit 6: Power Systems (generation, fuel cell, solar, wind, hydro, nuclear, thermal, battery, transmission lines, cables, fault analysis, load flow, stability, switchgear & protection, HVDC)
Unit 7: Control Systems (transfer function, block diagrams, time/frequency response, Routh, root locus, Bode, Nyquist, PID, state-space)
Unit 8: Analog & Digital Electronics (diodes, BJT, MOSFET, op-amps, oscillators, Boolean, K-map, combinational, sequential, ADC/DAC, 555)
Unit 9: Power Electronics & Drives (SCR, TRIAC, MOSFET, IGBT, rectifiers, choppers, inverters, AC voltage controllers, drives)
Unit 10: Microprocessors & Microcontrollers (8085, 8086, 8051, interfacing 8255/8253/8251, memory, interrupts)`;

const SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          qNum: { type: 'integer' },
          questionText: { type: 'string' },
          optionA: { type: 'string' },
          optionB: { type: 'string' },
          optionC: { type: 'string' },
          optionD: { type: 'string' },
          pdfTick: { type: 'string', description: 'Exact printed black checkmark letter: A, B, C, or D. Empty string if no clear tick mark.' },
          y0: { type: 'number', description: 'Normalized top edge (0.0 top of page to 1.0 bottom) of this question block, including slight padding above the question number.' },
          y1: { type: 'number', description: 'Normalized bottom edge (0.0 to 1.0) just below (E) Answer not known line.' },
          inSyllabus: { type: 'boolean', description: 'True ONLY if the question belongs to one of Units 1-10 of TNPSC Code 400 EEE syllabus.' },
          unitNumber: { type: 'integer', description: '1 to 10 matching Code 400 syllabus (use 0 if inSyllabus is false).' },
          unmatchedCategory: { type: 'string', description: 'If inSyllabus is false, short label like ECE/Communication, Mechanical/Civil, General/Misc, or Diploma Extra. Empty string if inSyllabus is true.' },
          hasDiagram: { type: 'boolean' },
          explanation: { type: 'string', description: 'Concise 1-2 sentence technical explanation confirming the ticked answer.' }
        },
        required: ['qNum', 'questionText', 'optionA', 'optionB', 'optionC', 'optionD', 'pdfTick', 'y0', 'y1', 'inSyllabus', 'unitNumber', 'unmatchedCategory', 'hasDiagram', 'explanation']
      }
    }
  },
  required: ['questions']
};

async function renderPageBase64(pdfPath, pageNum) {
  const tmpFile = path.join(os.tmpdir(), `tnpsc_ext_${process.pid}_${Date.now()}_${pageNum}.jpg`);
  try {
    await execFileAsync('gs', [
      '-q', '-dNOPAUSE', '-dBATCH', '-dSAFER',
      '-sDEVICE=jpeg', '-dJPEGQ=80', '-r110',
      `-dFirstPage=${pageNum}`, `-dLastPage=${pageNum}`,
      `-sOutputFile=${tmpFile}`,
      pdfPath
    ]);
    return fs.readFileSync(tmpFile).toString('base64');
  } finally {
    try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch {}
  }
}

async function extractPage(paper, pageNum) {
  const b64 = await renderPageBase64(paper.localPdf, pageNum);
  const prompt = [
    `Extract every COMPLETE numbered multiple-choice question printed on this scanned TNPSC official booklet page (${paper.shortLabel}, PDF page ${pageNum}).`,
    `If this page is a blank/rough-work/cover/instruction page with NO questions, return {"questions": []}.`,
    `CRITICAL RULES:`,
    `1. Copy the EXACT printed English text (if bilingual English + Tamil, extract ONLY the English text for questionText and options A-D).`,
    `2. Ignore option (E) "Answer not known" from options A-D, but INCLUDE it inside the vertical bounding box [y0, y1] so the full original block shows cleanly.`,
    `3. Look carefully for the bold black printed CHECKMARK (✓) on the left of option (A), (B), (C), or (D). Record that exact letter in pdfTick. If unclear, leave pdfTick "".`,
    `4. Estimate y0 (top of question line, with ~0.015 margin above) and y1 (bottom of "(E) Answer not known" line, with ~0.015 margin below) as decimals between 0.0 (top edge) and 1.0 (bottom edge) of the image.`,
    `5. Map each question to the TNPSC Code 400 syllabus below. Set inSyllabus=true ONLY if it genuinely matches Units 1–10. (Skip pure mechanical/civil/chemistry/English/Tamil/general-studies/unrelated items.)`,
    SYLLABUS_PROMPT
  ].join('\n');

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await ai.interactions.create({
        model: MODEL,
        input: [
          { type: 'image', mime_type: 'image/jpeg', data: b64 },
          { type: 'text', text: prompt }
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SCHEMA
        },
        store: false
      });
      const raw = res?.output_text || res?.outputs?.[0]?.text || '';
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed?.questions) ? parsed.questions : [];
    } catch (err) {
      if (attempt === 1) {
        console.warn(`  [WARN] ${paper.slug} p.${pageNum} failed: ${err?.message || err}`);
        return [];
      }
      await new Promise(r => setTimeout(r, 800));
    }
  }
  return [];
}

function loadExisting() {
  if (!fs.existsSync(OUT_FILE)) return { generatedAt: null, scannedPages: {}, papers: {}, questions: [] };
  try {
    return JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
  } catch {
    return { generatedAt: null, scannedPages: {}, papers: {}, questions: [] };
  }
}

function saveStore(store) {
  store.generatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(store));
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await worker(items[i]);
    }
  });
  await Promise.all(runners);
}

async function main() {
  const args = process.argv.slice(2);
  const paperSlug = args[0] || 'int-400-2024';
  const paper = PAPERS[paperSlug];
  if (!paper) {
    console.error('Unknown paper slug:', paperSlug);
    process.exit(1);
  }
  const fromPage = Number(args[1] || paper.startPage);
  const toPage = Number(args[2] || paper.endPage);
  const concurrency = Math.max(1, Math.min(6, Number(args[3] || 4)));

  if (!fs.existsSync(paper.localPdf)) {
    console.error('Local PDF missing:', paper.localPdf);
    process.exit(1);
  }

  const store = loadExisting();
  if (!store.scannedPages) store.scannedPages = {};
  if (!store.scannedPages[paper.slug]) store.scannedPages[paper.slug] = [];
  const doneSet = new Set(store.scannedPages[paper.slug]);

  const todo = [];
  for (let p = fromPage; p <= toPage; p++) {
    if (!doneSet.has(p)) todo.push(p);
  }

  console.log(`Extracting ${paper.shortLabel} pages ${fromPage}..${toPage} (${todo.length} remaining, concurrency=${concurrency})`);

  const qByKey = new Map();
  for (const q of store.questions || []) {
    qByKey.set(`${q.paperSlug}:${q.questionNumber}:${q.pdfPage}`, q);
  }

  let processed = 0;
  await runPool(todo, concurrency, async (pageNum) => {
    const rawQs = await extractPage(paper, pageNum);
    let keptMatched = 0;
    let keptUnmatched = 0;
    for (const rq of rawQs) {
      const qNum = Number(rq?.qNum || 0);
      const text = String(rq?.questionText || '').trim();
      if (!qNum || text.length < 6) continue;
      const inSyl = Boolean(rq?.inSyllabus);
      const tick = ['A', 'B', 'C', 'D'].includes(String(rq?.pdfTick || '').toUpperCase())
        ? String(rq.pdfTick).toUpperCase()
        : '';
      const rawUnit = Math.round(Number(rq?.unitNumber || 0));
      const unitNum = inSyl ? Math.max(1, Math.min(10, rawUnit || 1)) : null;
      const y0 = Math.max(0, Math.min(0.9, Number(rq?.y0 ?? 0)));
      const y1 = Math.max(y0 + 0.08, Math.min(1.0, Number(rq?.y1 ?? 1)));

      const key = `${paper.slug}:${qNum}:${pageNum}`;
      qByKey.set(key, {
        id: `ext-${paper.slug}-${qNum}-p${pageNum}`,
        kind: 'extra_pyq',
        paperSlug: paper.slug,
        paperTitle: paper.title,
        paperLabel: paper.shortLabel,
        category: paper.category,
        examYear: paper.year,
        paperCode: paper.paperCode,
        sourcePdf: paper.sourcePdf,
        driveFileId: paper.driveFileId,
        questionNumber: qNum,
        pdfPage: pageNum,
        y0: Number(y0.toFixed(3)),
        y1: Number(y1.toFixed(3)),
        questionText: text,
        options: {
          A: String(rq?.optionA || '').trim(),
          B: String(rq?.optionB || '').trim(),
          C: String(rq?.optionC || '').trim(),
          D: String(rq?.optionD || '').trim()
        },
        pdfTick: tick,
        verifiedAnswer: tick || null,
        verificationStatus: tick ? 'verified' : 'unverified',
        inSyllabus: inSyl,
        unitNumber: unitNum,
        unmatchedCategory: inSyl ? '' : String(rq?.unmatchedCategory || 'Outside Code 400 Syllabus').trim(),
        hasDiagram: Boolean(rq?.hasDiagram),
        explanation: String(rq?.explanation || '').trim()
      });
      if (inSyl) keptMatched++;
      else keptUnmatched++;
    }
    doneSet.add(pageNum);
    processed++;
    console.log(`  [${processed}/${todo.length}] ${paper.slug} p.${pageNum}: found ${rawQs.length}, matched ${keptMatched}, unmatched ${keptUnmatched}`);
    if (processed % 5 === 0 || processed === todo.length) {
      store.scannedPages[paper.slug] = [...doneSet].sort((a, b) => a - b);
      store.questions = [...qByKey.values()].sort((a, b) => {
        if (a.paperSlug !== b.paperSlug) return a.paperSlug.localeCompare(b.paperSlug);
        return a.questionNumber - b.questionNumber;
      });
      const stats = {};
      const unmatchedStats = {};
      for (const q of store.questions) {
        if (q.inSyllabus === false) {
          unmatchedStats[q.paperSlug] = (unmatchedStats[q.paperSlug] || 0) + 1;
        } else {
          stats[q.paperSlug] = (stats[q.paperSlug] || 0) + 1;
        }
      }
      store.papers = stats;
      store.unmatchedPapers = unmatchedStats;
      saveStore(store);
    }
  });

  console.log('DONE! Total extra syllabus-matched questions:', store.questions.length, store.papers);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
