'use strict';
/**
 * POST /api/enquiry
 * Handles the three Markitly forms (business project request, freelancer application, contact).
 *
 * Delivery: email to the Markitly team through the Resend API.
 * Required environment variables in production (set in Vercel project settings):
 *   RESEND_API_KEY          API key from https://resend.com
 *   MAIL_FROM               Verified sender, e.g. "Markitly Website <website@markitly.co.in>"
 * Optional:
 *   MAIL_TO_BUSINESS        Default: Sales@markitly.co.in (also receives contact-form messages)
 *   MAIL_TO_FREELANCER      Default: Career@markitly.co.in
 *   TURNSTILE_SECRET_KEY    Enables Cloudflare Turnstile verification (pair with turnstileSiteKey in site.config.json)
 *   ALLOWED_ORIGINS         Comma separated extra origins allowed to post (preview deployments etc.)
 *
 * Local development without RESEND_API_KEY stores submissions in data/submissions.jsonl.
 */
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SALES = 'Sales@markitly.co.in';
const DEFAULT_CAREERS = 'Career@markitly.co.in';

const SPECS = {
  business: {
    label: 'Project request',
    required: ['fullName', 'company', 'email', 'phone', 'service', 'description', 'timeline'],
    optional: ['budget', 'links', 'extra'],
    titles: { fullName: 'Full name', company: 'Company', email: 'Email', phone: 'Phone', service: 'Service', description: 'Project description', timeline: 'Timeline', budget: 'Budget', links: 'Reference links', extra: 'Additional requirements' }
  },
  freelancer: {
    label: 'Freelancer application',
    required: ['fullName', 'email', 'phone', 'skill', 'portfolioUrl', 'intro'],
    optional: ['otherSkills', 'experience', 'location', 'availability', 'rate', 'samples'],
    titles: { fullName: 'Full name', email: 'Email', phone: 'Phone', skill: 'Primary skill', portfolioUrl: 'Portfolio', intro: 'Introduction', otherSkills: 'Additional skills', experience: 'Experience', location: 'Location', availability: 'Availability', rate: 'Expected rate', samples: 'Work samples' }
  },
  contact: {
    label: 'Contact message',
    required: ['fullName', 'email', 'audience', 'message'],
    optional: ['phone'],
    titles: { fullName: 'Name', email: 'Email', phone: 'Phone', audience: 'Writing as', message: 'Message' }
  }
};

const MAX = { description: 4000, intro: 2000, message: 3000, extra: 2000, links: 500, samples: 500, portfolioUrl: 500, otherSkills: 300 };
const DEFAULT_MAX = 200;
const MIN = { description: 20, intro: 20, message: 10 };

// Best-effort limiter. Serverless instances do not share memory, so this only slows simple floods.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 6;
}

const clean = (v, max) =>
  String(v == null ? '' : v)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max);

const oneLine = (v) => String(v).replace(/[\r\n]+/g, ' ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 64 * 1024) throw new Error('too-large');
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin form posts from some browsers omit it
  let host;
  try { host = new URL(origin).host; } catch (_) { return false; }
  const own = req.headers['x-forwarded-host'] || req.headers.host;
  if (host === own) return true;
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return extra.some((o) => { try { return new URL(o).host === host; } catch (_) { return false; } });
}

function validate(kind, data) {
  const spec = SPECS[kind];
  const out = {};
  const errors = {};
  for (const key of [...spec.required, ...spec.optional]) {
    out[key] = clean(data[key], MAX[key] || DEFAULT_MAX);
  }
  for (const key of spec.required) {
    if (!out[key]) errors[key] = 'This field is required.';
    else if (MIN[key] && out[key].length < MIN[key]) errors[key] = `Please write at least ${MIN[key]} characters.`;
  }
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email)) errors.email = 'Enter a valid email address.';
  if (out.phone) {
    const digits = out.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number.';
  }
  if (out.portfolioUrl) {
    try {
      const u = new URL(out.portfolioUrl);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
    } catch (_) { errors.portfolioUrl = 'Enter a valid link starting with http or https.'; }
  }
  return { out, errors };
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const j = await r.json();
    return Boolean(j.success);
  } catch (_) { return false; }
}

