// Local development & verification server matching Vercel cleanUrls behavior and /api/enquiry
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const enquiryHandler = require('./api/enquiry.js');
const adminEnquiriesHandler = require('./api/admin/enquiries.js');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function resolveFile(urlPath) {
  let clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean === '/') return path.join(DIST, 'index.html');
  if (clean.endsWith('/') && clean.length > 1) clean = clean.slice(0, -1);

  const direct = path.join(DIST, clean);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;

  const htmlFile = path.join(DIST, `${clean}.html`);
  if (fs.existsSync(htmlFile) && fs.statSync(htmlFile).isFile()) return htmlFile;

  const indexFile = path.join(DIST, clean, 'index.html');
  if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) return indexFile;

  return null;
}

const server = http.createServer(async (req, res) => {
  const reqUrl = req.url || '/';
  if (reqUrl.startsWith('/api/admin/enquiries')) {
    return adminEnquiriesHandler(req, res);
  }
  if (reqUrl.startsWith('/api/enquiry')) {
    return enquiryHandler(req, res);
  }

  let file = resolveFile(reqUrl);
  let status = 200;
  if (!file) {
    file = path.join(DIST, '404.html');
    status = 404;
  }

  const ext = path.extname(file).toLowerCase();
  res.statusCode = status;
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  if (file.endsWith('llms.txt') || file.endsWith('llms-full.txt')) {
    res.setHeader('X-Robots-Tag', 'all');
  }
  fs.createReadStream(file).pipe(res);
});

const PORT = Number(process.env.PORT || 4173);
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Markitly local server listening on http://127.0.0.1:${PORT}`);
});
