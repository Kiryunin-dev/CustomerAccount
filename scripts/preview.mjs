import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/customer-account/browser/', import.meta.url));
const base = '/CustomerAccount/';
const origin = 'http://127.0.0.1:4173';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

// Use exact, case-sensitive URLs even on Windows. Request paths never reach the filesystem.
const files = new Map();
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  const type = mime[extname(entry.name)];
  if (!entry.isFile() || !type) continue;
  const path = join(entry.parentPath, entry.name);
  const url = base + relative(root, path).split(sep).join('/');
  files.set(url, { type, content: await readFile(path) });
}
const index = files.get(base + 'index.html');
if (!index) throw new Error('Сначала выполните npm run build:pages');
files.set(base, index);

export function createPreviewServer() {
  return createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    const url = URL.parse(req.url, origin);
    if (!url || url.origin !== origin) return res.writeHead(400).end();
    if (url.pathname === base.slice(0, -1)) {
      return res.writeHead(308, { Location: base + url.search }).end();
    }
    const file = files.get(url.pathname);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type': file.type,
      'Content-Length': file.content.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : file.content);
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createPreviewServer().listen(4173, '127.0.0.1', () => console.log(origin + base));
}
