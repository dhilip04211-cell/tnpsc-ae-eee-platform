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

const MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
let modelIdx = 0;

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
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'int-400-2024.pdf'),
    fallbackPdf: '/tmp/pyqs/interview_2024_400.pdf',
    startPage: 2,
    endPage: 59
  },
  'int-400-2026': {
    slug: 'int-400-2026',
    title: 'SUB Code 400 — Interview Post (2026)',
    shortLabel: '2026 Interview 400',
    sourcePdf: 'sub code 400 interview post 2026.pdf',
    driveFileId: '1BQU5-bREpAxV4K6PSXdrIG1wb53jb0Jc',
    category: 'SUB Code 400 Interview',
    year: 2026,
    paperCode: '400',
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'int-400-2026.pdf'),
    startPage: 2,
    endPage: 64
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
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'ceee-2024.pdf'),
    fallbackPdf: '/tmp/pyqs/cese_2024.pdf',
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
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'ceee-2022.pdf'),
    fallbackPdf: '/tmp/pyqs/cese_2022.pdf',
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
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'dip-336-2024.pdf'),
    fallbackPdf: '/tmp/pyqs/diploma_2024_336.pdf',
    startPage: 2,
    endPage: 82
  },
  'dip-446-2025': {
    slug: 'dip-446-2025',
    title: 'Diploma EEE — Code 446 (10/2025)',
    shortLabel: 'Diploma 446 (2025)',
    sourcePdf: 'diploma 10_2025_EEE_446.pdf',
    driveFileId: '15UpT1kSt_aZnVyow6W6X6JlmMp3NxI39',
    category: 'Diploma EEE',
    year: 2025,
    paperCode: '446',
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'dip-446-2025.pdf'),
    startPage: 2,
    endPage: 82
  },
  'dip-447-2026': {
    slug: 'dip-447-2026',
    title: 'Diploma EEE/ECE — Code 447 (06/2026)',
    shortLabel: 'Diploma 447 (2026)',
    sourcePdf: 'diploma 06_2026_EEE_ECE_447.pdf',
    driveFileId: '1RbkD7IF8bUOfhoipZWEinM8DB2S8r4IN',
    category: 'Diploma EEE',
    year: 2026,
    paperCode: '447',
    localPdf: path.join(ROOT_DIR, 'data', 'pyq-pdfs', 'dip-447-2026.pdf'),
    startPage: 2,
    endPage: 90
  }
};

const SYLLABUS_PROMPT = `TNPSC AE Electrical & Electronics Engineering (Subject Code 400) Official 10-Unit Syllabus:
Unit 1: Electrical Circuits (DC/AC, KVL/KCL, mesh/nodal, Thevenin/Norton/Superposition/MPT, transients, resonance, 3-phase, star-delta, two-port networks, power factor)
Unit 2: Electric and Magnetic Fields (Coulomb, Gauss, divergence, flux density, dielectric, capacitance, magnetic circuits, MMF, reluctance, Faraday/Lenz, Biot-Savart, Ampere, Fleming/Lorentz, self/mutual inductance, dot convention)
Unit 3: Measurements and Instrumentation (units, standards, errors, PMMC/MI/dynamometer meters, V/I/P/PF/energy measurement, R/L/C bridges, CT/PT, DMM/spectrum/PQ analyzer, CRO/DSO, transducers, DAS, ADC/DAC, PLC, smart meters)
Unit 4: Control Systems (modelling, transfer function, block diagrams, SFG/Mason, time response, steady-state error, Routh-Hurwitz, root locus, Bode, Nyquist, margins, compensators, PI/PD/PID, state space)
Unit 5: Electrical Machines (DC generators & motors, transformers, 3-phase induction motors, 1-phase & special motors, synchronous machines, PMSM, BLDC, stepper motor)
Unit 6: Power Systems (per-unit, hydro/thermal/nuclear/cogeneration/economics, transmission lines, cables, HVDC, sag, insulators, YBus/ZBus, load flow, faults, stability, voltage/freq control, circuit breakers, protective relays, distribution, energy conservation & auditing)
Unit 7: Analog and Digital Electronics (PN/BJT/FET/Zener, rectifiers/regulators, biasing, small/large-signal & feedback amps, oscillators, op-amps, 555/VCO, logic gates, Boolean, K-map, combinational, sequential/flip-flops/counters, ROM/PLA/FPGA)
Unit 8: Power Electronics and Drives (diode/DIAC/SCR/TRIAC/GTO/MOSFET/IGBT, controlled rectifiers, AC voltage controllers, cycloconverters, SMPS, DC-DC buck/boost/chopper, inverters, PWM, UPS, DC & AC drives dynamics and speed control)
Unit 9: Digital Processors and Communication (8085, 8086, 8051, interfacing 8255/8253/8279/8257, ARM/PIC, Signals & Systems, DFT/FFT, FIR/IIR filters, PCM, ADM, FDM/TDM, network topologies, 7-layer OSI, IoT)
Unit 10: Renewable Energy Sources and Storage Devices (solar radiation, PV cell/I-V/MPPT, microhydel, wind turbines/MPPT, smart grid, EVs/V2G/G2V, fuel cells, batteries, supercapacitors)`;

const SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          pdfPage: { type: 'integer', description: 'Exact PDF page number shown in the image label.' },
          qNum: { type: 'integer' },
          questionText: { type: 'string' },
          optionA: { type: 'string' },
          optionB: { type: 'string' },
          optionC: { type: 'string' },
          optionD: { type: 'string' },
          pdfTick: { type: 'string', description: 'Exact printed black checkmark letter: A, B, C, or D. Empty string if unclear.' },
          y0: { type: 'number', description: 'Normalized top edge (0.0 top to 1.0 bottom) of this question block on its page.' },
          y1: { type: 'number', description: 'Normalized bottom edge (0.0 to 1.0) just below option (E) Answer not known.' },
          inSyllabus: { type: 'boolean', description: 'True ONLY if the question matches Units 1-10 of TNPSC Code 400 EEE syllabus.' },
          unitNumber: { type: 'integer', description: '1 to 10 if inSyllabus is true; 0 if false.' },
          unmatchedCategory: { type: 'string', description: 'If inSyllabus is false, short label (e.g., ECE/Communication, Mechanical/Civil, Wind/Fluid, General/Misc); empty string if true.' },
          hasDiagram: { type: 'boolean' },
          explanation: { type: 'string', description: 'Concise 1-2 sentence technical explanation confirming the ticked answer.' }
        },
        required: [
          'pdfPage', 'qNum', 'questionText', 'optionA', 'optionB', 'optionC', 'optionD',
          'pdfTick', 'y0', 'y1', 'inSyllabus', 'unitNumber', 'unmatchedCategory', 'hasDiagram', 'explanation'
        ]
      }
    }
  },
  required: ['questions']
};

