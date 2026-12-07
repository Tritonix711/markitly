'use strict';
/**
 * POST /api/enquiry
 * Handles Markitly enquiry forms:
 *   - business: Outsource project enquiry -> sales@markitly.co.in
 *   - partnership: Agency partnership enquiry -> sales@markitly.co.in
 *   - contact: General contact message -> sales@markitly.co.in
 *   - freelancer: Specialist network application -> career@markitly.co.in
 *
 * Delivery priority:
 *   1. Resend API (RESEND_API_KEY + MAIL_FROM) for dual-inbox routing.
 *   2. Web3Forms (WEB3FORMS_ACCESS_KEY) with clientRelay fallback on HTTP 403 WAF.
 *   3. Local dev storage in data/submissions.jsonl when offline or without keys.
 */
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SALES = 'sales@markitly.co.in';
const DEFAULT_CAREERS = 'career@markitly.co.in';

const SPECS = {
  business: {
    label: 'Outsource project enquiry',
    required: ['fullName', 'company', 'email', 'service', 'description', 'budget', 'timeline'],
    optional: ['phone', 'links', 'extra'],
    titles: {
      fullName: 'Full name',
      company: 'Company',
      email: 'Email',
      phone: 'Phone',
      service: 'Required service',
      description: 'Project description',
      budget: 'Estimated budget',
      timeline: 'Expected timeline',
      links: 'Reference links',
      extra: 'Additional requirements'
    }
  },
  partnership: {
    label: 'Agency partnership enquiry',
    required: ['fullName', 'company', 'agencyWebsite', 'email', 'servicesNeeded', 'collaborationDetails'],
    optional: ['phone', 'collaborationModel'],
    titles: {
      fullName: 'Contact name',
      company: 'Agency / Company',
      agencyWebsite: 'Agency website',
      email: 'Business email',
      phone: 'Phone',
      servicesNeeded: 'Required services',
      collaborationModel: 'Collaboration model',
      collaborationDetails: 'Partnership & collaboration requirements'
    }
  },
  freelancer: {
    label: 'Specialist network application',
    required: ['fullName', 'email', 'phone', 'skill', 'portfolioUrl', 'intro'],
    optional: ['otherSkills', 'experience', 'location', 'availability', 'rate', 'samples'],
    titles: {
      fullName: 'Full name',
      email: 'Email',
      phone: 'Phone',
      skill: 'Primary skill',
      portfolioUrl: 'Portfolio',
      intro: 'Introduction',
      otherSkills: 'Additional skills',
      experience: 'Experience',
      location: 'Location',
      availability: 'Availability',
      rate: 'Expected rate',
      samples: 'Work samples'
    }
  },
  contact: {
    label: 'Contact message',
    required: ['fullName', 'email', 'audience', 'message'],
    optional: ['phone'],
    titles: {
      fullName: 'Name',
      email: 'Email',
      phone: 'Phone',
      audience: 'Writing as',
      message: 'Message'
    }
  }
};

const MAX = {
  description: 4000,
  intro: 2000,
  message: 3000,
  collaborationDetails: 3000,
  extra: 2000,
  links: 500,
  samples: 500,
  portfolioUrl: 500,
  agencyWebsite: 500,
  otherSkills: 300,
  servicesNeeded: 500
};
const DEFAULT_MAX = 200;
const MIN = { description: 20, intro: 20, message: 10, collaborationDetails: 20 };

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
const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  if (typeof req.body === 'string') {
    raw = req.body;
  } else {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 64 * 1024) throw new Error('too-large');
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString('utf8') || '{}';
  }
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    const obj = {};
    for (const [k, v] of params.entries()) obj[k] = v;
    return obj;
  }
  return JSON.parse(raw);
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let host;
  try {
    host = new URL(origin).host;
  } catch (_) {
    return false;
  }
  const own = req.headers['x-forwarded-host'] || req.headers.host;
  if (host === own) return true;
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.some((o) => {
    try {
      return new URL(o).host === host;
    } catch (_) {
      return false;
    }
  });
}

function validate(kind, data) {
  const spec = SPECS[kind];
  const out = {};
  const errors = {};
  for (const key of [...spec.required, ...spec.optional]) {
    const rawVal = Array.isArray(data[key]) ? data[key].join(', ') : data[key];
    out[key] = clean(rawVal, MAX[key] || DEFAULT_MAX);
  }
  for (const key of spec.required) {
    if (!out[key]) errors[key] = 'This field is required.';
    else if (MIN[key] && out[key].length < MIN[key]) errors[key] = `Please enter at least ${MIN[key]} characters.`;
  }
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (out.phone) {
    const digits = out.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number (7–15 digits).';
  }
  if (out.portfolioUrl) {
    try {
      const u = new URL(out.portfolioUrl);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
    } catch (_) {
      errors.portfolioUrl = 'Enter a valid link starting with http:// or https://.';
    }
  }
  if (out.agencyWebsite) {
    try {
      const u = new URL(out.agencyWebsite);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
    } catch (_) {
      errors.agencyWebsite = 'Enter a valid website URL starting with http:// or https://.';
    }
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
  } catch (_) {
    return false;
  }
}

