import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

function runStaticChecks() {
  const requiredFiles = [
    'index.html',
    'services.html',
    'services/web-software-development.html',
    'services/creative-media.html',
    'services/digital-marketing.html',
    'services/business-support.html',
    'services/data-research.html',
    'industries.html',
    'agency-partnerships.html',
    'for-businesses.html',
    'for-freelancers.html',
    'about.html',
    'contact.html',
    'privacy.html',
    '404.html',
    'sitemap.xml',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'favicon.svg',
    'favicon.ico',
    'favicon-32x32.png',
    'favicon-48x48.png',
    'favicon-192x192.png',
    'assets/logo.png',
    'assets/logo-light.png',
    'assets/og.png',
    'assets/apple-touch-icon.png'
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(DIST, rel)), `Missing dist file: ${rel}`);
  }

  const llms = fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8');
  assert.ok(llms.startsWith('# Markitly'), 'llms.txt must start with # Markitly');
  assert.ok(llms.includes('/services/web-software-development'), 'llms.txt must include dedicated category URL');
  assert.ok(llms.includes('sales@markitly.co.in') && llms.includes('career@markitly.co.in'), 'llms.txt must include verified emails');

  const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
  for (const bot of ['OAI-SearchBot', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
  }

  const indexablePages = [
    'index.html',
    'services.html',
    'services/web-software-development.html',
    'services/creative-media.html',
    'services/digital-marketing.html',
    'services/business-support.html',
    'services/data-research.html',
    'industries.html',
    'agency-partnerships.html',
    'for-businesses.html',
    'for-freelancers.html',
    'about.html',
    'contact.html',
    'privacy.html'
  ];

  const titles = new Set();
  for (const rel of indexablePages) {
    const html = fs.readFileSync(path.join(DIST, rel), 'utf8');
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    assert.ok(titleMatch, `Missing <title> in ${rel}`);
    const title = titleMatch[1];
    assert.ok(title.length <= 60, `Title too long (${title.length} chars) in ${rel}: ${title}`);
    assert.ok(!titles.has(title), `Duplicate title in ${rel}: ${title}`);
    titles.add(title);

    const descMatch = html.match(/<meta name="description" content="([^"]+)">/);
    assert.ok(descMatch, `Missing meta description in ${rel}`);
    const descLen = descMatch[1].length;
    assert.ok(descLen >= 130 && descLen <= 165, `Description length out of target range (${descLen} chars) in ${rel}`);

    const h1Count = (html.match(/<h1[\s>]/g) || []).length;
    assert.equal(h1Count, 1, `Expected 1 <h1> in ${rel}, got ${h1Count}`);

    assert.ok(html.includes('rel="canonical"'), `Missing canonical in ${rel}`);
    assert.ok(html.includes('application/ld+json'), `Missing JSON-LD in ${rel}`);
    assert.ok(html.includes('/favicon.svg') && html.includes('/favicon.ico'), `Missing favicon links in ${rel}`);

    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `Invalid JSON-LD block in ${rel}`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.ok(Array.isArray(parsedLd['@graph']) && parsedLd['@graph'].length >= 3, `Incomplete @graph in ${rel}`);

    // Verify all local /assets/ images referenced exist in dist
    const imgMatches = [...html.matchAll(/src="(\/assets\/[^"]+)"/g)];
    for (const m of imgMatches) {
      assert.ok(fs.existsSync(path.join(DIST, m[1].slice(1))), `Broken image ref ${m[1]} in ${rel}`);
    }

    // Verify footer does not display Sitemap or llms.txt links visibly and zero sensitive API strings appear in HTML
    assert.ok(!html.includes('href="/sitemap.xml"'), `Footer/HTML should not show sitemap.xml link in ${rel}`);
    assert.ok(!html.includes('href="/llms.txt"'), `Footer/HTML should not show llms.txt link in ${rel}`);
    assert.ok(!/web3forms|clientRelay|access_key|RESEND_API_KEY|cdb60e54/i.test(html), `Sensitive API string leaked in ${rel}`);
  }

  const clientJs = fs.readFileSync(path.join(DIST, 'js', 'main.js'), 'utf8');
  assert.ok(!/web3forms|clientRelay|access_key|RESEND_API_KEY|cdb60e54/i.test(clientJs), 'Sensitive API string leaked in frontend main.js');

  console.log(`Static SEO/GEO/Asset checks passed across all ${indexablePages.length} indexable pages.`);
}

