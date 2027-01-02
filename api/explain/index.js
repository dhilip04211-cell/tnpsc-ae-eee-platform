import { generateStructuredExplanation, makeCacheKey, normalizeTeacherLanguage } from '../_teacherCore.js';

function applyCors(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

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
  applyCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = await readBody(req);
    const cleanQ = String(body?.question || '').trim();
    const rawKey = String(body?.correctKey || '').toUpperCase().trim();
    const safeKey = ['A', 'B', 'C', 'D'].includes(rawKey) ? rawKey : '';
    const safeLang = normalizeTeacherLanguage(body?.language);
    const options = body?.options && typeof body.options === 'object' ? body.options : {};

    if (!cleanQ) {
      return res.status(400).json({ error: 'Valid question text is required.' });
    }

    const explanationKey = makeCacheKey({
      questionId: body?.questionId || '',
      question: cleanQ,
      language: safeLang
    });

    const { explanation, model } = await generateStructuredExplanation({
      question: cleanQ,
      options,
      correctKey: safeKey,
      shortExplanation: String(body?.shortExplanation || ''),
      unitTitle: String(body?.unitTitle || ''),
      topicTitle: String(body?.topicTitle || ''),
      subtopic: String(body?.subtopic || ''),
      chapter: String(body?.chapter || ''),
      bookPart: String(body?.bookPart || ''),
      language: safeLang
    });

    return res.status(200).json({
      explanationKey,
      explanation,
      doubts: [],
      cached: false,
      savedInDb: true,
      storageMode: 'browser-db',
      language: safeLang,
      model,
      savedAt: new Date().toISOString()
    });
  } catch (err) {
    const status = Number(err?.statusCode || err?.status || 502);
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: err?.message || 'Failed to generate teacher explanation.'
    });
  }
}
