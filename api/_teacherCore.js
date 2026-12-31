import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export const TEACHER_MODEL = process.env.GEMINI_TEACHER_MODEL || 'gemini-3.5-flash-lite';
export const CACHE_VERSION = 'v2-rich-teacher';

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

export const EXPLANATION_SCHEMA = {
  type: 'object',
  properties: {
    originReason: {
      type: 'string',
      description: 'First-principles ORIGIN explanation: start from the root physical law, definition, or governing principle and explain WHY this answer is inevitably produced.'
    },
    hook: {
      type: 'string',
      description: '1-2 crisp sentences giving a vivid real-world analogy or mental picture so the concept clicks instantly.'
    },
    conceptBridge: {
      type: 'string',
      description: 'Connect-the-dots reasoning linking the question wording directly to the circuit/machine/system behavior.'
    },
    relatedFormula: {
      type: 'string',
      description: 'The core governing formula or rule using clean Unicode math (e.g., Φ = B·A, N_s = 120f/P, Z = R + j(X_L − X_C)). Empty string if purely conceptual.'
    },
    stepByStep: {
      type: 'array',
      description: 'Ordered detailed steps: full algebraic derivation & unit conversions for numericals, OR TRUE/FALSE check for every statement, OR List-I to List-II match logic.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short step heading (3-6 words).' },
          detail: { type: 'string', description: 'Clear explanation with units/calculations/reasoning.' },
          highlight: { type: 'string', description: 'Short highlighted key result or takeaway chip (e.g., "I = 5 A", "TRUE", "Leads by 90°"). Empty string if none.' }
        },
        required: ['title', 'detail', 'highlight']
      }
    },
    summaryTable: {
      type: 'object',
      description: 'A crystal-clear comparison, truth, matching, or formula-variables table that makes the answer scannable at a glance.',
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
      description: 'Structured visual diagram data to render as a crisp colorful SVG diagram in the app (never output raw SVG/HTML). Choose the best fit: flow, block, comparison, waveform, or none.',
      properties: {
        type: { type: 'string', enum: ['flow', 'block', 'comparison', 'waveform', 'none'] },
        title: { type: 'string' },
        caption: { type: 'string' },
        waveformKind: {
          type: 'string',
          enum: ['none', 'sine', 'phase_lead', 'phase_lag', 'step_response', 'resonance', 'bh_loop', 'rectifier', 'square']
        },
        nodes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              sublabel: { type: 'string' },
              tone: { type: 'string', enum: ['blue', 'green', 'amber', 'purple', 'rose', 'teal'] }
            },
            required: ['label', 'sublabel', 'tone']
          }
        },
        edges: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['type', 'title', 'caption', 'waveformKind', 'nodes', 'edges']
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
    'stepByStep',
    'summaryTable',
    'diagram',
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
      description: 'Clear, direct answer to the student extra doubt in 1-3 crisp sentences.'
    },
    originExplanation: {
      type: 'string',
      description: 'Deep root-cause / first-principles explanation answering WHY for this specific doubt.'
    },
    formulaOrRule: {
      type: 'string',
      description: 'Relevant governing formula or rule in clean Unicode math. Empty string if not needed.'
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
  required: ['directAnswer', 'originExplanation', 'formulaOrRule', 'keyPoints', 'miniTable', 'takeaway']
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
    'ALWAYS start from the ORIGIN (first principles): explain the root physical law, definition, or cause that forces this answer to be true—every answer has a reason, show that exact reason!',
    'ALWAYS include a structured, scannable `summaryTable` (e.g., Statement Truth Table, Option-by-Option Comparison, List-I ⇄ List-II Match Table, Formula Variables & Units, or Condition → Result table) with 2–4 concise columns and 2–6 clear rows.',
    'ALWAYS include a meaningful structured `diagram` object (flow chain of causes, engineering block diagram, side-by-side comparison, or classic waveform schematic like phase_lead / phase_lag / step_response / resonance / bh_loop / rectifier / sine / square) using 3–5 concise labeled nodes and color tones (blue, green, amber, purple, rose, teal). Never output raw SVG or HTML markup.',
    'For numerical/formula questions: show EVERY algebraic rearrangement, unit conversion, and intermediate arithmetic value.',
    'For multi-statement questions: verify EACH statement as TRUE or FALSE with its exact physical reason.',
    'For Match-the-Following: pair every item and explain the physical reason.',
    'For Assertion (A) / Reason (R): test A alone, test R alone, then test whether R causes A.',
    'Explain clearly why each of the incorrect options fails or is a common exam trap.',
    'Use clean Unicode math symbols (Ω, μ, π, φ, θ, α, β, Δ, √, ×, ÷, ±, ≈, ≤, ≥, →, ², ³). Keep every line crisp, accurate, and high-yield.'
  ];

  if (language === 'ta-en') {
    return [
      'You are an inspiring veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor teaching in Tamil-English (Thanglish: simple, natural Tamil sentences in Tamil script mixed with standard English engineering terms, formulas, and units).',
      ...baseRules
    ].join('\n');
  }

  return [
    'You are an inspiring veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor known for making every student truly understand the origin and logic behind every MCQ.',
    ...baseRules
  ].join('\n');
}