async function runServerAndApiChecks() {
  const enquiryHandler = require('../api/enquiry.js');
  const MIME = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

  const server = http.createServer(async (req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    if (reqUrl === '/api/enquiry') return enquiryHandler(req, res);

    let file = reqUrl === '/' ? path.join(DIST, 'index.html') : path.join(DIST, reqUrl);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const htmlAlt = path.join(DIST, `${reqUrl}.html`);
      if (fs.existsSync(htmlAlt)) file = htmlAlt;
      else {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
    }
    res.statusCode = 200;
    if (file.endsWith('llms.txt') || file.endsWith('llms-full.txt')) {
      res.setHeader('X-Robots-Tag', 'all');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    } else {
      res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
    }
    fs.createReadStream(file).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const routes = [
      '/',
      '/services',
      '/services/web-software-development',
      '/services/creative-media',
      '/services/digital-marketing',
      '/services/business-support',
      '/services/data-research',
      '/industries',
      '/agency-partnerships',
      '/for-businesses',
      '/for-freelancers',
      '/about',
      '/contact',
      '/privacy',
      '/llms.txt',
      '/llms-full.txt',
      '/robots.txt',
      '/sitemap.xml'
    ];
    for (const r of routes) {
      const res = await fetch(`${base}${r}`);
      assert.equal(res.status, 200, `Expected 200 for ${r}, got ${res.status}`);
      if (r.startsWith('/llms')) {
        assert.equal(res.headers.get('x-robots-tag'), 'all', `Missing X-Robots-Tag on ${r}`);
      }
    }

    const r404 = await fetch(`${base}/this-route-does-not-exist`);
    assert.equal(r404.status, 404, 'Expected 404 for unknown route');

    // Invalid submission -> 422
    const badRes = await fetch(`${base}/api/enquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'business', startedAt: Date.now() - 5000, fullName: 'A' })
    });
    assert.equal(badRes.status, 422, 'Expected 422 on invalid business enquiry');
    const badJson = await badRes.json();
    assert.ok(badJson.fields && badJson.fields.email, 'Expected field-level validation errors');

    // Valid submissions across all 4 types -> 200
    const testDir = path.join(ROOT, 'data');
    const subFile = path.join(testDir, 'submissions.jsonl');
    const existedBefore = fs.existsSync(subFile);
    const beforeContent = existedBefore ? fs.readFileSync(subFile, 'utf8') : null;

    const payloads = [
      {
        type: 'business',
        startedAt: Date.now() - 5000,
        fullName: 'Test Founder',
        company: 'Acme Tech',
        email: 'founder@example.com',
        service: 'website-development',
        budget: '₹75,000 – ₹2,50,000 ($900 – $3,000)',
        timeline: 'Standard (2–4 weeks)',
        description: 'Building a fast B2B SaaS marketing website with integrated enquiry forms.'
      },
      {
        type: 'partnership',
        startedAt: Date.now() - 5000,
        company: 'Northstar Digital',
        agencyWebsite: 'https://northstardigital.example.com',
        fullName: 'Agency Director',
        email: 'partner@example.com',
        servicesNeeded: 'Web & Software Development, Digital Marketing Solutions',
        collaborationDetails: 'Looking for white-label web development and technical SEO capacity.'
      },
      {
        type: 'contact',
        startedAt: Date.now() - 5000,
        fullName: 'Ops Lead',
        email: 'ops@example.com',
        audience: 'Business outsourcing',
        message: 'Interested in discussing ongoing operational support.'
      },
      {
        type: 'freelancer',
        startedAt: Date.now() - 5000,
        fullName: 'Senior Engineer',
        email: 'dev@example.com',
        phone: '+91 9876543210',
        skill: 'Web application development',
        portfolioUrl: 'https://github.com/example',
        intro: 'Full-stack TypeScript and React engineer with 5 years of B2B SaaS delivery.'
      }
    ];

    for (const p of payloads) {
      const okRes = await fetch(`${base}/api/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p)
      });
      assert.equal(okRes.status, 200, `Expected 200 for ${p.type} enquiry`);
      const okJson = await okRes.json();
      assert.equal(okJson.ok, true, `Expected ok:true for ${p.type}`);
    }

    // Restore local data folder cleanliness
    if (beforeContent !== null) {
      fs.writeFileSync(subFile, beforeContent);
    } else if (fs.existsSync(subFile)) {
      fs.unlinkSync(subFile);
      if (fs.readdirSync(testDir).length === 0) fs.rmdirSync(testDir);
    }

    console.log('HTTP routing, GEO headers, and /api/enquiry validation checks passed.');
  } finally {
    server.close();
  }
}

runStaticChecks();
await runServerAndApiChecks();
