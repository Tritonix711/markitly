'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ENQUIRY_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal in Progress',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost'
];

const DEFAULT_RETENTION_DAYS = 365;

function getRetentionDays() {
  const n = Number(process.env.ENQUIRY_RETENTION_DAYS || DEFAULT_RETENTION_DAYS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_RETENTION_DAYS;
}

function getDataDir() {
  if (process.env.MARKITLY_DATA_DIR) return path.resolve(process.env.MARKITLY_DATA_DIR);
  if (process.env.VERCEL) return '/tmp/markitly-data';
  return path.join(process.cwd(), 'data');
}

function hasSupabase() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function supabaseHeaders(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

function supabaseUrl(rel) {
  return `${process.env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/${rel}`;
}

function generateEnquiryId() {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MRK-${stamp}-${rand}`;
}

function hashSubmission(kind, email, bodyText) {
  const norm = `${kind}|${String(email || '').trim().toLowerCase()}|${String(bodyText || '').trim().replace(/\s+/g, ' ').toLowerCase()}`;
  return crypto.createHash('sha256').update(norm).digest('hex');
}

/* ---------- File-Backed Store Helpers ---------- */
function readLocalAll() {
  const dir = getDataDir();
  const file = path.join(dir, 'enquiries.json');
  if (!fs.existsSync(file)) return [];
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeLocalAll(records) {
  const dir = getDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'enquiries.json');
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(records, null, 2));
  fs.renameSync(tmp, file);
}

function pruneLocalExpired(records) {
  const cutoff = Date.now() - getRetentionDays() * 24 * 60 * 60 * 1000;
  const kept = [];
  let changed = false;
  for (const rec of records) {
    const ts = Date.parse(rec.createdAt || '');
    if (Number.isFinite(ts) && ts < cutoff) {
      changed = true;
      if (rec.briefRelPath) {
        const bp = path.join(getDataDir(), rec.briefRelPath);
        if (fs.existsSync(bp)) {
          try { fs.unlinkSync(bp); } catch (_) {}
        }
      }
      continue;
    }
    kept.push(rec);
  }
  if (changed) writeLocalAll(kept);
  return kept;
}

/* ---------- Public API ---------- */
async function findRecentDuplicate(dedupeHash, windowMs = 10 * 60 * 1000) {
  const sinceIso = new Date(Date.now() - windowMs).toISOString();
  if (hasSupabase()) {
    const q = `enquiries?select=enquiry_id,created_at&dedupe_hash=eq.${encodeURIComponent(dedupeHash)}&created_at=gte.${encodeURIComponent(sinceIso)}&order=created_at.desc&limit=1`;
    const r = await fetch(supabaseUrl(q), { headers: supabaseHeaders() });
    if (r.ok) {
      const rows = await r.json().catch(() => []);
      if (rows.length) return { enquiryId: rows[0].enquiry_id, createdAt: rows[0].created_at };
    }
    return null;
  }

  const all = pruneLocalExpired(readLocalAll());
  const cutoff = Date.now() - windowMs;
  const found = all.find((r) => r.dedupeHash === dedupeHash && Date.parse(r.createdAt || '') >= cutoff);
  return found ? { enquiryId: found.enquiryId, createdAt: found.createdAt } : null;
}

async function saveEnquiry(record, briefInfo = null) {
  const nowIso = new Date().toISOString();
  const fullRecord = {
    enquiryId: record.enquiryId,
    createdAt: nowIso,
    updatedAt: nowIso,
    type: record.type,
    status: 'New',
    assignedTo: '',
    followUpDate: '',
    internalNotes: '',
    dedupeHash: record.dedupeHash || '',
    values: record.values || {},
    briefMeta: briefInfo ? { name: briefInfo.name, mimeType: briefInfo.mimeType, size: briefInfo.size } : null,
    briefRelPath: null
  };

  if (hasSupabase()) {
    const v = fullRecord.values;
    const row = {
      enquiry_id: fullRecord.enquiryId,
      created_at: fullRecord.createdAt,
      updated_at: fullRecord.updatedAt,
      type: fullRecord.type,
      status: fullRecord.status,
      assigned_to: '',
      follow_up_date: '',
      internal_notes: '',
      dedupe_hash: fullRecord.dedupeHash,
      full_name: v.fullName || '',
      company: v.company || '',
      email: v.email || '',
      phone: v.phone || '',
      industry: v.industry || '',
      service: v.researchService || v.service || v.servicesNeeded || v.skill || v.audience || '',
      geo_segment: v.geoSegment || '',
      payload: v,
      brief_name: briefInfo ? briefInfo.name : null,
      brief_mime: briefInfo ? briefInfo.mimeType : null,
      brief_size: briefInfo ? briefInfo.size : null,
      brief_base64: briefInfo ? briefInfo.buffer.toString('base64') : null
    };
    const r = await fetch(supabaseUrl('enquiries'), {
      method: 'POST',
      headers: supabaseHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify(row)
    });
    if (!r.ok) {
      const msg = await r.text().catch(() => '');
      throw new Error(`supabase-insert-${r.status}:${msg}`);
    }
    return fullRecord;
  }

  const dir = getDataDir();
  if (briefInfo && briefInfo.buffer) {
    const briefsDir = path.join(dir, 'briefs');
    fs.mkdirSync(briefsDir, { recursive: true });
    const fname = `${fullRecord.enquiryId}_${briefInfo.name}`;
    fs.writeFileSync(path.join(briefsDir, fname), briefInfo.buffer);
    fullRecord.briefRelPath = path.join('briefs', fname);
  }

  const all = pruneLocalExpired(readLocalAll());
  all.unshift(fullRecord);
  writeLocalAll(all);
  return fullRecord;
}

function normalizeRowFromSupabase(row) {
  return {
    enquiryId: row.enquiry_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    type: row.type,
    status: row.status || 'New',
    assignedTo: row.assigned_to || '',
    followUpDate: row.follow_up_date || '',
    internalNotes: row.internal_notes || '',
    values: row.payload || {},
    briefMeta: row.brief_name ? { name: row.brief_name, mimeType: row.brief_mime, size: row.brief_size } : null
  };
}

function matchesFilters(item, filters) {
  const v = item.values || {};
  if (filters.type && item.type !== filters.type) return false;
  if (filters.status && item.status !== filters.status) return false;
  if (filters.industry && (v.industry || '') !== filters.industry) return false;
  if (filters.geoSegment && (v.geoSegment || '') !== filters.geoSegment) return false;
  if (filters.service) {
    const svc = v.researchService || v.service || v.servicesNeeded || v.skill || '';
    if (!svc.toLowerCase().includes(filters.service.toLowerCase())) return false;
  }
  if (filters.q) {
    const q = filters.q.toLowerCase();
    const hay = [
      item.enquiryId,
      v.fullName,
      v.company,
      v.email,
      v.industry,
      v.researchService,
      v.service,
      v.geoSegment,
      v.cityDistrict,
      v.state,
      v.productCategory,
      v.description
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

async function listEnquiries(filters = {}) {
  if (hasSupabase()) {
    const cols = 'enquiry_id,created_at,updated_at,type,status,assigned_to,follow_up_date,internal_notes,payload,brief_name,brief_mime,brief_size';
    const q = `enquiries?select=${cols}&order=created_at.desc&limit=500`;
    const r = await fetch(supabaseUrl(q), { headers: supabaseHeaders() });
    if (!r.ok) throw new Error(`supabase-select-${r.status}`);
    const rows = await r.json();
    return rows.map(normalizeRowFromSupabase).filter((item) => matchesFilters(item, filters));
  }

  const all = pruneLocalExpired(readLocalAll());
  return all
    .map((item) => {
      const { briefRelPath, dedupeHash, ...publicSafe } = item;
      return publicSafe;
    })
    .filter((item) => matchesFilters(item, filters));
}

async function getEnquiryBrief(enquiryId) {
  if (!/^MRK-\d{8}-[A-F0-9]{6}$/.test(String(enquiryId || ''))) return null;
  if (hasSupabase()) {
    const q = `enquiries?select=brief_name,brief_mime,brief_base64&enquiry_id=eq.${encodeURIComponent(enquiryId)}&limit=1`;
    const r = await fetch(supabaseUrl(q), { headers: supabaseHeaders() });
    if (!r.ok) return null;
    const rows = await r.json().catch(() => []);
    if (!rows.length || !rows[0].brief_base64) return null;
    return {
      name: rows[0].brief_name || 'research-brief',
      mimeType: rows[0].brief_mime || 'application/octet-stream',
      buffer: Buffer.from(rows[0].brief_base64, 'base64')
    };
  }

  const all = readLocalAll();
  const found = all.find((r) => r.enquiryId === enquiryId);
  if (!found || !found.briefRelPath || !found.briefMeta) return null;
  const fullPath = path.join(getDataDir(), found.briefRelPath);
  if (!fs.existsSync(fullPath)) return null;
  return {
    name: found.briefMeta.name,
    mimeType: found.briefMeta.mimeType || 'application/octet-stream',
    buffer: fs.readFileSync(fullPath)
  };
}

async function updateEnquiry(enquiryId, patch) {
  const cleanPatch = { updatedAt: new Date().toISOString() };
  if (patch.status !== undefined) {
    if (!ENQUIRY_STATUSES.includes(patch.status)) {
      const err = new Error('Invalid status value.');
      err.status = 422;
      throw err;
    }
    cleanPatch.status = patch.status;
  }
  if (patch.assignedTo !== undefined) {
    cleanPatch.assignedTo = String(patch.assignedTo || '').trim().slice(0, 120);
  }
  if (patch.followUpDate !== undefined) {
    cleanPatch.followUpDate = String(patch.followUpDate || '').trim().slice(0, 40);
  }
  if (patch.internalNotes !== undefined) {
    cleanPatch.internalNotes = String(patch.internalNotes || '').trim().slice(0, 4000);
  }

  if (hasSupabase()) {
    const dbPatch = { updated_at: cleanPatch.updatedAt };
    if (cleanPatch.status !== undefined) dbPatch.status = cleanPatch.status;
    if (cleanPatch.assignedTo !== undefined) dbPatch.assigned_to = cleanPatch.assignedTo;
    if (cleanPatch.followUpDate !== undefined) dbPatch.follow_up_date = cleanPatch.followUpDate;
    if (cleanPatch.internalNotes !== undefined) dbPatch.internal_notes = cleanPatch.internalNotes;

    const r = await fetch(supabaseUrl(`enquiries?enquiry_id=eq.${encodeURIComponent(enquiryId)}`), {
      method: 'PATCH',
      headers: supabaseHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify(dbPatch)
    });
    if (!r.ok) throw new Error(`supabase-patch-${r.status}`);
    const rows = await r.json();
    return rows.length ? normalizeRowFromSupabase(rows[0]) : null;
  }

  const all = readLocalAll();
  const idx = all.findIndex((r) => r.enquiryId === enquiryId);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...cleanPatch };
  writeLocalAll(all);
  const { briefRelPath, dedupeHash, ...safe } = all[idx];
  return safe;
}

async function deleteEnquiry(enquiryId) {
  if (hasSupabase()) {
    const r = await fetch(supabaseUrl(`enquiries?enquiry_id=eq.${encodeURIComponent(enquiryId)}`), {
      method: 'DELETE',
      headers: supabaseHeaders({ Prefer: 'return=representation' })
    });
    if (!r.ok) throw new Error(`supabase-delete-${r.status}`);
    const rows = await r.json().catch(() => []);
    return rows.length > 0;
  }

  const all = readLocalAll();
  const target = all.find((r) => r.enquiryId === enquiryId);
  if (!target) return false;
  if (target.briefRelPath) {
    const bp = path.join(getDataDir(), target.briefRelPath);
    if (fs.existsSync(bp)) {
      try { fs.unlinkSync(bp); } catch (_) {}
    }
  }
  writeLocalAll(all.filter((r) => r.enquiryId !== enquiryId));
  return true;
}

function verifyAdminToken(req) {
  const configured = String(process.env.ADMIN_DASHBOARD_TOKEN || '').trim();
  if (!configured) {
    return { ok: false, status: 503, error: 'ADMIN_DASHBOARD_TOKEN is not configured on the server.' };
  }
  const auth = String(req.headers.authorization || '');
  const m = auth.match(/^Bearer\s+(.+)$/i);
  const supplied = m ? m[1].trim() : '';
  if (!supplied) return { ok: false, status: 401, error: 'Authentication required.' };
  const a = Buffer.from(supplied, 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Invalid admin access token.' };
  }
  return { ok: true };
}

module.exports = {
  ENQUIRY_STATUSES,
  generateEnquiryId,
  hashSubmission,
  findRecentDuplicate,
  saveEnquiry,
  listEnquiries,
  getEnquiryBrief,
  updateEnquiry,
  deleteEnquiry,
  verifyAdminToken,
  hasSupabase
};
