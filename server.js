// Tiny static server for local play. Run `npm start`, then open the printed address.
// The second address works on a phone connected to the same Wi-Fi.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 5173;
// Only game files are served, so nothing else in this folder is exposed on the network.
const allowed = /^((index|privacy)\.html|(js|css|art|voice)[\\/].+)$/;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary',
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const rel = normalize(path === '/' ? 'index.html' : path.slice(1));
    if (rel.startsWith('..') || rel.includes(`${sep}..`) || !allowed.test(rel)) throw new Error('not found');
    const body = await readFile(join(root, rel));
    const head = { 'content-type': types[extname(rel)] || 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
    const part = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range ?? '');
    if (part && +part[1] <= +part[2] && +part[2] < body.length) {
      res.writeHead(206, { ...head, 'content-range': `bytes ${part[1]}-${part[2]}/${body.length}` });
      res.end(body.subarray(+part[1], +part[2] + 1));
    } else res.writeHead(200, head).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`The game is already running. Open http://localhost:${port}\n(If something else uses that address, close it and try again.)`);
  process.exitCode = 1;
}).listen(port, () => {
  console.log(`ගම වටේ (Gama Wate)\n  This computer:  http://localhost:${port}`);
  for (const list of Object.values(networkInterfaces()))
    for (const n of list) if (n.family === 'IPv4' && !n.internal) console.log(`  Phone on Wi-Fi: http://${n.address}:${port}`);
});
