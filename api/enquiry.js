'use strict';
/**
 * POST /api/enquiry
 * Handles Markitly enquiry forms:
 *   - business: Outsource project enquiry -> sales@markitly.co.in
 *   - partnership: Agency partnership enquiry -> sales@markitly.co.in
 *   - research: Consumer research & product testing enquiry -> sales@markitly.co.in
 *   - contact: General contact message -> sales@markitly.co.in
 *   - freelancer: Specialist network application -> career@markitly.co.in
 *
 * Security & persistence (strictly server-side):
 *   - Validates, sanitises and deduplicates submissions; enforces <= 2 MB safe brief uploads.
 *   - Stores leads in Supabase Postgres (when configured) or local private storage outside dist/.
 *   - Sends internal team alert + prospect acknowledgement via Resend (or Web3Forms fallback).
 */
const path = require('node:path');
const store = require('./store');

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
  research: {
    label: 'Consumer research & product testing enquiry',
    required: ['fullName', 'company', 'email', 'phone', 'industry', 'researchService', 'geoSegment', 'description', 'consent'],
    optional: [
      'designation',
      'country',
      'state',
      'cityDistrict',
      'additionalLocations',
      'targetAgeRange',
      'targetDemographics',
      'userType',
      'otherProfileRequirements',
      'participantCount',
      'productCategory',
      'researchMethod',
      'timeline'
    ],
    titles: {
      fullName: 'Full name',
      company: 'Company / Organisation',
      designation: 'Designation',
      email: 'Work email',
      phone: 'Phone number',
      industry: 'Industry',
      researchService: 'Research service required',
      geoSegment: 'Target geographical segment',
      country: 'Country',
      state: 'State',
      cityDistrict: 'City / District',
      additionalLocations: 'Additional locations',
      targetAgeRange: 'Target age range',
      targetDemographics: 'Demographic characteristics',
      userType: 'Product usage profile',
      otherProfileRequirements: 'Other consumer requirements',
      participantCount: 'Estimated participant count',
      productCategory: 'Product category',
      researchMethod: 'Preferred research method',
      timeline: 'Expected project timeline',
      description: 'Project description / Research objective',
      consent: 'Privacy consent confirmed'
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
  servicesNeeded: 500,
  otherProfileRequirements: 600,
  additionalLocations: 400,
  targetDemographics: 400
};
const DEFAULT_MAX = 200;
const MIN = { description: 20, intro: 20, message: 10, collaborationDetails: 20 };

const ALLOWED_BRIEF_EXT = new Set(['.pdf', '.doc', '.docx', '.txt', '.csv', '.xlsx']);
const MAX_BRIEF_BYTES = 2 * 1024 * 1024;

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
      if (size > 4 * 1024 * 1024) throw new Error('too-large');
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

function parseBriefFile(rawFile) {
  if (!rawFile || typeof rawFile !== 'object') return { brief: null, error: null };
  const rawName = path.basename(String(rawFile.name || '').trim());
  if (!rawName) return { brief: null, error: null };
  const ext = path.extname(rawName).toLowerCase();
  if (!ALLOWED_BRIEF_EXT.has(ext)) {
    return { brief: null, error: 'Unsupported file type. Upload PDF, DOC, DOCX, TXT, CSV, or XLSX only.' };
  }
  const b64 = String(rawFile.contentBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!b64) return { brief: null, error: 'Uploaded file appears empty.' };
  const buffer = Buffer.from(b64, 'base64');
  if (!buffer.length) return { brief: null, error: 'Could not read uploaded file.' };
  if (buffer.length > MAX_BRIEF_BYTES) {
    return { brief: null, error: 'Research brief file must be 2 MB or smaller.' };
  }

  if (ext === '.pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return { brief: null, error: 'Invalid PDF file signature.' };
  }
  if ((ext === '.docx' || ext === '.xlsx') && (buffer[0] !== 0x50 || buffer[1] !== 0x4b)) {
    return { brief: null, error: 'Invalid Office document signature.' };
  }
  if (ext === '.doc' && (buffer[0] !== 0xd0 || buffer[1] !== 0xcf || buffer[2] !== 0x11 || buffer[3] !== 0xe0)) {
    return { brief: null, error: 'Invalid DOC document signature.' };
  }
  if ((ext === '.txt' || ext === '.csv') && buffer.includes(0x00)) {
    return { brief: null, error: 'Invalid text file encoding.' };
  }

  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const mimeType = clean(rawFile.type || 'application/octet-stream', 100);
  return { brief: { name: safeName, mimeType, size: buffer.length, buffer }, error: null };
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
    if (key === 'consent') {
      const ok = ['true', 'yes', 'on', '1'].includes(String(out[key]).toLowerCase());
      if (!ok) errors.consent = 'Please confirm Privacy Policy acknowledgement before submitting.';
      else out.consent = 'Confirmed';
      continue;
    }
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

  let brief = null;
  if (kind === 'research' && data.briefFile) {
    const parsed = parseBriefFile(data.briefFile);
    if (parsed.error) errors.briefFile = parsed.error;
    else brief = parsed.brief;
  }

  return { out, brief, errors };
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

function compose(kind, enquiryId, values, briefMeta) {
  const spec = SPECS[kind];
  const rows = Object.keys(spec.titles).filter((k) => values[k]);
  const textParts = [`Reference ID: ${enquiryId}`, ...rows.map((k) => `${spec.titles[k]}: ${values[k]}`)];
  if (briefMeta) textParts.push(`Uploaded Research Brief: ${briefMeta.name} (${briefMeta.size} bytes)`);
  const text = textParts.join('\n\n');

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#11120F;max-width:640px">
<p style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#62645D;margin:0 0 6px">Reference ID: ${esc(enquiryId)}</p>
<h2 style="margin:0 0 16px">${esc(spec.label)}</h2>
${rows
  .map(
    (k) =>
      `<p style="margin:0 0 14px"><strong style="display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#62645D">${esc(spec.titles[k])}</strong>${esc(values[k]).replace(/\n/g, '<br>')}</p>`
  )
  .join('\n')}
${briefMeta ? `<p style="margin:14px 0 0"><strong>Attached Research Brief:</strong> ${esc(briefMeta.name)}</p>` : ''}
</div>`;

  const who = oneLine(values.company ? `${values.fullName}, ${values.company}` : values.fullName);
  const subjectDetail =
    kind === 'business'
      ? values.service
      : kind === 'partnership'
        ? values.servicesNeeded
        : kind === 'research'
          ? values.researchService
          : kind === 'freelancer'
            ? values.skill
            : values.audience;

  return {
    subject: oneLine(`[Markitly ${enquiryId}] ${spec.label}: ${who}${subjectDetail ? ` (${subjectDetail})` : ''}`).slice(0, 180),
    text,
    html
  };
}

async function sendProspectAcknowledgement(resendKey, from, kind, enquiryId, values) {
  const ackSubject = `We received your Markitly enquiry (${enquiryId})`;
  const introLine =
    kind === 'research'
      ? 'Thank you for sharing your consumer research enquiry with Markitly. Our research team has received your requirements and will contact you to discuss methodology, location feasibility and next steps.'
      : kind === 'freelancer'
        ? 'Thank you for applying to join Markitly\'s curated specialist network. Our talent coordination desk will review your portfolio and respond if there is a fit.'
        : 'Thank you for reaching out to Markitly. Our scoping team has received your enquiry and will respond shortly with next steps.';

  const ackText = `Hello ${values.fullName},\n\n${introLine}\n\nReference ID: ${enquiryId}\n\nNote: For access or deletion requests regarding this enquiry, reply to ${DEFAULT_SALES}.\n\nMarkitly\nhttps://markitly.co.in`;
  const ackHtml = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#11120F;max-width:600px;line-height:1.6">
<p>Hello ${esc(values.fullName)},</p>
<p>${esc(introLine)}</p>
<p style="padding:12px 14px;background:#FAFAF7;border:1px solid #D7D0C2;border-radius:4px"><strong>Reference ID:</strong> ${esc(enquiryId)}</p>
<p style="font-size:13px;color:#62645D">Markitly · https://markitly.co.in · To update or request deletion of your enquiry, write to ${esc(DEFAULT_SALES)}.</p>
</div>`;

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [values.email],
      subject: ackSubject,
      text: ackText,
      html: ackHtml
    })
  }).catch(() => {});
}

async function deliver(kind, enquiryId, dedupeHash, values, brief, mail) {
  const resendKey = process.env.RESEND_API_KEY;
  const web3FormsKey = process.env.WEB3FORMS_ACCESS_KEY;
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');

  await store.saveEnquiry({ enquiryId, type: kind, dedupeHash, values }, brief);

  // 1. Primary (Recommended): Resend API with dual-inbox routing + client acknowledgement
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
    const payload = {
      from,
      to: [to],
      reply_to: values.email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html
    };
    if (brief) {
      payload.attachments = [{ filename: brief.name, content: brief.buffer.toString('base64') }];
    }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      const e = new Error(`mail-provider-${r.status}`);
      e.code = 'PROVIDER';
      throw e;
    }
    await sendProspectAcknowledgement(resendKey, from, kind, enquiryId, values);
    return { emailSent: true };
  }

  // 2. Secondary Fallback: Web3Forms (strictly server-side, never relayed to client)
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

    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'Markitly-Backend/2.0'
      },
      body: JSON.stringify(payload)
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data.success !== false) return { emailSent: true };
    if (isProd && !store.hasSupabase()) {
      const e = new Error(`web3forms-${data.message || r.status}`);
      e.code = 'PROVIDER';
      throw e;
    }
  }

  // 3. Stored in database or local development fallback
  if (!isProd || store.hasSupabase()) {
    return { localSaved: !store.hasSupabase(), dbSaved: store.hasSupabase() };
  }

  const e = new Error('mail-provider-not-configured');
  e.code = 'NOT_CONFIGURED';
  throw e;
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
  } catch (err) {
    const msg = err.message === 'too-large'
      ? 'Submission exceeds the 2 MB attachment limit.'
      : 'We could not read your submission. Please try again.';
    return send(res, err.message === 'too-large' ? 413 : 400, { ok: false, error: msg });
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

  const { out, brief, errors } = validate(kind, data);
  if (Object.keys(errors).length) {
    return send(res, 422, { ok: false, error: 'Please correct the highlighted fields.', fields: errors });
  }

  if (!(await verifyTurnstile(data.turnstileToken, ip))) {
    return send(res, 400, { ok: false, error: 'Spam verification failed. Please try again.' });
  }

  const dedupeSource = out.description || out.message || out.collaborationDetails || out.intro || '';
  const dedupeHash = store.hashSubmission(kind, out.email, dedupeSource);
  const existing = await store.findRecentDuplicate(dedupeHash).catch(() => null);
  if (existing) {
    return send(res, 200, { ok: true, deduplicated: true, enquiryId: existing.enquiryId });
  }

  const enquiryId = store.generateEnquiryId();
  try {
    const briefMeta = brief ? { name: brief.name, mimeType: brief.mimeType, size: brief.size } : null;
    const delivery = (await deliver(kind, enquiryId, dedupeHash, out, brief, compose(kind, enquiryId, out, briefMeta))) || {};
    return send(res, 200, { ok: true, enquiryId, ...delivery });
  } catch (err) {
    console.error('Enquiry delivery failed:', err.code || err.message);
    const fallback = kind === 'freelancer' ? process.env.MAIL_TO_FREELANCER || DEFAULT_CAREERS : process.env.MAIL_TO_BUSINESS || DEFAULT_SALES;
    return send(res, 503, {
      ok: false,
      error: `We could not send your details right now. Please try again shortly or email ${fallback}.`
    });
  }
};
