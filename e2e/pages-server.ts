/**
 * Serves dist-pages the way GitHub Pages does: below the name of the repository, with the
 * page 404.html for unknown addresses, and with a redirect from /mars to /mars/.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const ROOT = 'dist-pages/browser';
const BASE = '/solarsystem/';
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const { pathname, search } = new URL(request.url ?? '/', 'http://localhost');
  let file = pathname.startsWith(BASE)
    ? join(ROOT, normalize(decodeURIComponent(pathname.slice(BASE.length - 1))))
    : '';
  if (file && existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) {
      response.writeHead(301, { location: `${pathname}/${search}` }).end();
      return;
    }
    file = join(file, 'index.html');
  }
  const isFound = file !== '' && existsSync(file);
  const served = isFound ? file : join(ROOT, '404.html');
  response.writeHead(isFound ? 200 : 404, { 'content-type': TYPES[extname(served)] });
  createReadStream(served).pipe(response);
}).listen(4301);
