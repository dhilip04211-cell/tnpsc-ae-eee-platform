import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export const TEACHER_MODEL = process.env.GEMINI_TEACHER_MODEL || 'gemini-3.5-flash-lite';
export const CACHE_VERSION = 'v3-textbook-math';

export function hasValidGeminiKey() {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  if (!key || key.length < 20) return false;
  if (/^(MY_|YOUR_|PLACEHOLDER|REPLACE)/i.test(key)) return false;
  return true;
}

let cachedAi = null;
let cachedKey = '';

function getAiClient() {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  if (!hasValidGeminiKey()) return null;
  if (!cachedAi || cachedKey !== key) {
    cachedAi = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
    cachedKey = key;
  }
  return cachedAi;
}

const DIAGRAM_KINDS = [
  'none',
  'sine',
  'phase_lead',
  'phase_lag',
  'impedance_triangle',
  'power_triangle',
  'transformer_eq',
  'rlc_series',
  'step_response',
  'resonance',
  'bh_loop',
  'rectifier',
  'square'
];

export const EXPLANATION_SCHEMA = {
  type: 'object',
  properties: {
    originReason: {
      type: 'string',
      description: 'First-principles ORIGIN explanation: start from the root physical law, definition, or governing principle and explain WHY this answer is inevitably produced. Wrap inline symbols/equations in $...$ LaTeX.'
    },
    hook: {
      type: 'string',
      description: '1-2 crisp sentences giving a vivid real-world analogy or mental picture so the concept clicks instantly.'
    },
    conceptBridge: {
      type: 'string',
      description: 'Connect-the-dots reasoning linking the question wording directly to the circuit/machine/system behavior. Use $...$ LaTeX for inline math.'
    },
    relatedFormula: {
      type: 'string',
      description: 'Primary governing formula in pure textbook LaTeX (NO $ delimiters, e.g., N_s = \\frac{120f}{P} or Z = \\sqrt{R^2 + (X_L - X_C)^2}). Empty string if purely conceptual.'
    },
    formulas: {
      type: 'array',
      description: 'Array of 1 to 4 key formulas used to solve/understand this question. Every formula MUST explain how it came (origin & derivation steps) and define EVERY SINGLE letter/symbol/constant.',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Short textbook name of the formula (e.g., Synchronous Speed Formula).' },
          latex: { type: 'string', description: 'Pure textbook LaTeX WITHOUT $ wrappers (e.g., N_s = \\frac{120f}{P}). Use \\frac, \\sqrt, \\cdot, \\Omega, \\Phi, \\omega, \\cos\\phi.' },
          howItCame: { type: 'string', description: 'Clear detailed origin story explaining HOW this formula is derived from basic physical laws or definitions (e.g., why 120 = 60 s/min × 2 poles/cycle).' },
          derivationSteps: {
            type: 'array',
            description: '2 to 5 clean algebraic derivation steps from the starting law to the final equation.',
            items: {
              type: 'object',
              properties: {
                note: { type: 'string', description: 'Short reason for this step (e.g., Substitute P/2 pole pairs per rev).' },
                latex: { type: 'string', description: 'Pure LaTeX equation line WITHOUT $ wrappers.' }
              },
              required: ['note', 'latex']
            }
          },
          variables: {
            type: 'array',
            description: 'Glossary defining EVERY single letter, subscript, Greek symbol, and important constant appearing in this formula.',
            items: {
              type: 'object',
              properties: {
                symbol: { type: 'string', description: 'Pure LaTeX symbol WITHOUT $ wrappers (e.g., N_s, f, P, 120, X_L, \\Phi).' },
                name: { type: 'string', description: 'Exact physical quantity or constant name it describes.' },
                unit: { type: 'string', description: 'Clean readable SI unit (e.g., rpm, Hz, V, A, Ω, Wb, m⁻³, cm⁻³, m/s², dimensionless). Do NOT write raw \\text{...}.' },
                role: { type: 'string', description: 'Short intuition of what it controls or why the constant exists.' }
              },
              required: ['symbol', 'name', 'unit', 'role']
            }
          },
          unitCheck: { type: 'string', description: 'Quick dimensional / unit sanity check showing units balance on both sides.' },
          specialCase: { type: 'string', description: 'Important exam boundary condition or simplification (e.g., At resonance X_L = X_C, Z = R). Empty string if none.' }
        },
        required: ['label', 'latex', 'howItCame', 'derivationSteps', 'variables', 'unitCheck', 'specialCase']
      }
    },
    stepByStep: {
      type: 'array',
      description: 'Ordered detailed steps: full algebraic derivation & unit conversions for numericals, OR TRUE/FALSE check for every statement, OR List-I to List-II match logic. Use $...$ LaTeX for inline math.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short step heading (3-6 words).' },
          detail: { type: 'string', description: 'Clear explanation with units/calculations/reasoning. Wrap inline formulas in $...$ LaTeX.' },
          highlight: { type: 'string', description: 'Short highlighted key result chip (e.g., "I = 5 A", "TRUE", "Leads by 90°"). Empty string if none.' }
        },
        required: ['title', 'detail', 'highlight']
      }
    },
    summaryTable: {
      type: 'object',
      description: 'A crystal-clear comparison, truth, matching, or formula-variables table scannable at a glance. Wrap math in $...$ LaTeX.',
      properties: {
        title: { type: 'string' },
        headers: { type: 'array', items: { type: 'string' } },
        rows: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } }
        }
      },
      required: ['title', 'headers', 'rows']
    },
    diagram: {
      type: 'object',
      description: 'Structured visual diagram specification to render as an interactive high-contrast textbook diagram (never output raw SVG/HTML). Choose the best fit: flow, block, comparison, waveform, or none.',
      properties: {
        type: { type: 'string', enum: ['flow', 'block', 'comparison', 'waveform', 'none'] },
        title: { type: 'string' },
        caption: { type: 'string' },
        waveformKind: {
          type: 'string',
          enum: DIAGRAM_KINDS
        },
        nodes: {
          type: 'array',
          description: '3 to 5 concise visual concept nodes with a clear label, short sublabel, optional formula, and concept detail explained inside the box.',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              sublabel: { type: 'string' },
              formula: { type: 'string', description: 'Optional pure LaTeX mini-formula (NO $ wrappers) displayed inside the diagram box.' },
              detail: { type: 'string', description: 'Short 1-line easy explanation shown when reading/stepping through this node.' },
              tone: { type: 'string', enum: ['blue', 'green', 'amber', 'purple', 'rose', 'teal'] }
            },
            required: ['label', 'sublabel', 'formula', 'detail', 'tone']
          }
        },
        edges: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['type', 'title', 'caption', 'waveformKind', 'nodes', 'edges']
    },
    whatIfRules: {
      type: 'array',
      description: '2 to 4 proportionality / "What If?" rules showing how the answer changes when one parameter changes.',
      items: {
        type: 'object',
        properties: {
          change: { type: 'string', description: 'e.g., If $P$ doubles (same $f$)' },
          effect: { type: 'string', description: 'e.g., $N_s$ becomes half' },
          reason: { type: 'string', description: 'e.g., $N_s \\propto 1/P$ inversely proportional' }
        },
        required: ['change', 'effect', 'reason']
      }
    },
    miniExample: {
      type: 'object',
      description: 'A compact worked numerical sanity check plugging real numbers into the formula. Leave title empty if purely qualitative.',
      properties: {
        title: { type: 'string' },
        given: { type: 'string', description: 'Short given values using $...$ LaTeX.' },
        calculationLatex: { type: 'string', description: 'Pure LaTeX substitution & arithmetic line (NO $ wrappers).' },
        result: { type: 'string', description: 'Final numeric answer with unit.' }
      },
      required: ['title', 'given', 'calculationLatex', 'result']
    },
    highlights: {
      type: 'array',
      description: '3 to 5 crisp, high-yield highlighted takeaway points to lock into memory.',
      items: { type: 'string' }
    },
    whyOthersWrong: {
      type: 'array',
      description: 'Explain clearly why each wrong option is incorrect or what exam trap leads students there.',
      items: {
        type: 'object',
        properties: {
          option: { type: 'string', description: 'Option letter like A, B, C, or D.' },
          reason: { type: 'string', description: 'Why this option fails or the exact mistake that produces it.' }
        },
        required: ['option', 'reason']
      }
    },
    examShortcut: {
      type: 'string',
      description: 'A 10-second TNPSC / TNEB AE exam shortcut, sanity check, or elimination rule.'
    }
  },
  required: [
    'originReason',
    'hook',
    'conceptBridge',
    'relatedFormula',
    'formulas',
    'stepByStep',
    'summaryTable',
    'diagram',
    'whatIfRules',
    'miniExample',
    'highlights',
    'whyOthersWrong',
    'examShortcut'
  ]
};

