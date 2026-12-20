// Minimal local server: serves the import page and a JSON endpoint.
//   npm start            -> live search (Photon / OpenStreetMap)
//   npm run start:offline -> built-in NYC sample places, no network

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importPlaces, createProvider } from './src/importer.js';
import { CITIES } from './src/cities.js';

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = fileURLToPath(new URL('./public/', import.meta.url));
const MAX_BODY_BYTES = 100_000;
const MAX_ENTRIES = 100;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const provider = createProvider();

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/cities') {
      const cities = Object.entries(CITIES).map(([id, c]) => ({ id, name: c.name }));
      return sendJson(res, 200, { cities, provider: provider.name });
    }

    if (req.method === 'POST' && req.url === '/api/import') {
      const { text, cityId } = JSON.parse(await readBody(req));
      if (typeof text !== 'string' || !CITIES[cityId]) {
        return sendJson(res, 400, { error: 'Send { text: string, cityId: one of ' + Object.keys(CITIES).join(', ') + ' }' });
      }
      if (text.split('\n').length > MAX_ENTRIES) {
        return sendJson(res, 400, { error: `Paste at most ${MAX_ENTRIES} places at a time.` });
      }
      return sendJson(res, 200, await importPlaces(text, { cityId, provider }));
    }

    if (req.method === 'GET') return serveStatic(req, res);

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, err.status ?? 500, { error: err.message });
  }
});

async function serveStatic(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (file.includes('..')) return sendJson(res, 404, { error: 'Not found' });

  try {
    const body = await readFile(join(PUBLIC_DIR, file));
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    sendJson(res, 404, { error: 'Not found' });
  }
}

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

server.listen(PORT, () => {
  console.log(`Place import prototype: http://localhost:${PORT}  (provider: ${provider.name})`);
});
