import { generateStructuredDoubtAnswer, makeCacheKey, normalizeTeacherLanguage } from '../_teacherCore.js';

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = await readBody(req);
    const cleanDoubt = String(body?.doubt || '').trim().slice(0, 800);
    if (!cleanDoubt) {
      return res.status(400).json({ error: 'Please type your doubt before asking the teacher.' });
    }

    const safeLang = normalizeTeacherLanguage(body?.language);
    const cleanQ = String(body?.question || '').trim();
    const explanationKey =
      String(body?.explanationKey || '').trim() ||
      makeCacheKey({ questionId: body?.questionId || '', question: cleanQ, language: safeLang });

    const priorDoubts = Array.isArray(body?.priorDoubts) ? body.priorDoubts : [];

    const { answer, model } = await generateStructuredDoubtAnswer({
      questionText: cleanQ,
      options: body?.options && typeof body.options === 'object' ? body.options : {},
      correctKey: String(body?.correctKey || '').toUpperCase().trim(),
      previousOriginReason: String(body?.previousOriginReason || ''),
      previousFormula: String(body?.previousFormula || ''),
      priorDoubts,
      doubt: cleanDoubt,
      language: safeLang
    });

    const created = {
      id: Date.now(),
      explanationKey,
      questionId: String(body?.questionId || '').trim(),
      language: safeLang,
      doubt: cleanDoubt,
      answer,
      model,
      createdAt: new Date().toISOString()
    };

    return res.status(200).json({
      explanationKey,
      doubt: created,
      doubts: [...priorDoubts, created],
      savedInDb: true,
      storageMode: 'browser-db',
      model
    });
  } catch (err) {
    const status = Number(err?.statusCode || err?.status || 502);
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: err?.message || 'Failed to answer follow-up doubt.'
    });
  }
}
