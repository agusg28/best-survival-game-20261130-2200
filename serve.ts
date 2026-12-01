// ==== TEALFALL — DEV SERVER ====
// Serves game/ on http://localhost:8080 so the game can be played locally.
// Node 22, standard library only. Refuses any path outside game/.

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = Number(process.argv[2] ?? 8080);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

createServer((request, response) => {
  const raw = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const rel = normalize(raw).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]/, '');
  const file = join(root, rel === '' ? 'index.html' : rel);
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end('not found\n');
    return;
  }
  const ext = file.slice(file.lastIndexOf('.'));
  response.writeHead(200, { 'content-type': MIME[ext] ?? 'application/octet-stream' });
  response.end(readFileSync(file));
}).listen(port, () => console.log(`TEALFALL at http://localhost:${port}`));
