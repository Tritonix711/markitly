(() => {
  'use strict';

  const TOKEN_KEY = 'markitly_admin_token';
  const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal in Progress', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];

  const authBox = document.getElementById('admin-auth-box');
  const loginForm = document.getElementById('admin-login-form');
  const tokenInput = document.getElementById('admin-token-input');
  const loginStatus = document.getElementById('admin-login-status');
  const workspace = document.getElementById('admin-workspace');
  const statsBox = document.getElementById('admin-stats');
  const tableBody = document.getElementById('admin-table-body');
  const detailEmpty = document.getElementById('admin-detail-empty');
  const detailContent = document.getElementById('admin-detail-content');

  const fSearch = document.getElementById('f-search');
  const fType = document.getElementById('f-type');
  const fIndustry = document.getElementById('f-industry');
  const fGeo = document.getElementById('f-geo');
  const fStatus = document.getElementById('f-status');

  const refreshBtn = document.getElementById('admin-refresh-btn');
  const exportBtn = document.getElementById('admin-export-btn');
  const logoutBtn = document.getElementById('admin-logout-btn');

  let currentToken = sessionStorage.getItem(TOKEN_KEY) || '';
  let cachedItems = [];
  let selectedId = '';

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  function showAuth(msg = '') {
    if (authBox) authBox.hidden = false;
    if (workspace) workspace.hidden = true;
    if (loginStatus) {
      loginStatus.className = msg ? 'form-status form-status--err' : 'form-status';
      loginStatus.textContent = msg;
    }
  }

  function showWorkspace() {
    if (authBox) authBox.hidden = true;
    if (workspace) workspace.hidden = false;
  }

  function buildQuery() {
    const p = new URLSearchParams();
    if (fSearch?.value.trim()) p.set('q', fSearch.value.trim());
    if (fType?.value) p.set('type', fType.value);
    if (fIndustry?.value) p.set('industry', fIndustry.value);
    if (fGeo?.value) p.set('geoSegment', fGeo.value);
    if (fStatus?.value) p.set('status', fStatus.value);
    return p.toString();
  }

  async function apiFetch(url, opts = {}) {
    const headers = { ...(opts.headers || {}), Authorization: `Bearer ${currentToken}` };
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401 || res.status === 503) {
      const data = await res.json().catch(() => ({}));
      sessionStorage.removeItem(TOKEN_KEY);
      currentToken = '';
      showAuth(data.error || 'Authentication required.');
      throw new Error(data.error || 'Unauthorized');
    }
    return res;
  }

  async function loadEnquiries() {
    const qs = buildQuery();
    const res = await apiFetch(`/api/admin/enquiries${qs ? `?${qs}` : ''}`);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not load enquiries.');
    cachedItems = data.enquiries || [];
    showWorkspace();
    renderStats(cachedItems, data.persistenceMode);
    renderTable(cachedItems);
    if (selectedId) {
      const still = cachedItems.find((x) => x.enquiryId === selectedId);
      if (still) renderDetail(still);
      else clearDetail();
    }
  }

  function renderStats(items, mode) {
    if (!statsBox) return;
    const counts = {
      Total: items.length,
      New: items.filter((i) => i.status === 'New').length,
      Research: items.filter((i) => i.type === 'research').length,
      Mode: mode === 'postgres' ? 'Postgres' : 'Local Store'
    };
    statsBox.innerHTML = Object.entries(counts)
      .map(([k, v]) => `<div class="admin-stat-chip"><span class="mono">${esc(k)}</span><strong>${esc(v)}</strong></div>`)
      .join('');
  }

  function renderTable(items) {
    if (!tableBody) return;
    if (!items.length) {
      tableBody.innerHTML = '<tr><td colspan="5">No matching enquiries found.</td></tr>';
      return;
    }
    tableBody.innerHTML = items
      .map((item) => {
        const v = item.values || {};
        const svc = v.researchService || v.service || v.servicesNeeded || v.skill || v.audience || item.type;
        const dt = String(item.createdAt || '').slice(0, 10);
        const active = item.enquiryId === selectedId ? ' class="is-selected"' : '';
        return `<tr data-enq-row="${esc(item.enquiryId)}"${active}>
          <td><strong class="mono">${esc(item.enquiryId)}</strong><br><span class="admin-muted">${esc(dt)}</span></td>
          <td><strong>${esc(v.company || v.fullName || '—')}</strong><br><span class="admin-muted">${esc(v.fullName || '')} · ${esc(v.email || '')}</span></td>
          <td><strong>${esc(svc)}</strong><br><span class="admin-muted">${esc(v.industry || item.type)}</span></td>
          <td>${esc(v.geoSegment || v.cityDistrict || '—')}</td>
          <td><span class="pillar-tag mono">${esc(item.status || 'New')}</span></td>
        </tr>`;
      })
      .join('');

    tableBody.querySelectorAll('[data-enq-row]').forEach((row) => {
      row.addEventListener('click', () => {
        const item = cachedItems.find((x) => x.enquiryId === row.dataset.enqRow);
        if (item) {
          selectedId = item.enquiryId;
          renderTable(cachedItems);
          renderDetail(item);
        }
      });
    });
  }

  function clearDetail() {
    selectedId = '';
    if (detailEmpty) detailEmpty.hidden = false;
    if (detailContent) {
      detailContent.hidden = true;
      detailContent.innerHTML = '';
    }
  }

  function renderDetail(item) {
    if (!detailContent || !detailEmpty) return;
    detailEmpty.hidden = true;
    detailContent.hidden = false;
    const v = item.values || {};
    const locs = [v.cityDistrict, v.state, v.country, v.additionalLocations].filter(Boolean).join(', ');
    const profile = [
      v.targetAgeRange ? `Age: ${v.targetAgeRange}` : '',
      v.targetDemographics ? `Demo: ${v.targetDemographics}` : '',
      v.userType ? `Usage: ${v.userType}` : '',
      v.otherProfileRequirements
    ]
      .filter(Boolean)
      .join(' · ');

    const briefBtn = item.briefMeta
      ? `<button class="btn btn-outline btn-sm" type="button" id="btn-download-brief">Download Brief (${esc(item.briefMeta.name)})</button>`
      : '<span class="admin-muted">No brief uploaded</span>';

    const statusOptions = STATUSES.map(
      (st) => `<option value="${esc(st)}"${st === item.status ? ' selected' : ''}>${esc(st)}</option>`
    ).join('');

    detailContent.innerHTML = `
      <div class="admin-detail-head">
        <div>
          <span class="mono admin-muted">${esc(item.enquiryId)} · ${esc(item.type)}</span>
          <h3>${esc(v.company || v.fullName || 'Enquiry')}</h3>
        </div>
        ${briefBtn}
      </div>
      <dl class="admin-kv">
        <div><dt>Contact</dt><dd>${esc(v.fullName || '')}${v.designation ? ` (${esc(v.designation)})` : ''} · ${esc(v.email || '')} · ${esc(v.phone || '—')}</dd></div>
        <div><dt>Industry &amp; Service</dt><dd>${esc(v.industry || '—')} · ${esc(v.researchService || v.service || v.servicesNeeded || v.skill || '—')}</dd></div>
        <div><dt>Geo Segment</dt><dd>${esc(v.geoSegment || '—')}${locs ? ` (${esc(locs)})` : ''}</dd></div>
        <div><dt>Participant Count &amp; Method</dt><dd>${esc(v.participantCount || '—')} · ${esc(v.researchMethod || '—')} · Timeline: ${esc(v.timeline || '—')}</dd></div>
        <div><dt>Consumer Profile</dt><dd>${esc(profile || '—')}${v.productCategory ? ` · Category: ${esc(v.productCategory)}` : ''}</dd></div>
        <div><dt>Objective / Details</dt><dd>${esc(v.description || v.message || v.collaborationDetails || v.intro || '')}</dd></div>
      </dl>
      <form class="enquiry-form admin-edit-form" id="admin-edit-form">
        <div class="form-grid-2">
          <div class="field">
            <label for="ed-status">Status</label>
            <select id="ed-status">${statusOptions}</select>
          </div>
          <div class="field">
            <label for="ed-assigned">Assigned To</label>
            <input id="ed-assigned" type="text" maxlength="120" value="${esc(item.assignedTo || '')}" placeholder="Team member">
          </div>
        </div>
        <div class="field">
          <label for="ed-followup">Follow-Up Date</label>
          <input id="ed-followup" type="date" value="${esc(item.followUpDate || '')}">
        </div>
        <div class="field">
          <label for="ed-notes">Internal Notes</label>
          <textarea id="ed-notes" rows="3" maxlength="4000">${esc(item.internalNotes || '')}</textarea>
        </div>
        <div class="admin-detail-actions">
          <button class="btn btn-primary btn-sm" type="submit">Save Updates</button>
          <button class="btn btn-outline btn-sm" type="button" id="btn-delete-enq">Delete Record</button>
        </div>
        <div class="form-status" id="admin-save-status" role="status"></div>
      </form>
    `;

    const dlBtn = document.getElementById('btn-download-brief');
    if (dlBtn) {
      dlBtn.addEventListener('click', async () => {
        const r = await apiFetch(`/api/admin/enquiries?downloadBrief=${encodeURIComponent(item.enquiryId)}`);
        if (!r.ok) return;
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.briefMeta?.name || `${item.enquiryId}-brief`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }

    const editForm = document.getElementById('admin-edit-form');
    const saveStatus = document.getElementById('admin-save-status');
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await apiFetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enquiryId: item.enquiryId,
          status: document.getElementById('ed-status').value,
          assignedTo: document.getElementById('ed-assigned').value,
          followUpDate: document.getElementById('ed-followup').value,
          internalNotes: document.getElementById('ed-notes').value
        })
      });
      const resJson = await r.json();
      if (r.ok && resJson.ok) {
        if (saveStatus) {
          saveStatus.className = 'form-status form-status--ok';
          saveStatus.textContent = 'Enquiry updated.';
        }
        await loadEnquiries();
      } else if (saveStatus) {
        saveStatus.className = 'form-status form-status--err';
        saveStatus.textContent = resJson.error || 'Update failed.';
      }
    });

    const delBtn = document.getElementById('btn-delete-enq');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        const r = await apiFetch(`/api/admin/enquiries?enquiryId=${encodeURIComponent(item.enquiryId)}`, { method: 'DELETE' });
        if (r.ok) {
          clearDetail();
          await loadEnquiries();
        }
      });
    }
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const tok = String(tokenInput?.value || '').trim();
      if (!tok) return;
      currentToken = tok;
      try {
        await loadEnquiries();
        sessionStorage.setItem(TOKEN_KEY, tok);
      } catch (_) {}
    });
  }

  [fSearch, fType, fIndustry, fGeo, fStatus].forEach((el) => {
    if (el) el.addEventListener(el.type === 'search' ? 'input' : 'change', () => loadEnquiries().catch(() => {}));
  });
  if (refreshBtn) refreshBtn.addEventListener('click', () => loadEnquiries().catch(() => {}));
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      const qs = buildQuery();
      const r = await apiFetch(`/api/admin/enquiries?format=csv${qs ? `&${qs}` : ''}`);
      if (!r.ok) return;
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'markitly-enquiries.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(TOKEN_KEY);
      currentToken = '';
      clearDetail();
      showAuth('');
    });
  }

  if (currentToken) {
    loadEnquiries().catch(() => {});
  }
})();
