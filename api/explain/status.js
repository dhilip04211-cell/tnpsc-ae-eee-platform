import { TEACHER_MODEL, hasValidGeminiKey } from '../_teacherCore.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return res.status(200).json({
    available: hasValidGeminiKey(),
    model: TEACHER_MODEL,
    runtime: 'vercel'
  });
}