function compose(kind, values) {
  const spec = SPECS[kind];
  const rows = Object.keys(spec.titles).filter((k) => values[k]);
  const text = rows.map((k) => `${spec.titles[k]}: ${values[k]}`).join('\n\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#14183f;max-width:640px">
<h2 style="margin:0 0 16px">${esc(spec.label)}</h2>
${rows.map((k) => `<p style="margin:0 0 14px"><strong style="display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#5d6178">${esc(spec.titles[k])}</strong>${esc(values[k]).replace(/\n/g, '<br>')}</p>`).join('\n')}
</div>`;
  const who = oneLine(values.company ? `${values.fullName}, ${values.company}` : values.fullName);
  const subjectDetail = kind === 'business' ? values.service : kind === 'freelancer' ? values.skill : values.audience;
  return { subject: oneLine(`[Markitly] ${spec.label}: ${who}${subjectDetail ? ` (${subjectDetail})` : ''}`).slice(0, 180), text, html };
}

async function deliver(kind, values, mail) {
  const key = process.env.RESEND_API_KEY;
  const to = kind === 'freelancer' ? (process.env.MAIL_TO_FREELANCER || DEFAULT_CAREERS) : (process.env.MAIL_TO_BUSINESS || DEFAULT_SALES);

  if (!key) {
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      const e = new Error('mail-not-configured');
      e.code = 'NOT_CONFIGURED';
      throw e;
    }
    // Local development only
    const dir = path.join(process.cwd(), 'data');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'submissions.jsonl'), JSON.stringify({ at: new Date().toISOString(), kind, to, values }) + '\n');
    return;
  }

  const from = process.env.MAIL_FROM;
  if (!from) {
    const e = new Error('mail-from-missing');
    e.code = 'NOT_CONFIGURED';
    throw e;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: values.email, subject: mail.subject, text: mail.text, html: mail.html })
  });
  if (!r.ok) {
    const e = new Error(`mail-provider-${r.status}`);
    e.code = 'PROVIDER';
    throw e;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed.' });
  }
  if (!originAllowed(req)) return send(res, 403, { ok: false, error: 'Request not allowed.' });

  let data;
  try { data = await readBody(req); } catch (_) { return send(res, 400, { ok: false, error: 'We could not read your submission. Please try again.' }); }
  if (!data || typeof data !== 'object') return send(res, 400, { ok: false, error: 'Invalid submission.' });

  const kind = String(data.type || '');
  if (!SPECS[kind]) return send(res, 400, { ok: false, error: 'Unknown form.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

  // Spam traps: pretend success so bots do not learn what failed.
  if (data.website) return send(res, 200, { ok: true });
  const started = Number(data.startedAt);
  if (!started || Date.now() - started < 3000) {
    if (!started) return send(res, 400, { ok: false, error: 'Please reload the page and try again.' });
    return send(res, 200, { ok: true });
  }
  if (rateLimited(ip)) return send(res, 429, { ok: false, error: 'Too many submissions. Please wait a few minutes and try again.' });

  const { out, errors } = validate(kind, data);
  if (Object.keys(errors).length) return send(res, 422, { ok: false, error: 'Please correct the highlighted fields.', fields: errors });

  if (!(await verifyTurnstile(data.turnstileToken, ip))) {
    return send(res, 400, { ok: false, error: 'The spam check failed. Please try again.' });
  }

  try {
    await deliver(kind, out, compose(kind, out));
  } catch (err) {
    console.error('Enquiry delivery failed:', err.code || err.message); // no personal data in logs
    const fallback = process.env.MAIL_TO_BUSINESS || DEFAULT_SALES;
    return send(res, 503, { ok: false, error: `We could not send your details right now. Please try again shortly or email ${fallback}.` });
  }
  return send(res, 200, { ok: true });
};
