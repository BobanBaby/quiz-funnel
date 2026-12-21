import { getStore } from './_store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const store = getStore();
    const saved = store.recordEvent(req.body || {});
    return res.status(201).json({ ok: true, event: saved });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Bad request' });
  }
}
