// Minimal local server for the day planner page.
//   npm start -> http://localhost:3001

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { planTrip } from './src/plan.js';
import { PACES } from './src/walking.js';
import { SAMPLE_PLACES, SAMPLE_HOTEL } from './src/sample-trip.js';

const PORT = Number(process.env.PORT ?? 3001);
const PAGE = fileURLToPath(new URL('./public/index.html', import.meta.url));
const MAX_BODY_BYTES = 500_000;
const MAX_PLACES = 40;

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(await readFile(PAGE));
    }

    if (req.method === 'GET' && req.url === '/api/sample') {
      const paces = Object.entries(PACES).map(([id, p]) => ({ id, label: p.label, maxWalkKm: p.maxWalkKm }));
      return sendJson(res, 200, { hotel: SAMPLE_HOTEL, places: SAMPLE_PLACES, paces });
    }

    if (req.method === 'POST' && req.url === '/api/plan') {
      const input = JSON.parse(await readBody(req));
      if (Array.isArray(input?.places) && input.places.length > MAX_PLACES) {
        return sendJson(res, 400, { error: `Plan at most ${MAX_PLACES} places at a time.` });
      }
      try {
        return sendJson(res, 200, planTrip(input));
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, err.status ?? 500, { error: err.message });
  }
});

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

server.listen(PORT, () => console.log(`Day planner prototype: http://localhost:${PORT}`));