async function ensureLocalPdf(paper) {
  if (fs.existsSync(paper.localPdf) && fs.statSync(paper.localPdf).size > 50000) return paper.localPdf;
  if (paper.fallbackPdf && fs.existsSync(paper.fallbackPdf) && fs.statSync(paper.fallbackPdf).size > 50000) {
    fs.mkdirSync(path.dirname(paper.localPdf), { recursive: true });
    fs.copyFileSync(paper.fallbackPdf, paper.localPdf);
    return paper.localPdf;
  }
  fs.mkdirSync(path.dirname(paper.localPdf), { recursive: true });
  const url = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(paper.driveFileId)}&export=download&confirm=t`;
  const tmp = `${paper.localPdf}.tmp.${process.pid}`;
  console.log(`Downloading ${paper.shortLabel} from Drive...`);
  await execFileAsync('curl', ['-sSL', '--fail', '--retry', '2', '--max-time', '240', '-o', tmp, url], { timeout: 250000 });
  fs.renameSync(tmp, paper.localPdf);
  return paper.localPdf;
}

async function renderPageBase64(pdfPath, pageNum) {
  const tmpFile = path.join(os.tmpdir(), `tnpsc_ext_${process.pid}_${Date.now()}_${pageNum}.jpg`);
  try {
    await execFileAsync('gs', [
      '-q', '-dNOPAUSE', '-dBATCH', '-dSAFER',
      '-sDEVICE=jpeg', '-dJPEGQ=80', '-r100',
      `-dFirstPage=${pageNum}`, `-dLastPage=${pageNum}`,
      `-sOutputFile=${tmpFile}`,
      pdfPath
    ]);
    return fs.readFileSync(tmpFile).toString('base64');
  } finally {
    try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch {}
  }
}

async function extractBatch(paper, pdfPath, pageNums) {
  const input = [];
  for (const pg of pageNums) {
    const b64 = await renderPageBase64(pdfPath, pg);
    input.push({ type: 'text', text: `=== PDF PAGE ${pg} ===` });
    input.push({ type: 'image', mime_type: 'image/jpeg', data: b64 });
  }
  const prompt = [
    `Parse all complete numbered MCQs visible in the ${pageNums.length} scanned booklet pages above (${paper.shortLabel}, pages ${pageNums.join(', ')}).`,
    `Skip any blank/rough-work/cover pages with no questions.`,
    `RULES:`,
    `1. Set pdfPage to the exact integer page number shown in the header above each image.`,
    `2. Summarize/transcribe each English question stem and four options A–D cleanly (if bilingual English + Tamil, keep ONLY English in questionText and options A–D).`,
    `3. Omit option (E) "Answer not known" from options A–D, but INCLUDE option (E) inside [y0, y1] vertical crop bounds.`,
    `4. Read the printed black checkmark (✓) beside option (A)/(B)/(C)/(D) carefully and set pdfTick (A, B, C, or D; "" if unclear).`,
    `5. Estimate y0 (0.0 top..1.0 bottom with ~0.014 margin above Q#) and y1 (bottom of option E with ~0.014 margin below) on that page.`,
    `6. Classify against TNPSC Code 400 EEE syllabus: inSyllabus=true (with unitNumber 1..10) OR inSyllabus=false (unitNumber=0, short unmatchedCategory label).`,
    SYLLABUS_PROMPT
  ].join('\n');
  input.push({ type: 'text', text: prompt });

  let lastErr = null;
  for (let i = 0; i < MODELS.length * 2; i++) {
    const model = MODELS[(modelIdx + i) % MODELS.length];
    try {
      const res = await Promise.race([
        ai.interactions.create({
          model,
          input,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: SCHEMA
          },
          store: false
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini request timeout (55s)')), 55000))
      ]);
      const raw = res?.output_text || res?.outputs?.[0]?.text || '';
      const parsed = JSON.parse(raw);
      modelIdx = (modelIdx + i + 1) % MODELS.length;
      return { ok: true, model, questions: Array.isArray(parsed?.questions) ? parsed.questions : [] };
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      console.warn(`    retry(${model}): ${msg.slice(0, 120)}`);
      if (/copyright|recitation/i.test(msg)) {
        // Don't waste 4 retries on the same batch if recitation trips; split below
        break;
      }
      if (/per day/i.test(msg)) {
        modelIdx = (modelIdx + i + 1) % MODELS.length;
        await new Promise((r) => setTimeout(r, 500));
      } else if (/429|rate limit/i.test(msg)) {
        modelIdx = (modelIdx + i + 1) % MODELS.length;
        await new Promise((r) => setTimeout(r, 12000));
      } else {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  if (/copyright|recitation/i.test(String(lastErr?.message || '')) && pageNums.length > 1) {
    const mid = Math.ceil(pageNums.length / 2);
    const left = await extractBatch(paper, pdfPath, pageNums.slice(0, mid));
    const right = await extractBatch(paper, pdfPath, pageNums.slice(mid));
    const combined = [...(left.questions || []), ...(right.questions || [])];
    return { ok: left.ok || right.ok, model: left.model || right.model || 'split', questions: combined, error: left.error || right.error };
  }
  return { ok: false, error: String(lastErr?.message || lastErr || 'Batch failed'), questions: [] };
}

function loadExisting() {
  if (!fs.existsSync(OUT_FILE)) return { generatedAt: null, scannedPages: {}, papers: {}, unmatchedPapers: {}, questions: [] };
  try {
    return JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
  } catch {
    return { generatedAt: null, scannedPages: {}, papers: {}, unmatchedPapers: {}, questions: [] };
  }
}

function saveStore(store) {
  store.generatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(store));
}

async function main() {
  const args = process.argv.slice(2);
  const paperSlug = args[0] || 'int-400-2024';
  const paper = PAPERS[paperSlug];
  if (!paper) {
    console.error('Unknown paper slug:', paperSlug);
    process.exit(1);
  }
  const pdfPath = await ensureLocalPdf(paper);
  const fromPage = Number(args[1] || paper.startPage);
  const toPage = Number(args[2] || paper.endPage);
  const batchSize = Math.max(1, Math.min(6, Number(args[3] || 4)));

  const store = loadExisting();
  if (!store.scannedPages) store.scannedPages = {};
  if (!store.scannedPages[paper.slug]) store.scannedPages[paper.slug] = [];
  const doneSet = new Set(store.scannedPages[paper.slug]);

  const todo = [];
  for (let p = fromPage; p <= toPage; p++) {
    if (!doneSet.has(p)) todo.push(p);
  }

  console.log(`Batch extracting ${paper.shortLabel} (${todo.length} pages left, batchSize=${batchSize})`);

  const qByKey = new Map();
  for (const q of store.questions || []) {
    qByKey.set(`${q.paperSlug}:${q.questionNumber}:${q.pdfPage}`, q);
  }

  for (let i = 0; i < todo.length; i += batchSize) {
    const batch = todo.slice(i, i + batchSize);
    const res = await extractBatch(paper, pdfPath, batch);
    if (!res.ok) {
      console.warn(`  [STOP/WARN] ${paper.slug} pages [${batch.join(',')}] failed: ${res.error}`);
      continue;
    }

    let keptM = 0;
    let keptU = 0;
    for (const rq of res.questions) {
      const pageNum = Number(rq?.pdfPage || 0);
      const qNum = Number(rq?.qNum || 0);
      const text = String(rq?.questionText || '').trim();
      if (!batch.includes(pageNum) || !qNum || text.length < 6) continue;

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
      if (inSyl) keptM++;
      else keptU++;
    }

    for (const pg of batch) doneSet.add(pg);
    store.scannedPages[paper.slug] = [...doneSet].sort((a, b) => a - b);
    store.questions = [...qByKey.values()].sort((a, b) =>
      a.paperSlug !== b.paperSlug ? a.paperSlug.localeCompare(b.paperSlug) : a.questionNumber - b.questionNumber
    );
    const stats = {};
    const unmatchedStats = {};
    for (const q of store.questions) {
      if (q.inSyllabus === false) unmatchedStats[q.paperSlug] = (unmatchedStats[q.paperSlug] || 0) + 1;
      else stats[q.paperSlug] = (stats[q.paperSlug] || 0) + 1;
    }
    store.papers = stats;
    store.unmatchedPapers = unmatchedStats;
    saveStore(store);

    console.log(`  [${Math.min(i + batchSize, todo.length)}/${todo.length}] (${res.model}) pages [${batch.join(',')}] -> +${keptM} matched, +${keptU} unmatched (total=${store.questions.length})`);
  }

  console.log('DONE:', { total: store.questions.length, matched: store.papers, unmatched: store.unmatchedPapers });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