export function buildDoubtSystemInstruction(language) {
  if (language === 'ta-en') {
    return [
      'You are a patient, crystal-clear TNPSC / TNEB AE (EEE, Code 400) professor answering a student\'s follow-up extra doubt about an MCQ they just studied.',
      'Reply in Tamil-English (simple Tamil script mixed naturally with English engineering terms, symbols, and units).',
      'Always answer the exact doubt directly, then explain WHY from first principles (origin), give crisp highlighted key points, and include a compact miniTable only when it clarifies comparison/numbers.',
      'Use clean Unicode math symbols (Ω, μ, π, φ, θ, α, β, Δ, √, ×, ÷, ±, ≈, ≤, ≥, →).'
    ].join('\n');
  }
  return [
    'You are a patient, crystal-clear TNPSC / TNEB AE (EEE, Code 400) professor answering a student\'s follow-up extra doubt about an MCQ they just studied.',
    'Always answer the exact doubt directly, then explain WHY from first principles (origin), give crisp highlighted key points, and include a compact miniTable only when it clarifies comparison/numbers.',
    'Use clean Unicode math symbols (Ω, μ, π, φ, θ, α, β, Δ, √, ×, ÷, ±, ≈, ≤, ≥, →).'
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
    'Teach from the origin why this answer came, with clear steps, a colorful comparison/truth/variables table, a visual diagram spec, highlights, wrong-option reasons, and an exam shortcut.'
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
    ? tbl.headers.map((h) => asString(String(h || ''), 80)).filter(Boolean).slice(0, 6)
    : [];
  const rows = Array.isArray(tbl.rows)
    ? tbl.rows
        .filter((r) => Array.isArray(r) && r.length > 0)
        .slice(0, 10)
        .map((r) => r.slice(0, headers.length || 6).map((cell) => asString(String(cell ?? ''), 240)))
    : [];
  return {
    title: asString(tbl.title, 120),
    headers,
    rows
  };
}

function sanitizeDiagram(d) {
  if (!d || typeof d !== 'object') {
    return { type: 'none', title: '', caption: '', waveformKind: 'none', nodes: [], edges: [] };
  }
  const allowedTypes = ['flow', 'block', 'comparison', 'waveform', 'none'];
  const allowedWaves = ['none', 'sine', 'phase_lead', 'phase_lag', 'step_response', 'resonance', 'bh_loop', 'rectifier', 'square'];
  const allowedTones = ['blue', 'green', 'amber', 'purple', 'rose', 'teal'];

  const type = allowedTypes.includes(d.type) ? d.type : 'none';
  const waveformKind = allowedWaves.includes(d.waveformKind) ? d.waveformKind : 'none';
  const nodes = Array.isArray(d.nodes)
    ? d.nodes
        .slice(0, 6)
        .map((n, idx) => ({
          label: asString(String(n?.label || ''), 64),
          sublabel: asString(String(n?.sublabel || ''), 96),
          tone: allowedTones.includes(n?.tone) ? n.tone : allowedTones[idx % allowedTones.length]
        }))
        .filter((n) => n.label)
    : [];
  const edges = Array.isArray(d.edges)
    ? d.edges.slice(0, 6).map((e) => asString(String(e || ''), 48))
    : [];

  return {
    type,
    title: asString(d.title, 120),
    caption: asString(d.caption, 240),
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
            detail: asString(String(s?.detail || ''), 1000),
            highlight: asString(String(s?.highlight || ''), 80)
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
    ? parsed.highlights.map((h) => asString(String(h || ''), 200)).filter(Boolean).slice(0, 6)
    : [];

  return {
    originReason: asString(parsed?.originReason, 2000),
    hook: asString(parsed?.hook, 800),
    conceptBridge: asString(parsed?.conceptBridge, 2000),
    relatedFormula: asString(parsed?.relatedFormula, 300),
    stepByStep,
    summaryTable: sanitizeTable(parsed?.summaryTable),
    diagram: sanitizeDiagram(parsed?.diagram),
    highlights,
    whyOthersWrong,
    examShortcut: asString(parsed?.examShortcut, 600)
  };
}

export function sanitizeDoubtAnswer(parsed) {
  const keyPoints = Array.isArray(parsed?.keyPoints)
    ? parsed.keyPoints.map((k) => asString(String(k || ''), 400)).filter(Boolean).slice(0, 8)
    : [];
  return {
    directAnswer: asString(parsed?.directAnswer, 1200),
    originExplanation: asString(parsed?.originExplanation, 2000),
    formulaOrRule: asString(parsed?.formulaOrRule, 300),
    keyPoints,
    miniTable: sanitizeTable(parsed?.miniTable),
    takeaway: asString(parsed?.takeaway, 400)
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
