'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4000;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, 'data', 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2'
};

const SPA_ROUTES = new Set([
  '/',
  '/about',
  '/services',
  '/services/graphic-design',
  '/services/video-editing',
  '/how-it-works',
  '/contact',
  '/careers',
  '/privacy-policy',
  '/terms'
]);

function readDB() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading DB:', err);
    return { settings: {}, services: [], portfolio: [], enquiries: [] };
  }
}

function writeDB(data) {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmpPath = DB_PATH + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function sendJSON(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeStr(val, maxLen = 1000) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();

  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // ===== API ROUTES =====
  if (pathname.startsWith('/api/')) {
    try {
      // GET /api/data: public data (settings without passcode, services, portfolio)
      if (method === 'GET' && pathname === '/api/data') {
        const db = readDB();
        const safeSettings = { ...db.settings };
        delete safeSettings.adminPasscode;
        return sendJSON(res, 200, {
          settings: safeSettings,
          services: db.services || [],
          portfolio: db.portfolio || []
        });
      }

      // POST /api/admin/auth: verify admin passcode
      if (method === 'POST' && pathname === '/api/admin/auth') {
        const body = await readBody(req);
        const db = readDB();
        const expected = (db.settings && db.settings.adminPasscode) || 'markitly2026';
        if (sanitizeStr(body.passcode, 100) === expected) {
          return sendJSON(res, 200, { ok: true });
        }
        return sendJSON(res, 401, { ok: false, error: 'Invalid admin passcode' });
      }

      // GET /api/enquiries
      if (method === 'GET' && pathname === '/api/enquiries') {
        const db = readDB();
        return sendJSON(res, 200, { enquiries: db.enquiries || [] });
      }

      // POST /api/enquiries: create B2B partnership enquiry with spam protection
      if (method === 'POST' && pathname === '/api/enquiries') {
        const body = await readBody(req);

        // Honeypot spam protection
        if (body.website_url && String(body.website_url).trim() !== '') {
          return sendJSON(res, 201, {
            ok: true,
            enquiry: { id: 'ENQ-FILTERED', createdAt: new Date().toISOString() }
          });
        }

        const fullName = sanitizeStr(body.fullName, 120);
        const agencyName = sanitizeStr(body.agencyName, 150);
        const email = sanitizeStr(body.email, 160);
        const phone = sanitizeStr(body.phone, 50);
        const country = sanitizeStr(body.country, 100);
        const monthlyVolume = sanitizeStr(body.monthlyVolume, 120);
        const details = sanitizeStr(body.details, 3000);
        const services = Array.isArray(body.services)
          ? body.services.map(s => sanitizeStr(String(s), 100)).filter(Boolean)
          : [];

        if (!fullName || !agencyName || !email || !phone || !country) {
          return sendJSON(res, 400, {
            ok: false,
            error: 'Please complete all required partnership fields.'
          });
        }

        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRe.test(email)) {
          return sendJSON(res, 400, { ok: false, error: 'Please provide a valid business email address.' });
        }

        const db = readDB();
        const enquiry = {
          id: 'ENQ-' + Date.now().toString(36).toUpperCase(),
          fullName,
          agencyName,
          email,
          phone,
          country,
          services: services.length ? services : ['General White-Label Enquiry'],
          monthlyVolume: monthlyVolume || 'Not specified',
          details,
          status: 'New',
          isSample: false,
          createdAt: new Date().toISOString()
        };

        db.enquiries = [enquiry, ...(db.enquiries || [])];
        writeDB(db);

        return sendJSON(res, 201, {
          ok: true,
          enquiry,
          notifyEmail: db.settings?.salesEmail || 'Sales@markitly.co.in'
        });
      }

      // PATCH /api/enquiries/:id
      if (method === 'PATCH' && pathname.startsWith('/api/enquiries/')) {
        const id = decodeURIComponent(pathname.slice('/api/enquiries/'.length));
        const body = await readBody(req);
        const db = readDB();
        const idx = (db.enquiries || []).findIndex(e => e.id === id);
        if (idx === -1) return sendJSON(res, 404, { error: 'Enquiry not found' });

        if (body.status) {
          db.enquiries[idx].status = sanitizeStr(body.status, 40);
        }
        writeDB(db);
        return sendJSON(res, 200, { ok: true, enquiry: db.enquiries[idx] });
      }

      // DELETE /api/enquiries/:id
      if (method === 'DELETE' && pathname.startsWith('/api/enquiries/')) {
        const id = decodeURIComponent(pathname.slice('/api/enquiries/'.length));
        const db = readDB();
        const before = (db.enquiries || []).length;
        db.enquiries = (db.enquiries || []).filter(e => e.id !== id);
        if (db.enquiries.length === before) return sendJSON(res, 404, { error: 'Enquiry not found' });
        writeDB(db);
        return sendJSON(res, 200, { ok: true });
      }

      // POST /api/portfolio: add portfolio project
      if (method === 'POST' && pathname === '/api/portfolio') {
        const body = await readBody(req);
        const title = sanitizeStr(body.title, 180);
        const category = sanitizeStr(body.category, 80);
        if (!title || !category) {
          return sendJSON(res, 400, { error: 'Title and category are required' });
        }

        const gradients = {
          'Graphic Design': 'linear-gradient(135deg, #131B4B 0%, #4338CA 55%, #3B82F6 100%)',
          'Video Editing': 'linear-gradient(135deg, #5B21B6 0%, #7C3AED 50%, #D946EF 100%)',
          'Social Media': 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #06B6D4 100%)',
          'Branding': 'linear-gradient(135deg, #1E1B4B 0%, #6D28D9 60%, #EC4899 100%)',
          'Motion Graphics': 'linear-gradient(135deg, #172554 0%, #2563EB 55%, #7C3AED 100%)'
        };

        const db = readDB();
        const project = {
          id: 'proj-' + Date.now().toString(36),
          title,
          category,
          format: sanitizeStr(body.format, 140) || 'Custom Creative Production',
          turnaround: sanitizeStr(body.turnaround, 60) || '48 Hours',
          summary: sanitizeStr(body.summary, 800) || 'White-label creative asset produced for agency client delivery.',
          deliverables: Array.isArray(body.deliverables)
            ? body.deliverables.map(d => sanitizeStr(String(d), 100)).filter(Boolean)
            : sanitizeStr(body.deliverablesText || '', 500).split(',').map(s => s.trim()).filter(Boolean),
          gradient: sanitizeStr(body.gradient, 200) || gradients[category] || gradients['Graphic Design'],
          imageUrl: sanitizeStr(body.imageUrl, 500),
          accentColor: '#7C3AED',
          isSample: Boolean(body.isSample),
          createdAt: new Date().toISOString()
        };

        db.portfolio = [project, ...(db.portfolio || [])];
        writeDB(db);
        return sendJSON(res, 201, { ok: true, project });
      }

      // PUT /api/portfolio/:id: update portfolio project
      if (method === 'PUT' && pathname.startsWith('/api/portfolio/')) {
        const id = decodeURIComponent(pathname.slice('/api/portfolio/'.length));
        const body = await readBody(req);
        const db = readDB();
        const idx = (db.portfolio || []).findIndex(p => p.id === id);
        if (idx === -1) return sendJSON(res, 404, { error: 'Project not found' });

        const current = db.portfolio[idx];
        db.portfolio[idx] = {
          ...current,
          title: sanitizeStr(body.title, 180) || current.title,
          category: sanitizeStr(body.category, 80) || current.category,
          format: sanitizeStr(body.format, 140) || current.format,
          turnaround: sanitizeStr(body.turnaround, 60) || current.turnaround,
          summary: sanitizeStr(body.summary, 800) || current.summary,
          deliverables: Array.isArray(body.deliverables)
            ? body.deliverables.map(d => sanitizeStr(String(d), 100)).filter(Boolean)
            : (typeof body.deliverablesText === 'string'
                ? body.deliverablesText.split(',').map(s => s.trim()).filter(Boolean)
                : current.deliverables),
          imageUrl: typeof body.imageUrl === 'string' ? sanitizeStr(body.imageUrl, 500) : current.imageUrl,
          isSample: typeof body.isSample === 'boolean' ? body.isSample : current.isSample
        };

        writeDB(db);
        return sendJSON(res, 200, { ok: true, project: db.portfolio[idx] });
      }

      // DELETE /api/portfolio/:id
      if (method === 'DELETE' && pathname.startsWith('/api/portfolio/')) {
        const id = decodeURIComponent(pathname.slice('/api/portfolio/'.length));
        const db = readDB();
        const before = (db.portfolio || []).length;
        db.portfolio = (db.portfolio || []).filter(p => p.id !== id);
        if (db.portfolio.length === before) return sendJSON(res, 404, { error: 'Project not found' });
        writeDB(db);
        return sendJSON(res, 200, { ok: true });
      }

      // PUT /api/services/:id: update service info
      if (method === 'PUT' && pathname.startsWith('/api/services/')) {
        const id = decodeURIComponent(pathname.slice('/api/services/'.length));
        const body = await readBody(req);
        const db = readDB();
        const idx = (db.services || []).findIndex(s => s.id === id);
        if (idx === -1) return sendJSON(res, 404, { error: 'Service not found' });

        const current = db.services[idx];
        db.services[idx] = {
          ...current,
          title: sanitizeStr(body.title, 140) || current.title,
          shortDesc: sanitizeStr(body.shortDesc, 500) || current.shortDesc,
          badge: sanitizeStr(body.badge, 60) || current.badge,
          turnaround: sanitizeStr(body.turnaround, 60) || current.turnaround,
          deliverables: Array.isArray(body.deliverables)
            ? body.deliverables.map(d => sanitizeStr(String(d), 120)).filter(Boolean)
            : current.deliverables
        };

        writeDB(db);
        return sendJSON(res, 200, { ok: true, service: db.services[idx] });
      }

      // PUT /api/settings: update website content & settings
      if (method === 'PUT' && pathname === '/api/settings') {
        const body = await readBody(req);
        const db = readDB();
        const allowedKeys = [
          'brandName',
          'mainTagline',
          'supportingTagline',
          'positioningStatement',
          'ultimateMessage',
          'heroSubheadline',
          'ctaHeadline',
          'ctaDescription',
          'contactEmail',
          'whatsappNumber',
          'calendlyUrl',
          'adminPasscode'
        ];
        allowedKeys.forEach(k => {
          if (typeof body[k] === 'string' && body[k].trim() !== '') {
            db.settings[k] = sanitizeStr(body[k], 600);
          }
        });
        writeDB(db);
        const safeSettings = { ...db.settings };
        delete safeSettings.adminPasscode;
        return sendJSON(res, 200, { ok: true, settings: safeSettings });
      }

      return sendJSON(res, 404, { error: 'API endpoint not found' });
    } catch (err) {
      console.error('API Error:', err);
      return sendJSON(res, 500, { error: err.message || 'Internal Server Error' });
    }
  }

  // ===== LEGACY REDIRECTS =====
  if (pathname === '/become-a-partner' || pathname === '/white-label-partnership') {
    res.writeHead(302, { Location: '/contact' });
    return res.end();
  }
  if (pathname === '/portfolio') {
    res.writeHead(302, { Location: '/services' });
    return res.end();
  }

  // ===== STATIC FILE & SPA ROUTING =====
  if (SPA_ROUTES.has(pathname)) {
    const indexPath = path.join(ROOT, 'index.html');
    const html = fs.readFileSync(indexPath);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    return res.end(html);
  }

  // Prevent directory traversal
  const safeRelative = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT, safeRelative);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

function startServer(portToUse) {
  server.listen(portToUse, '0.0.0.0', () => {
    console.log(`Markitly server running at http://localhost:${portToUse}`);
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const currentPort = Number(err.port || PORT);
    const nextPort = currentPort + 1;
    console.log(`Port ${currentPort} is already in use. Retrying on port ${nextPort}...`);
    startServer(nextPort);
  } else {
    console.error('Server error:', err);
    process.exit(1);
  }
});

startServer(PORT);
