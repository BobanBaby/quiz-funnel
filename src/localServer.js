import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AnalyticsStore } from './analyticsStore.js';
import { mapAnswersToProducts } from './quizEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DEFAULT_DATA_FILE = path.join(ROOT_DIR, 'data', 'events.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

export function createAppServer({ dataFilePath = DEFAULT_DATA_FILE } = {}) {
  const store = new AnalyticsStore(dataFilePath);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    try {
      // API routes
      if (req.method === 'POST' && pathname === '/api/events') {
        const body = await readJsonBody(req);
        const saved = store.recordEvent(body);
        return sendJson(res, 201, { ok: true, event: saved });
      }

      if (req.method === 'GET' && pathname === '/api/analytics') {
        const deviceFilter = url.searchParams.get('device') || 'all';
        return sendJson(res, 200, store.getMetrics({ deviceFilter }));
      }

      if (req.method === 'POST' && pathname === '/api/analytics/simulate') {
        const body = await readJsonBody(req);
        const count = Math.min(200, Math.max(1, Number(body.count) || 40));
        const metrics = store.simulateSessions(count);
        return sendJson(res, 200, { ok: true, metrics });
      }

      if (req.method === 'POST' && pathname === '/api/analytics/reset') {
        store.reset();
        return sendJson(res, 200, { ok: true, metrics: store.getMetrics() });
      }

      if (req.method === 'POST' && pathname === '/api/recommend') {
        const body = await readJsonBody(req);
        const recommendation = mapAnswersToProducts(body.answers || {});
        return sendJson(res, 200, recommendation);
      }

      // Serve shared quizEngine.js directly to browser ES modules
      if (req.method === 'GET' && pathname === '/src/quizEngine.js') {
        const enginePath = path.join(__dirname, 'quizEngine.js');
        const content = fs.readFileSync(enginePath, 'utf8');
        res.writeHead(200, { 'Content-Type': MIME_TYPES['.js'] });
        res.end(content);
        return;
      }

      // Static files from public/
      if (req.method === 'GET') {
        const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const resolved = path.resolve(PUBLIC_DIR, safeRel);
        if (!resolved.startsWith(PUBLIC_DIR)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          const ext = path.extname(resolved);
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
          fs.createReadStream(resolved).pipe(res);
          return;
        }
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Bad request' });
    }
  });

  return { server, store };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3456;
  const { server } = createAppServer();
  server.listen(port, () => {
    console.log(`Mobile Quiz Funnel running at http://localhost:${port}`);
  });
}