export const DOUBT_SCHEMA = {
  type: 'object',
  properties: {
    directAnswer: {
      type: 'string',
      description: 'Clear, direct answer to the student extra doubt in 1-3 crisp sentences. Wrap inline math in $...$ LaTeX.'
    },
    originExplanation: {
      type: 'string',
      description: 'Deep root-cause / first-principles explanation answering WHY for this specific doubt. Use $...$ LaTeX for inline math.'
    },
    formulaOrRule: {
      type: 'string',
      description: 'Relevant governing formula in pure textbook LaTeX (NO $ wrappers, e.g., V_L = \\sqrt{3} V_{ph}). Empty string if not needed.'
    },
    variables: {
      type: 'array',
      description: 'Define every letter/symbol used in formulaOrRule. Empty array if no formula.',
      items: {
        type: 'object',
        properties: {
          symbol: { type: 'string', description: 'Pure LaTeX symbol without $ wrappers.' },
          name: { type: 'string' },
          unit: { type: 'string', description: 'Clean readable SI unit (e.g., V, A, Ω, Hz, cm⁻³, dimensionless). No raw \\text{...}.' }
        },
        required: ['symbol', 'name', 'unit']
      }
    },
    keyPoints: {
      type: 'array',
      description: '2 to 5 crisp highlighted points or derivation steps addressing the doubt.',
      items: { type: 'string' }
    },
    miniTable: {
      type: 'object',
      description: 'Optional compact comparison/values table when helpful; empty headers/rows if not needed.',
      properties: {
        title: { type: 'string' },
        headers: { type: 'array', items: { type: 'string' } },
        rows: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } }
        }
      },
      required: ['title', 'headers', 'rows']
    },
    takeaway: {
      type: 'string',
      description: 'One-line golden memory rule to avoid this doubt forever in the exam.'
    }
  },
  required: ['directAnswer', 'originExplanation', 'formulaOrRule', 'variables', 'keyPoints', 'miniTable', 'takeaway']
};

