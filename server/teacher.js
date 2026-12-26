import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

function hasValidApiKey() {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  if (!key || key.length < 20) return false;
  if (/^(MY_|YOUR_|PLACEHOLDER|REPLACE)/i.test(key)) return false;
  return true;
}

const teacherAi = hasValidApiKey()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

const TEACHER_MODEL = 'gemini-helium';
const CACHE_VERSION = 'v1-teacher';

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    hook: {
      type: 'string',
      description: '1-2 crisp sentences giving a real-world analogy or intuitive picture so the concept clicks immediately.'
    },
    conceptBridge: {
      type: 'string',
      description: 'Connect-the-dots explanation linking the question directly to the underlying physical law, circuit behavior, or principle — explain WHY the answer comes out this way, not just what it is.'
    },
    stepByStep: {
      type: 'array',
      description: 'Ordered teaching steps: full formula derivation with units & intermediate values for numericals, OR statement-by-statement truth check / List-I to List-II matching / Assertion-Reason causal check for multi-statement questions.',
      items: { type: 'string' }
    },
    relatedFormula: {
      type: 'string',
      description: 'The single core formula or governing rule to remember (clean Unicode math like Φ = B·A, N_s = 120f/P, Z = R + j(X_L − X_C)). Empty string if purely conceptual.'
    },
    whyOthersWrong: {
      type: 'array',
      description: 'Briefly explain why each of the 3 incorrect options is wrong or what exam trap leads students to pick it.',
      items: { type: 'string' }
    },
    examShortcut: {
      type: 'string',
      description: 'A 10-second TNPSC/TNEB AE exam trick, sanity check, or elimination rule.'
    }
  },
  required: ['hook', 'conceptBridge', 'stepByStep', 'relatedFormula', 'whyOthersWrong', 'examShortcut']
};

