'use strict';
/**
 * Protected Internal Lead Management API (/api/admin/enquiries)
 * Supports GET (list/filter, CSV export, private brief download), PATCH (status/assignee/notes), DELETE (privacy removal).
 */
const store = require('../store');

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(payload));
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
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return extra.some((o) => {
    try {
      return new URL(o).host === host;
    } catch (_) {
      return false;
    }
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  if (typeof req.body === 'string') {
    raw = req.body;
  } else {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 128 * 1024) throw new Error('too-large');
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString('utf8') || '{}';
  }
  return JSON.parse(raw);
}

function csvSafeCell(value) {
  let str = String(value == null ? '' : value).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

function buildCsv(items) {
  const headers = [
    'Enquiry ID',
    'Created At',
    'Type',
    'Status',
    'Full Name',
    'Company',
    'Designation',
    'Email',
    'Phone',
    'Industry',
    'Service',
    'Target Geo Segment',
    'Preferred Locations',
    'Participant Count',
    'Method',
    'Timeline',
    'Assigned To',
    'Follow-up Date',
    'Has Brief'
  ];
  const rows = items.map((item) => {
    const v = item.values || {};
    const locs = [v.cityDistrict, v.state, v.country, v.additionalLocations].filter(Boolean).join(', ');
    const svc = v.researchService || v.service || v.servicesNeeded || v.skill || v.audience || '';
    return [
      item.enquiryId,
      item.createdAt,
      item.type,
      item.status,
      v.fullName || '',
      v.company || '',
      v.designation || '',
      v.email || '',
      v.phone || '',
      v.industry || '',
      svc,
      v.geoSegment || '',
      locs,
      v.participantCount || '',
      v.researchMethod || '',
      v.timeline || '',
      item.assignedTo || '',
      item.followUpDate || '',
      item.briefMeta ? item.briefMeta.name : ''
    ]
      .map(csvSafeCell)
      .join(',');
  });
  return [headers.map(csvSafeCell).join(','), ...rows].join('\n');
}

module.exports = async function adminHandler(req, res) {
  if (!originAllowed(req)) {
    return sendJson(res, 403, { ok: false, error: 'Request origin not allowed.' });
  }

  const auth = store.verifyAdminToken(req);
  if (!auth.ok) {
    return sendJson(res, auth.status, { ok: false, error: auth.error });
  }

  const reqUrl = new URL(req.url || '/api/admin/enquiries', 'http://localhost');
  const q = reqUrl.searchParams;

  try {
    if (req.method === 'GET') {
      const downloadId = q.get('downloadBrief');
      if (downloadId) {
        const brief = await store.getEnquiryBrief(downloadId);
        if (!brief) return sendJson(res, 404, { ok: false, error: 'Research brief not found.' });
        res.statusCode = 200;
        res.setHeader('Content-Type', brief.mimeType || 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${String(brief.name).replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.end(brief.buffer);
        return;
      }

      const items = await store.listEnquiries({
        type: q.get('type') || '',
        status: q.get('status') || '',
        industry: q.get('industry') || '',
        service: q.get('service') || '',
        geoSegment: q.get('geoSegment') || '',
        q: q.get('q') || ''
      });

      if (q.get('format') === 'csv') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="markitly-enquiries.csv"');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.end(buildCsv(items));
        return;
      }

      return sendJson(res, 200, {
        ok: true,
        statuses: store.ENQUIRY_STATUSES,
        persistenceMode: store.hasSupabase() ? 'postgres' : 'local-json',
        count: items.length,
        enquiries: items
      });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const enquiryId = String(body.enquiryId || '').trim();
      if (!enquiryId) return sendJson(res, 400, { ok: false, error: 'enquiryId is required.' });
      const updated = await store.updateEnquiry(enquiryId, {
        status: body.status,
        assignedTo: body.assignedTo,
        followUpDate: body.followUpDate,
        internalNotes: body.internalNotes
      });
      if (!updated) return sendJson(res, 404, { ok: false, error: 'Enquiry not found.' });
      return sendJson(res, 200, { ok: true, enquiry: updated });
    }

    if (req.method === 'DELETE') {
      const body = req.headers['content-type']?.includes('application/json') ? await readJsonBody(req).catch(() => ({})) : {};
      const enquiryId = String(q.get('enquiryId') || body.enquiryId || '').trim();
      if (!enquiryId) return sendJson(res, 400, { ok: false, error: 'enquiryId is required.' });
      const deleted = await store.deleteEnquiry(enquiryId);
      if (!deleted) return sendJson(res, 404, { ok: false, error: 'Enquiry not found.' });
      return sendJson(res, 200, { ok: true, deletedId: enquiryId });
    }

    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  } catch (err) {
    const status = err.status || 500;
    return sendJson(res, status, { ok: false, error: err.message || 'Admin API error.' });
  }
};