function compose(kind, values) {
  const spec = SPECS[kind];
  const rows = Object.keys(spec.titles).filter((k) => values[k]);
  const text = rows.map((k) => `${spec.titles[k]}: ${values[k]}`).join('\n\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0b1120;max-width:640px">
<h2 style="margin:0 0 16px">${esc(spec.label)}</h2>
${rows
  .map(
    (k) =>
      `<p style="margin:0 0 14px"><strong style="display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#475569">${esc(spec.titles[k])}</strong>${esc(values[k]).replace(/\n/g, '<br>')}</p>`
  )
  .join('\n')}
</div>`;
  const who = oneLine(values.company ? `${values.fullName}, ${values.company}` : values.fullName);
  const subjectDetail =
    kind === 'business'
      ? values.service
      : kind === 'partnership'
        ? values.servicesNeeded
        : kind === 'freelancer'
          ? values.skill
          : values.audience;
  return {
    subject: oneLine(`[Markitly] ${spec.label}: ${who}${subjectDetail ? ` (${subjectDetail})` : ''}`).slice(0, 180),
    text,
    html
  };
}

async function deliver(kind, values, mail) {
  const resendKey = process.env.RESEND_API_KEY;
  const web3FormsKey = process.env.WEB3FORMS_ACCESS_KEY || 'cdb60e54-5d13-499d-8f43-f03dd95c553d';
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');

  // 1. Primary (Recommended): Resend API with dual-inbox routing
  if (resendKey) {
    const to =
      kind === 'freelancer'
        ? process.env.MAIL_TO_FREELANCER || DEFAULT_CAREERS
        : process.env.MAIL_TO_BUSINESS || DEFAULT_SALES;
    const from = process.env.MAIL_FROM;
    if (!from) {
      const e = new Error('mail-from-missing');
      e.code = 'NOT_CONFIGURED';
      throw e;
    }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: values.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html
      })
    });
    if (!r.ok) {
      const e = new Error(`mail-provider-${r.status}`);
      e.code = 'PROVIDER';
      throw e;
    }
    return {};
  }

  // 2. Secondary Fallback: Web3Forms (attempt server-side; return clientRelay on 403 WAF in prod)
  if (web3FormsKey) {
    const payload = {
      access_key: web3FormsKey,
      subject: mail.subject,
      from_name: 'Markitly Website',
      name: values.fullName,
      email: values.email,
      replyto: values.email,
      message: mail.text,
      ...values
    };
    delete payload.website;
    delete payload.startedAt;
    delete payload.turnstileToken;

    if (isProd) {
      try {
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await r.json().catch(() => ({}));
        if (r.ok && data.success !== false) return {};
        if (r.status === 403) return { clientRelay: 'web3forms', web3Payload: payload };
        const e = new Error(`web3forms-${data.message || r.status}`);
        e.code = 'PROVIDER';
        throw e;
      } catch (err) {
        if (err.code === 'PROVIDER') throw err;
        return { clientRelay: 'web3forms', web3Payload: payload };
      }
    }
  }

  // 3. Local Development Fallback
  const dir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(
    path.join(dir, 'submissions.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), kind, values }) + '\n'
  );
  return { localSaved: true };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed.' });
  }
  if (!originAllowed(req)) {
    return send(res, 403, { ok: false, error: 'Request origin not allowed.' });
  }

  let data;
  try {
    data = await readBody(req);
  } catch (_) {
    return send(res, 400, { ok: false, error: 'We could not read your submission. Please try again.' });
  }
  if (!data || typeof data !== 'object') {
    return send(res, 400, { ok: false, error: 'Invalid submission payload.' });
  }

  const kind = String(data.type || '');
  if (!SPECS[kind]) {
    return send(res, 400, { ok: false, error: 'Unknown form type.' });
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
    .split(',')[0]
    .trim();

  // Spam traps: honeypot + minimum elapsed fill time (>= 3000ms)
  if (data.website) return send(res, 200, { ok: true });
  const started = Number(data.startedAt);
  if (!started) {
    return send(res, 400, { ok: false, error: 'Please reload the page and try again.' });
  }
  if (Date.now() - started < 3000) {
    return send(res, 200, { ok: true });
  }
  if (rateLimited(ip)) {
    return send(res, 429, { ok: false, error: 'Too many submissions. Please wait a few minutes and try again.' });
  }

  const { out, errors } = validate(kind, data);
  if (Object.keys(errors).length) {
    return send(res, 422, { ok: false, error: 'Please correct the highlighted fields.', fields: errors });
  }

  if (!(await verifyTurnstile(data.turnstileToken, ip))) {
    return send(res, 400, { ok: false, error: 'Spam verification failed. Please try again.' });
  }

  try {
    const delivery = (await deliver(kind, out, compose(kind, out))) || {};
    return send(res, 200, { ok: true, ...delivery });
  } catch (err) {
    console.error('Enquiry delivery failed:', err.code || err.message);
    const fallback = kind === 'freelancer' ? process.env.MAIL_TO_FREELANCER || DEFAULT_CAREERS : process.env.MAIL_TO_BUSINESS || DEFAULT_SALES;
    return send(res, 503, {
      ok: false,
      error: `We could not send your details right now. Please try again shortly or email ${fallback}.`
    });
  }
};
