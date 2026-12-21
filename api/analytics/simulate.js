import { getStore } from '../_store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const store = getStore();
  const count = Math.min(200, Math.max(1, Number(req.body?.count) || 40));
  const metrics = store.simulateSessions(count);
  return res.status(200).json({ ok: true, metrics });
}
