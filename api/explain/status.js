import { TEACHER_MODEL, hasValidGeminiKey } from '../_teacherCore.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return res.status(200).json({
    available: hasValidGeminiKey(),
    model: TEACHER_MODEL,
    runtime: 'vercel'
  });
}
