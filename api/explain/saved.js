export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  // Stateless Vercel deployment stores saved explanations & doubts in the browser's IndexedDB local database.
  return res.status(200).json({
    found: false,
    stateless: true,
    explanation: null,
    doubts: []
  });
}