export function makeQuestionHash(questionText) {
  return crypto
    .createHash('sha256')
    .update(String(questionText || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 800))
    .digest('hex')
    .slice(0, 24);
}

export function makeCacheKey({ questionId, question, language }) {
  const safeLang = language === 'ta-en' ? 'ta-en' : 'en';
  const qHash = makeQuestionHash(question);
  const stableId = String(questionId || '').trim().slice(0, 120);
  const raw = `${CACHE_VERSION}|${safeLang}|${stableId || qHash}|${qHash}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function buildSystemInstruction(language) {
  const baseRules = [
    'ALWAYS start from the ORIGIN (first principles): explain the root physical law, definition, or cause that forces this answer to be true.',
    'TEXTBOOK LaTeX FORMULAS (CRITICAL): In dedicated `latex`, `formulaOrRule`, `calculationLatex`, `symbol`, and `node.formula` fields, write PURE, CLEAN textbook LaTeX WITHOUT `$` delimiters (e.g., `N_s = \\frac{120 f}{P}`, `Z = \\sqrt{R^2 + (X_L - X_C)^2}`, `\\Phi = B \\cdot A \\cos\\theta`). In prose fields (`originReason`, `conceptBridge`, `stepByStep.detail`, `howItCame`, table cells, `whatIfRules`, `highlights`, `whyOthersWrong`, `examShortcut`), wrap inline math in single `$...$` delimiters so the app renders crisp textbook equations.',
    'POPULATE `formulas` THOROUGHLY: For EVERY governing formula or rule used, explain (a) `howItCame` from basic laws, (b) `derivationSteps` with intermediate LaTeX lines, (c) `variables` defining EVERY SINGLE letter, subscript, Greek symbol, and constant (e.g. `120`, `2\\pi`, `\\sqrt{3}`), (d) `unitCheck`, and (e) `specialCase`. Never leave a letter undefined!',
    'INCLUDE `whatIfRules` (2–4 crisp proportionality/change-effect rules) and `miniExample` (a tiny real-number sanity check whenever the topic is formula/numerical or quantitative).',
    'ALWAYS include a structured, scannable `summaryTable` (Statement Truth Table, Option Comparison, List-I ⇄ List-II Match, or Condition → Result) with 2–4 concise columns and 2–6 rows.',
    'ALWAYS include an innovative `diagram` spec: pick the BEST classic textbook schematic for `waveformKind` (`phase_lead`, `phase_lag`, `impedance_triangle`, `power_triangle`, `transformer_eq`, `rlc_series`, `step_response`, `resonance`, `bh_loop`, `rectifier`, `sine`, `square`, or `none`), AND supply 3–5 concise labeled `nodes` where each node has `label`, `sublabel`, optional pure LaTeX `formula`, easy 1-line `detail`, and a balanced color `tone` (`blue`, `green`, `amber`, `purple`, `rose`, `teal`). Never output raw SVG or HTML.',
    'For multi-statement questions verify EACH statement TRUE/FALSE. For Match-the-Following explain every pair. For Assertion/Reason test A alone, R alone, and whether R causes A.',
    'Explain clearly why every wrong option fails or is a common TNPSC/TNEB AE trap.'
  ];

  if (language === 'ta-en') {
    return [
      'You are an inspiring veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor teaching in Tamil-English (simple, natural Tamil script mixed with standard English engineering terms, textbook LaTeX equations, and SI units).',
      ...baseRules
    ].join('\n');
  }

  return [
    'You are an inspiring veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor writing textbook-quality explanations so every student understands the origin, every formula derivation, every letter symbol, and visual intuition behind every MCQ.',
    ...baseRules
  ].join('\n');
}

export function buildDoubtSystemInstruction(language) {
  const shared = [
    'Answer the exact doubt directly first, then explain WHY from first principles (origin).',
    'Write `formulaOrRule` and `variables[].symbol` in PURE textbook LaTeX WITHOUT `$` delimiters (e.g., `V_L = \\sqrt{3} V_{ph}`). Wrap inline math inside prose fields with `$...$`.',
    'Whenever you include a formula, define EVERY letter/symbol inside `variables`. Include a compact `miniTable` only when it clarifies comparison/values.'
  ];
  if (language === 'ta-en') {
    return [
      'You are a patient, crystal-clear TNPSC / TNEB AE (EEE, Code 400) professor answering a student\'s follow-up extra doubt in Tamil-English (Tamil script + English engineering terms & SI units).',
      ...shared
    ].join('\n');
  }
  return [
    'You are a patient, crystal-clear TNPSC / TNEB AE (EEE, Code 400) professor answering a student\'s follow-up extra doubt.',
    ...shared
  ].join('\n');
}

export function buildUserPrompt({ question, options, correctKey, shortExplanation, unitTitle, topicTitle, subtopic, chapter, bookPart }) {
  const optLines = ['A', 'B', 'C', 'D', 'E']
    .filter((k) => options?.[k] !== undefined && String(options[k]).trim() !== '')
    .map((k) => `(${k}) ${options[k]}`)
    .join('\n');

  const ctx = [unitTitle, topicTitle, subtopic, chapter, bookPart].filter(Boolean).join(' · ');
  const answerLine =
    correctKey && ['A', 'B', 'C', 'D'].includes(correctKey)
      ? `Official Correct Answer: Option (${correctKey})`
      : 'Official Correct Answer: Not verified — derive the true correct option rigorously from first principles and clearly state which option it is.';

  return [
    ctx ? `Syllabus Context: ${ctx}` : '',
    `Question:\n${String(question || '').trim()}`,
    optLines ? `Options:\n${optLines}` : '',
    answerLine,
    shortExplanation
      ? `Existing Short Explanation (expand deeply from origin — do NOT merely copy):\n${String(shortExplanation).trim()}`
      : '',
    'Produce a textbook-grade explanation: clean LaTeX formulas, detailed derivation of how every formula came, a complete symbol glossary explaining every single letter & constant, What-If proportionality rules, a worked numerical sanity check if applicable, a colorful table, an innovative visual diagram spec, exam traps, and a 10-second shortcut.'
  ]
    .filter(Boolean)
    .join('\n\n');
}

function asString(v, max = 3000) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function sanitizeTable(tbl) {
  if (!tbl || typeof tbl !== 'object') return { title: '', headers: [], rows: [] };
  const headers = Array.isArray(tbl.headers)
    ? tbl.headers.map((h) => asString(String(h || ''), 100)).filter(Boolean).slice(0, 6)
    : [];
  const rows = Array.isArray(tbl.rows)
    ? tbl.rows
        .filter((r) => Array.isArray(r) && r.length > 0)
        .slice(0, 12)
        .map((r) => r.slice(0, headers.length || 6).map((cell) => asString(String(cell ?? ''), 280)))
    : [];
  return {
    title: asString(tbl.title, 120),
    headers,
    rows
  };
}

function sanitizeFormulas(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 5)
    .map((f) => {
      if (!f || typeof f !== 'object') return null;
      const latex = asString(String(f.latex || ''), 400);
      if (!latex) return null;
      const derivationSteps = Array.isArray(f.derivationSteps)
        ? f.derivationSteps
            .slice(0, 8)
            .map((ds) => ({
              note: asString(String(ds?.note || ''), 240),
              latex: asString(String(ds?.latex || ''), 300)
            }))
            .filter((ds) => ds.latex || ds.note)
        : [];
      const variables = Array.isArray(f.variables)
        ? f.variables
            .slice(0, 14)
            .map((v) => ({
              symbol: asString(String(v?.symbol || ''), 60),
              name: asString(String(v?.name || ''), 140),
              unit: asString(String(v?.unit || ''), 60),
              role: asString(String(v?.role || ''), 200)
            }))
            .filter((v) => v.symbol && v.name)
        : [];
      return {
        label: asString(String(f.label || ''), 120),
        latex,
        howItCame: asString(String(f.howItCame || ''), 1200),
        derivationSteps,
        variables,
        unitCheck: asString(String(f.unitCheck || ''), 260),
        specialCase: asString(String(f.specialCase || ''), 320)
      };
    })
    .filter(Boolean);
}

function sanitizeWhatIf(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 6)
    .map((w) => ({
      change: asString(String(w?.change || ''), 140),
      effect: asString(String(w?.effect || ''), 160),
      reason: asString(String(w?.reason || ''), 220)
    }))
    .filter((w) => w.change && w.effect);
}

function sanitizeMiniExample(ex) {
  if (!ex || typeof ex !== 'object') {
    return { title: '', given: '', calculationLatex: '', result: '' };
  }
  const title = asString(String(ex.title || ''), 120);
  const calculationLatex = asString(String(ex.calculationLatex || ''), 400);
  const result = asString(String(ex.result || ''), 140);
  if (!title && !calculationLatex && !result) {
    return { title: '', given: '', calculationLatex: '', result: '' };
  }
  return {
    title,
    given: asString(String(ex.given || ''), 300),
    calculationLatex,
    result
  };
}

function sanitizeDiagram(d) {
  if (!d || typeof d !== 'object') {
    return { type: 'none', title: '', caption: '', waveformKind: 'none', nodes: [], edges: [] };
  }
  const allowedTypes = ['flow', 'block', 'comparison', 'waveform', 'none'];
  const allowedTones = ['blue', 'green', 'amber', 'purple', 'rose', 'teal'];

  const type = allowedTypes.includes(d.type) ? d.type : 'none';
  const waveformKind = DIAGRAM_KINDS.includes(d.waveformKind) ? d.waveformKind : 'none';
  const nodes = Array.isArray(d.nodes)
    ? d.nodes
        .slice(0, 6)
        .map((n, idx) => ({
          label: asString(String(n?.label || ''), 64),
          sublabel: asString(String(n?.sublabel || ''), 110),
          formula: asString(String(n?.formula || ''), 120),
          detail: asString(String(n?.detail || ''), 220),
          tone: allowedTones.includes(n?.tone) ? n.tone : allowedTones[idx % allowedTones.length]
        }))
        .filter((n) => n.label)
    : [];
  const edges = Array.isArray(d.edges)
    ? d.edges.slice(0, 6).map((e) => asString(String(e || ''), 56))
    : [];

  return {
    type,
    title: asString(d.title, 120),
    caption: asString(d.caption, 280),
    waveformKind,
    nodes,
    edges
  };
}

export function sanitizeExplanation(parsed) {
  const stepByStep = Array.isArray(parsed?.stepByStep)
    ? parsed.stepByStep
        .slice(0, 12)
        .map((s) => {
          if (typeof s === 'string') return { title: '', detail: s.trim(), highlight: '' };
          return {
            title: asString(String(s?.title || ''), 100),
            detail: asString(String(s?.detail || ''), 1200),
            highlight: asString(String(s?.highlight || ''), 100)
          };
        })
        .filter((s) => s.detail)
    : [];

  const whyOthersWrong = Array.isArray(parsed?.whyOthersWrong)
    ? parsed.whyOthersWrong
        .slice(0, 6)
        .map((w) => {
          if (typeof w === 'string') {
            const m = w.match(/^\(?([A-E])\)?[\s:.-]+(.*)$/i);
            return m
              ? { option: m[1].toUpperCase(), reason: m[2].trim() }
              : { option: '', reason: w.trim() };
          }
          return {
            option: asString(String(w?.option || ''), 8).toUpperCase().replace(/[^A-E]/g, ''),
            reason: asString(String(w?.reason || ''), 500)
          };
        })
        .filter((w) => w.reason)
    : [];

  const highlights = Array.isArray(parsed?.highlights)
    ? parsed.highlights.map((h) => asString(String(h || ''), 240)).filter(Boolean).slice(0, 6)
    : [];

  return {
    originReason: asString(parsed?.originReason, 2200),
    hook: asString(parsed?.hook, 800),
    conceptBridge: asString(parsed?.conceptBridge, 2200),
    relatedFormula: asString(parsed?.relatedFormula, 400),
    formulas: sanitizeFormulas(parsed?.formulas),
    stepByStep,
    summaryTable: sanitizeTable(parsed?.summaryTable),
    diagram: sanitizeDiagram(parsed?.diagram),
    whatIfRules: sanitizeWhatIf(parsed?.whatIfRules),
    miniExample: sanitizeMiniExample(parsed?.miniExample),
    highlights,
    whyOthersWrong,
    examShortcut: asString(parsed?.examShortcut, 700)
  };
}

export function sanitizeDoubtAnswer(parsed) {
  const keyPoints = Array.isArray(parsed?.keyPoints)
    ? parsed.keyPoints.map((k) => asString(String(k || ''), 440)).filter(Boolean).slice(0, 8)
    : [];
  const variables = Array.isArray(parsed?.variables)
    ? parsed.variables
        .slice(0, 10)
        .map((v) => ({
          symbol: asString(String(v?.symbol || ''), 60),
          name: asString(String(v?.name || ''), 120),
          unit: asString(String(v?.unit || ''), 50)
        }))
        .filter((v) => v.symbol && v.name)
    : [];
  return {
    directAnswer: asString(parsed?.directAnswer, 1200),
    originExplanation: asString(parsed?.originExplanation, 2200),
    formulaOrRule: asString(parsed?.formulaOrRule, 360),
    variables,
    keyPoints,
    miniTable: sanitizeTable(parsed?.miniTable),
    takeaway: asString(parsed?.takeaway, 440)
  };
}

function parseModelJson(rawText) {
  try {
    return JSON.parse(rawText);
  } catch {
    const stripped = String(rawText || '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(stripped);
  }
}

async function withTimeout(promise, ms, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`${label} timed out after ${Math.round(ms / 1000)}s. Please retry.`);
          err.statusCode = 504;
          reject(err);
        }, ms);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredExplanation({
  question,
  options,
  correctKey = '',
  shortExplanation = '',
  unitTitle = '',
  topicTitle = '',
  subtopic = '',
  chapter = '',
  bookPart = '',
  language = 'en'
}) {
  const ai = getAiClient();
  if (!ai) {
    const err = new Error(
      'Teacher explanation service is not configured. Add GEMINI_API_KEY in your server/Vercel environment variables and redeploy.'
    );
    err.statusCode = 503;
    throw err;
  }

  const safeLang = language === 'ta-en' ? 'ta-en' : 'en';
  const systemInstruction = buildSystemInstruction(safeLang);
  const userPrompt = buildUserPrompt({
    question,
    options,
    correctKey,
    shortExplanation,
    unitTitle,
    topicTitle,
    subtopic,
    chapter,
    bookPart
  });

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: TEACHER_MODEL,
          system_instruction: systemInstruction,
          input: userPrompt,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EXPLANATION_SCHEMA
          },
          store: false
        }),
        28000,
        'Teacher explanation'
      );

      const rawText = interaction?.output_text;
      if (!rawText) {
        throw new Error('Teacher model returned an empty response.');
      }

      const parsed = parseModelJson(rawText);
      const clean = sanitizeExplanation(parsed);
      if (!clean.originReason && !clean.conceptBridge && !clean.stepByStep.length) {
        throw new Error('Teacher model returned incomplete structured explanation.');
      }

      return { explanation: clean, model: TEACHER_MODEL };
    } catch (err) {
      lastErr = err;
      const code = Number(err?.statusCode || err?.status || 0);
      if (code >= 400 && code < 500 && code !== 429) {
        break;
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }

  throw lastErr || new Error('Failed to generate deep teacher explanation.');
}

export async function generateStructuredDoubtAnswer({
  questionText = '',
  options = {},
  correctKey = '',
  previousOriginReason = '',
  previousFormula = '',
  priorDoubts = [],
  doubt = '',
  language = 'en'
}) {
  const ai = getAiClient();
  if (!ai) {
    const err = new Error(
      'Teacher doubt service is not configured. Add GEMINI_API_KEY in your server/Vercel environment variables and redeploy.'
    );
    err.statusCode = 503;
    throw err;
  }

  const safeLang = language === 'ta-en' ? 'ta-en' : 'en';
  const optLines = ['A', 'B', 'C', 'D', 'E']
    .filter((k) => options?.[k] !== undefined && String(options[k]).trim() !== '')
    .map((k) => `(${k}) ${options[k]}`)
    .join('\n');

  const priorText = (Array.isArray(priorDoubts) ? priorDoubts : [])
    .slice(-5)
    .map((d, i) => `Doubt ${i + 1}: ${d.doubt || ''}\nAnswer ${i + 1}: ${d.answer?.directAnswer || ''}`)
    .join('\n\n');

  const userPrompt = [
    questionText ? `Original MCQ:\n${questionText}` : '',
    optLines ? `Options:\n${optLines}` : '',
    correctKey ? `Correct Option: (${correctKey})` : '',
    previousOriginReason ? `Previous Origin Explanation:\n${previousOriginReason}` : '',
    previousFormula ? `Key Formula: ${previousFormula}` : '',
    priorText ? `Earlier Follow-up Doubts:\n${priorText}` : '',
    `Student's NEW Extra Doubt:\n"${doubt}"`,
    'Answer this new doubt directly and deeply from origin/first principles with clear points and optional miniTable.'
  ]
    .filter(Boolean)
    .join('\n\n');

  const interaction = await withTimeout(
    ai.interactions.create({
      model: TEACHER_MODEL,
      system_instruction: buildDoubtSystemInstruction(safeLang),
      input: userPrompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: DOUBT_SCHEMA
      },
      store: false
    }),
    25000,
    'Teacher doubt'
  );

  const rawText = interaction?.output_text;
  if (!rawText) {
    throw new Error('Teacher model returned an empty doubt answer.');
  }

  const cleanAnswer = sanitizeDoubtAnswer(parseModelJson(rawText));
  if (!cleanAnswer.directAnswer && !cleanAnswer.originExplanation) {
    throw new Error('Teacher model returned an incomplete doubt answer.');
  }

  return { answer: cleanAnswer, model: TEACHER_MODEL };
}
