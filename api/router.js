import { getStore } from './_store.js';
import { mapAnswersToProducts } from '../src/quizEngine.js';

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const store = getStore();
  await store.syncFromRemote();

  try {
    if (req.method === 'POST' && pathname === '/api/events') {
      const saved = store.recordEvent(req.body || {});
      await store.persistToRemote();
      return res.status(201).json({ ok: true, event: saved });
    }

    if (req.method === 'GET' && pathname === '/api/analytics') {
      const deviceFilter = url.searchParams.get('device') || 'all';
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(store.getMetrics({ deviceFilter }));
    }

    if (req.method === 'POST' && pathname === '/api/analytics/simulate') {
      const count = Math.min(200, Math.max(1, Number(req.body?.count) || 40));
      const metrics = store.simulateSessions(count);
      await store.persistToRemote();
      return res.status(200).json({ ok: true, metrics });
    }

    if (req.method === 'POST' && pathname === '/api/analytics/reset') {
      store.reset();
      await store.persistToRemote();
      return res.status(200).json({ ok: true, metrics: store.getMetrics() });
    }

    if (req.method === 'POST' && pathname === '/api/recommend') {
      const recommendation = mapAnswersToProducts(req.body?.answers || {});
      return res.status(200).json(recommendation);
    }

    return res.status(404).json({ error: 'Not found' });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Bad request' });
  }
}