function getCacheDir(rootDir) {
  const dir = path.join(rootDir, 'data', 'teacher-cache');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function makeCacheKey({ questionId, question, correctKey, language }) {
  return crypto
    .createHash('sha256')
    .update(`${CACHE_VERSION}|${language}|${questionId || ''}|${correctKey || ''}|${String(question || '').slice(0, 600)}`)
    .digest('hex');
}

function buildSystemInstruction(language) {
  if (language === 'ta-en') {
    return [
      'You are a beloved, crystal-clear veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor teaching in Tamil-English (Thanglish: simple Tamil sentences written in clear Tamil script mixed naturally with standard English engineering terms, symbols, and units).',
      'Students often get frustrated by YCT book short answers that skip derivation steps or jump straight to an option. Your job is to CONNECT THE DOTS like a real classroom teacher standing at the board.',
      'Always explain WHY the answer comes like this from first principles:',
      '- For numerical/formula questions: show EVERY algebraic rearrangement, unit conversion, and intermediate arithmetic step.',
      '- For multi-statement ("Consider the following", 1/2/3, (i)/(ii)) questions: check EACH statement individually as TRUE or FALSE and explain why.',
      '- For Match-the-Following (List-I / List-II): pair every single item cleanly and state the physical reason.',
      '- For Assertion (A) / Reason (R): test A alone, test R alone, then explicitly check whether R causes A.',
      '- For diagram-based questions: describe the exact standard circuit/topology/waveform implied by the question and solve directly from it.',
      '- Explain why the 3 wrong options are traps.',
      'Keep every line crisp, accurate, technically faithful, and zero fluff. Use clean Unicode math symbols (Ω, μ, π, φ, θ, α, β, Δ, √, ×, ÷, ±, ≈, ≤, ≥, →).'
    ].join('\n');
  }

  return [
    'You are a veteran TNPSC / TNEB Assistant Engineer (EEE, Subject Code 400) professor known for making students truly understand every MCQ.',
    'Students complain that YCT short answers jump straight to the answer without explaining the logic or skipping derivation steps. Your job is to CONNECT THE DOTS like a real classroom teacher standing at the board.',
    'Always explain WHY the answer comes out this way from first principles:',
    '- For numerical/formula questions: write EVERY algebraic rearrangement, unit conversion, and intermediate arithmetic step clearly.',
    '- For multi-statement ("Consider the following", 1/2/3, (i)/(ii)) questions: evaluate EACH statement individually as TRUE or FALSE with a crisp reason.',
    '- For Match-the-Following (List-I / List-II): match every pair cleanly and state the physical/governing reason.',
    '- For Assertion (A) / Reason (R): test A independently, test R independently, then explicitly check whether R explains A.',
    '- For diagram-based questions: state the exact standard circuit/phasor/characteristic diagram referenced and trace the logic directly.',
    '- Explicitly explain why each of the 3 wrong options is incorrect or a common exam trap.',
    'Be mathematically exact, concise, warm, and crisp. Use clean Unicode math symbols (Ω, μ, π, φ, θ, α, β, Δ, √, ×, ÷, ±, ≈, ≤, ≥, →).'
  ].join('\n');
}

function buildUserPrompt({ question, options, correctKey, shortExplanation, unitTitle, topicTitle, subtopic, chapter, bookPart }) {
  const optLines = ['A', 'B', 'C', 'D']
    .map(k => `(${k}) ${options?.[k] ?? ''}`)
    .join('\n');

  const ctx = [unitTitle, topicTitle, subtopic, chapter, bookPart].filter(Boolean).join(' · ');

  return [
    ctx ? `Syllabus Context: ${ctx}` : '',
    `Question:\n${String(question || '').trim()}`,
    `Options:\n${optLines}`,
    `Official YCT Correct Answer: (${correctKey})`,
    shortExplanation ? `YCT Book Short Explanation (expand & connect the dots — do NOT merely copy it):\n${String(shortExplanation).trim()}` : '',
    'Teach the student step by step so they deeply understand WHY this answer is right, how to derive/verify it from scratch, and why the other options fail.'
  ]
    .filter(Boolean)
    .join('\n\n');
}

function sanitizeResult(parsed) {
  const asString = v => (typeof v === 'string' ? v.trim() : '');
  const asArray = v =>
    Array.isArray(v)
      ? v.map(x => String(x || '').trim()).filter(Boolean).slice(0, 10)
      : [];

  return {
    hook: asString(parsed?.hook),
    conceptBridge: asString(parsed?.conceptBridge),
    stepByStep: asArray(parsed?.stepByStep),
    relatedFormula: asString(parsed?.relatedFormula),
    whyOthersWrong: asArray(parsed?.whyOthersWrong),
    examShortcut: asString(parsed?.examShortcut)
  };
}

export function isTeacherConfigured() {
  return Boolean(teacherAi && hasValidApiKey());
}

export async function explainQuestionDeeply({
  rootDir,
  questionId = '',
  question,
  options,
  correctKey,
  shortExplanation = '',
  unitTitle = '',
  topicTitle = '',
  subtopic = '',
  chapter = '',
  bookPart = '',
  language = 'en',
  forceRefresh = false
}) {
  if (!teacherAi || !hasValidApiKey()) {
    const err = new Error('Deep teacher explanation service is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const cleanQ = String(question || '').trim();
  const safeKey = ['A', 'B', 'C', 'D'].includes(String(correctKey || '').toUpperCase())
    ? String(correctKey).toUpperCase()
    : '';

  if (!cleanQ || !safeKey || !options || typeof options !== 'object') {
    const err = new Error('Valid question text, options, and correctKey (A–D) are required.');
    err.statusCode = 400;
    throw err;
  }

  const safeLang = language === 'ta-en' ? 'ta-en' : 'en';
  const cacheDir = getCacheDir(rootDir);
  const cacheKey = makeCacheKey({ questionId, question: cleanQ, correctKey: safeKey, language: safeLang });
  const cachePath = path.join(cacheDir, `${cacheKey}.json`);

  if (!forceRefresh && fs.existsSync(cachePath)) {
    try {
      const saved = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (saved && saved.conceptBridge && Array.isArray(saved.stepByStep)) {
        return { explanation: saved, cached: true, language: safeLang, model: TEACHER_MODEL };
      }
    } catch {
      // ignore corrupted cache file and regenerate
    }
  }

  const systemInstruction = buildSystemInstruction(safeLang);
  const userPrompt = buildUserPrompt({
    question: cleanQ,
    options,
    correctKey: safeKey,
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
      const interaction = await teacherAi.interactions.create({
        model: TEACHER_MODEL,
        system_instruction: systemInstruction,
        input: userPrompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA
        },
        store: false
      });

      const rawText = interaction?.output_text;
      if (!rawText) {
        throw new Error('Teacher model returned an empty response.');
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // Fallback only for stray markdown fences around otherwise valid JSON
        const stripped = String(rawText).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        parsed = JSON.parse(stripped);
      }

      const clean = sanitizeResult(parsed);
      if (!clean.conceptBridge && !clean.stepByStep.length) {
        throw new Error('Teacher model returned incomplete structured explanation.');
      }

      try {
        fs.writeFileSync(cachePath, JSON.stringify(clean, null, 2), 'utf8');
      } catch {
        // Non-fatal if cache write fails
      }

      return { explanation: clean, cached: false, language: safeLang, model: TEACHER_MODEL };
    } catch (err) {
      lastErr = err;
      const code = Number(err?.statusCode || err?.status || 0);
      if (code >= 400 && code < 500 && code !== 429) {
        break;
      }
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 450));
      }
    }
  }

  throw lastErr || new Error('Failed to generate deep teacher explanation.');
}
