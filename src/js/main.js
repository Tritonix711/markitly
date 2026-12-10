(function () {
  'use strict';

  /* ---------- Scroll-aware Header ---------- */
  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  /* ---------- Hero Interactive Scope Console ---------- */
  const heroConsole = document.querySelector('[data-hero-console]');
  if (heroConsole) {
    const PILLAR_DATA = {
      build: {
        tag: 'BUILD',
        title: 'Web & Software Development',
        desc: 'Corporate websites, custom web apps, SaaS MVPs, e-commerce storefronts, API integrations and ongoing maintenance.',
        img: '/assets/work/digital-web.jpg',
        alt: 'Markitly engineering, creative and business operations workspace',
        caps: ['Websites', 'Web Apps', 'SaaS MVPs', 'Custom Software', 'APIs'],
        exploreUrl: '/services/web-software-development',
        exploreLabel: 'Explore Web & Software',
        scopeUrl: '/for-businesses?service=website-development#project-form'
      },
      grow: {
        tag: 'GROW',
        title: 'Creative, Video & Digital Marketing',
        desc: 'Brand identity, UI/UX design, commercial video editing, motion graphics, technical SEO & GEO and paid acquisition.',
        img: '/assets/work/creative-video.jpg',
        alt: 'Markitly creative production and post-production studio setup',
        caps: ['UI/UX Design', 'Video Reels', 'Brand Identity', 'SEO & GEO', 'Paid Ads'],
        exploreUrl: '/services/creative-media',
        exploreLabel: 'Explore Creative & Media',
        scopeUrl: '/for-businesses?service=video-editing#project-form'
      },
      operate: {
        tag: 'OPERATE',
        title: 'Business Support, Operations & Data',
        desc: 'Virtual assistance, back-office administration, SOP documentation, data cleaning, web research and KPI reporting.',
        img: '/assets/work/operations-ledger.jpg',
        alt: 'Markitly structured business operations and data workspace',
        caps: ['Virtual Assist', 'Business Ops', 'SOP Docs', 'Web Research', 'Data Analysis'],
        exploreUrl: '/services/business-support',
        exploreLabel: 'Explore Operations & Support',
        scopeUrl: '/for-businesses?service=business-operations#project-form'
      }
    };

    const btns = Array.from(heroConsole.querySelectorAll('[data-hero-pillar]'));
    const imgEl = document.getElementById('hero-preview-img');
    const titleEl = document.getElementById('hero-console-title');
    const tagEl = document.getElementById('hero-console-tag');
    const descEl = document.getElementById('hero-console-desc');
    const capsEl = document.getElementById('hero-console-caps');
    const exploreEl = document.getElementById('hero-console-explore');
    const scopeEl = document.getElementById('hero-console-scope');

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.heroPillar;
        const data = PILLAR_DATA[key];
        if (!data) return;
        btns.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
        if (imgEl) { imgEl.src = data.img; imgEl.alt = data.alt; }
        if (titleEl) titleEl.textContent = data.title;
        if (tagEl) tagEl.textContent = data.tag;
        if (descEl) descEl.textContent = data.desc;
        if (capsEl) capsEl.innerHTML = data.caps.map((c) => `<span>${c}</span>`).join('');
        if (exploreEl) {
          exploreEl.href = data.exploreUrl;
          exploreEl.firstChild.textContent = `${data.exploreLabel} `;
        }
        if (scopeEl) scopeEl.href = data.scopeUrl;
      });
    });
  }

  /* ---------- Interactive 5-Stage Managed Workflow Stepper ---------- */
  const wfShell = document.querySelector('[data-workflow-stepper]');
  if (wfShell) {
    const nodes = Array.from(wfShell.querySelectorAll('[data-wf-step]'));
    const panels = Array.from(wfShell.querySelectorAll('[data-wf-panel]'));
    const activateStep = (key, moveFocus) => {
      nodes.forEach((n) => {
        const on = n.dataset.wfStep === key;
        n.setAttribute('aria-selected', on ? 'true' : 'false');
        n.tabIndex = on ? 0 : -1;
        if (on && moveFocus) n.focus();
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.wfPanel !== key;
      });
    };
    nodes.forEach((node, idx) => {
      node.tabIndex = idx === 0 ? 0 : -1;
      node.addEventListener('click', () => activateStep(node.dataset.wfStep, false));
      node.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          activateStep(nodes[(idx + 1) % nodes.length].dataset.wfStep, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          activateStep(nodes[(idx - 1 + nodes.length) % nodes.length].dataset.wfStep, true);
        }
      });
    });
  }

  /* ---------- Header Services Dropdown ---------- */
  const dropdown = document.querySelector('[data-nav-dropdown]');
  if (dropdown) {
    const trigger = dropdown.querySelector('[data-dropdown-link]');
    let closeTimer = null;

    const setOpen = (open) => {
      dropdown.classList.toggle('is-open', open);
      if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    dropdown.addEventListener('mouseenter', () => {
      if (closeTimer) clearTimeout(closeTimer);
      setOpen(true);
    });
    dropdown.addEventListener('mouseleave', () => {
      closeTimer = setTimeout(() => setOpen(false), 140);
    });
    dropdown.addEventListener('focusin', () => {
      if (closeTimer) clearTimeout(closeTimer);
      setOpen(true);
    });
    dropdown.addEventListener('focusout', (e) => {
      if (!dropdown.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dropdown.classList.contains('is-open')) {
        setOpen(false);
        if (trigger) trigger.focus();
      }
    });
  }

  /* ---------- Accessible Mobile Drawer (<dialog>) ---------- */
  const mobileDialog = document.getElementById('mobile-nav-dialog');
  const openMenuBtn = document.querySelector('[data-open-menu]');
  const closeMenuBtn = document.querySelector('[data-close-menu]');

  if (mobileDialog && openMenuBtn) {
    const closeDrawer = () => {
      if (mobileDialog.open) mobileDialog.close();
      openMenuBtn.setAttribute('aria-expanded', 'false');
      openMenuBtn.focus();
    };

    openMenuBtn.addEventListener('click', () => {
      mobileDialog.showModal();
      openMenuBtn.setAttribute('aria-expanded', 'true');
    });
    if (closeMenuBtn) closeMenuBtn.addEventListener('click', closeDrawer);
    mobileDialog.addEventListener('cancel', () => {
      openMenuBtn.setAttribute('aria-expanded', 'false');
    });
    mobileDialog.addEventListener('click', (e) => {
      if (e.target === mobileDialog) closeDrawer();
    });
    mobileDialog.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (mobileDialog.open) mobileDialog.close();
        openMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Service Category Tabs ---------- */
  const tabShell = document.querySelector('[data-service-tabs]');
  if (tabShell) {
    const tabs = Array.from(tabShell.querySelectorAll('[role="tab"]'));
    const panels = Array.from(tabShell.querySelectorAll('[role="tabpanel"]'));

    const activate = (id, moveFocus) => {
      tabs.forEach((t) => {
        const match = t.dataset.serviceTab === id;
        t.setAttribute('aria-selected', match ? 'true' : 'false');
        t.tabIndex = match ? 0 : -1;
        if (match && moveFocus) t.focus();
      });
      panels.forEach((p) => {
        const match = p.id === `panel-${id}`;
        p.classList.toggle('is-active', match);
        p.hidden = !match;
      });
    };

    tabs.forEach((tab, idx) => {
      tab.tabIndex = idx === 0 ? 0 : -1;
      tab.addEventListener('click', () => activate(tab.dataset.serviceTab, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          activate(next.dataset.serviceTab, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          activate(prev.dataset.serviceTab, true);
        }
      });
    });
  }

  /* ---------- Featured Production Showreel Theater ---------- */
  const showreelEl = document.querySelector('[data-reel-theater]');
  const showreelDataEl = document.getElementById('showreel-data');
  if (showreelEl && showreelDataEl) {
    const films = JSON.parse(showreelDataEl.textContent || '[]');
    const titleEl = document.getElementById('reel-active-title');
    const toolsEl = document.getElementById('reel-active-tools');
    const summaryEl = document.getElementById('reel-active-summary');
    const catEl = document.getElementById('reel-active-cat');
    const frameEl = document.getElementById('reel-player-frame');
    const chapters = Array.from(showreelEl.querySelectorAll('[data-reel-select]'));
    let activeFilm = films[0];

    const renderPoster = (film) => {
      frameEl.innerHTML = '';
      const img = document.createElement('img');
      img.src = film.poster;
      img.alt = film.alt;
      img.width = 1280;
      img.height = 720;
      const scrim = document.createElement('div');
      scrim.className = 'reel-poster-scrim';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reel-play-btn';
      btn.setAttribute('aria-label', `Play ${film.title} video`);
      btn.innerHTML = `<span class="reel-play-icon"><svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.5 4.7a1 1 0 0 1 1.5-.86l8.5 5.3a1 1 0 0 1 0 1.72l-8.5 5.3A1 1 0 0 1 6.5 15.3V4.7Z"/></svg></span><span>Watch Production</span>`;
      btn.addEventListener('click', () => playFilm(film));
      frameEl.append(img, scrim, btn);
    };

    const playFilm = (film) => {
      const iframe = document.createElement('iframe');
      iframe.src = `https://drive.google.com/file/d/${encodeURIComponent(film.videoId)}/preview`;
      iframe.title = `${film.title} video player`;
      iframe.allow = 'autoplay; fullscreen';
      iframe.allowFullscreen = true;
      frameEl.innerHTML = '';
      frameEl.appendChild(iframe);
    };

    const initialPlay = document.getElementById('reel-play-trigger');
    if (initialPlay && activeFilm) {
      initialPlay.addEventListener('click', () => playFilm(activeFilm));
    }

    chapters.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = films.find((f) => f.id === btn.dataset.reelSelect);
        if (!next) return;
        activeFilm = next;
        chapters.forEach((c) => c.setAttribute('aria-pressed', c === btn ? 'true' : 'false'));
        if (titleEl) titleEl.textContent = next.title;
        if (toolsEl) toolsEl.textContent = next.tools;
        if (summaryEl) summaryEl.textContent = next.summary;
        if (catEl) catEl.textContent = next.category;
        renderPoster(next);
      });
    });
  }

  /* ---------- Portfolio Filter & Case Detail Modal ---------- */
  const filterButtons = Array.from(document.querySelectorAll('[data-work-filter]'));
  const caseCards = Array.from(document.querySelectorAll('[data-case-id]'));
  if (filterButtons.length && caseCards.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.workFilter;
        filterButtons.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        caseCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.workCategory === filter;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  const caseModal = document.getElementById('case-detail-modal');
  const conceptsDataEl = document.getElementById('concepts-data');
  if (caseModal && conceptsDataEl) {
    const items = JSON.parse(conceptsDataEl.textContent || '[]');
    const mediaBox = document.getElementById('modal-case-media');
    const badgeEl = document.getElementById('modal-case-badge');
    const titleEl = document.getElementById('modal-case-title');
    const summaryEl = document.getElementById('modal-case-summary');
    const problemEl = document.getElementById('modal-case-problem');
    const delivEl = document.getElementById('modal-case-deliverables');
    const toolsEl = document.getElementById('modal-case-tools');
    const enqEl = document.getElementById('modal-case-enquire');
    let lastTrigger = null;

    const closeCaseModal = () => {
      if (caseModal.open) caseModal.close();
      if (mediaBox) mediaBox.innerHTML = '';
      if (lastTrigger) lastTrigger.focus();
    };

    document.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = items.find((x) => x.id === btn.dataset.openCase);
        if (!item) return;
        lastTrigger = btn;
        if (badgeEl) badgeEl.textContent = `${item.divisionName} · ${item.serviceName}`;
        if (titleEl) titleEl.textContent = item.title;
        if (summaryEl) summaryEl.textContent = item.shortSummary;
        if (problemEl) problemEl.textContent = item.problem;
        if (delivEl) {
          delivEl.innerHTML = item.deliverables.map((d) => `<li>${d.replace(/</g, '&lt;')}</li>`).join('');
        }
        if (toolsEl) {
          toolsEl.innerHTML = item.tools.map((t) => `<span>${t.replace(/</g, '&lt;')}</span>`).join('');
        }
        if (enqEl) enqEl.href = `/for-businesses?service=${encodeURIComponent(item.serviceId)}#project-form`;

        if (mediaBox) {
          mediaBox.innerHTML = '';
          mediaBox.classList.toggle('is-landscape', item.id === 'turtle-campaign-bts');
          if (item.videoId) {
            const iframe = document.createElement('iframe');
            iframe.src = `https://drive.google.com/file/d/${encodeURIComponent(item.videoId)}/preview`;
            iframe.title = `${item.title} preview`;
            iframe.allow = 'autoplay; fullscreen';
            iframe.allowFullscreen = true;
            mediaBox.appendChild(iframe);
          } else {
            const img = document.createElement('img');
            img.src = item.image;
            img.alt = item.imageAlt;
            mediaBox.appendChild(img);
          }
        }
        caseModal.showModal();
      });
    });

    caseModal.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeCaseModal));
    caseModal.addEventListener('cancel', () => {
      if (mediaBox) mediaBox.innerHTML = '';
    });
    caseModal.addEventListener('click', (e) => {
      if (e.target === caseModal) closeCaseModal();
    });
  }

  /* ---------- Pre-select Service from Query Param & Quick Chips ---------- */
  const serviceSelect = document.querySelector('[data-service-select]');
  if (serviceSelect) {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('service');
    if (requested && Array.from(serviceSelect.options).some((o) => o.value === requested)) {
      serviceSelect.value = requested;
    }

    const chips = Array.from(document.querySelectorAll('[data-pick-service]'));
    const syncChips = () => {
      chips.forEach((c) => c.classList.toggle('is-active', c.dataset.pickService === serviceSelect.value));
    };
    syncChips();
    serviceSelect.addEventListener('change', syncChips);
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        serviceSelect.value = chip.dataset.pickService;
        serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        serviceSelect.focus();
      });
    });
  }

  /* ---------- Research Service Pre-Select from Section Cards ---------- */
  const researchSelect = document.querySelector('[data-research-select]');
  if (researchSelect) {
    document.querySelectorAll('[data-pick-research]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const val = trigger.dataset.pickResearch;
        if (val && Array.from(researchSelect.options).some((o) => o.value === val)) {
          researchSelect.value = val;
        }
      });
    });
  }

  /* ---------- Optional Cloudflare Turnstile ---------- */
  const turnstileSlots = Array.from(document.querySelectorAll('[data-turnstile-slot]'));
  const siteKey = turnstileSlots.map((el) => el.dataset.sitekey).find(Boolean);
  if (siteKey) {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.defer = true;
    s.onload = () => {
      if (!window.turnstile) return;
      turnstileSlots.forEach((slot) => {
        window.turnstile.render(slot, { sitekey: siteKey });
      });
    };
    document.head.appendChild(s);
  }

  /* ---------- Accessible Form Validation & /api/enquiry Submission ---------- */
  const ALLOWED_BRIEF_EXT = ['.pdf', '.doc', '.docx', '.txt', '.csv', '.xlsx'];
  const MAX_BRIEF_BYTES = 2 * 1024 * 1024;

  function validateBriefFileInput(input) {
    const f = input.files && input.files[0];
    if (!f) return '';
    const lower = f.name.toLowerCase();
    const validExt = ALLOWED_BRIEF_EXT.some((ext) => lower.endsWith(ext));
    if (!validExt) return 'Upload a PDF, DOC, DOCX, TXT, CSV, or XLSX file only.';
    if (f.size > MAX_BRIEF_BYTES) return 'Research brief file must be 2 MB or smaller.';
    return '';
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const b64 = res.includes(',') ? res.split(',')[1] : res;
        resolve({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, contentBase64: b64 });
      };
      reader.onerror = () => reject(new Error('Could not read the selected file.'));
      reader.readAsDataURL(file);
    });
  }

  function validateControl(ctrl) {
    const tag = ctrl.tagName;
    if (ctrl.type === 'file') return validateBriefFileInput(ctrl);
    if (ctrl.type === 'checkbox') {
      if (ctrl.required && !ctrl.checked) return 'Please confirm this required acknowledgement.';
      return '';
    }
    const val = String(ctrl.value || '').trim();
    if (ctrl.required && !val) return 'This field is required.';
    if (val && ctrl.minLength > 0 && val.length < ctrl.minLength) {
      return `Please enter at least ${ctrl.minLength} characters.`;
    }
    if (val && ctrl.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
      return 'Enter a valid email address.';
    }
    if (val && ctrl.type === 'tel') {
      const digits = val.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) return 'Enter a valid phone number (7–15 digits).';
    }
    if (val && ctrl.type === 'url') {
      try {
        const u = new URL(val);
        if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
      } catch (_) {
        return 'Enter a valid URL starting with http:// or https://.';
      }
    }
    if (tag === 'SELECT' && ctrl.required && !val) return 'Please select an option.';
    return '';
  }

  document.querySelectorAll('[data-enquiry-form]').forEach((form) => {
    const kind = form.dataset.enquiryForm;
    const startedInput = form.querySelector('input[name="startedAt"]');
    const liveEl = form.querySelector('[data-form-live]');
    const statusEl = form.querySelector('[data-form-status]');
    const submitBtn = form.querySelector('button[type="submit"]');
    if (startedInput) startedInput.value = String(Date.now());

    const controls = Array.from(form.querySelectorAll('input:not(.hp-field):not([type="hidden"]), select, textarea')).filter(
      (el) => el.type !== 'checkbox' || el.required
    );
    const fieldsets = Array.from(form.querySelectorAll('fieldset[data-checkbox-group]'));

    const setFieldError = (ctrl, msg, announce) => {
      const errId = ctrl.dataset.error;
      const errEl = errId ? document.getElementById(errId) : null;
      if (msg) {
        ctrl.setAttribute('aria-invalid', 'true');
        if (errId) ctrl.setAttribute('aria-describedby', errId);
        if (errEl) errEl.textContent = msg;
        if (announce && liveEl) liveEl.textContent = msg;
      } else {
        ctrl.setAttribute('aria-invalid', 'false');
        ctrl.removeAttribute('aria-describedby');
        if (errEl) errEl.textContent = '';
      }
    };

    const validateFieldset = (fs, announce) => {
      const name = fs.dataset.checkboxGroup;
      const errId = fs.dataset.error;
      const errEl = errId ? document.getElementById(errId) : null;
      const checked = fs.querySelectorAll(`input[name="${name}"]:checked`);
      const msg = checked.length === 0 ? 'Select at least one service category.' : '';
      if (errEl) errEl.textContent = msg;
      fs.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) {
        if (errId) fs.setAttribute('aria-describedby', errId);
        if (announce && liveEl) liveEl.textContent = msg;
      } else {
        fs.removeAttribute('aria-describedby');
      }
      return !msg;
    };

    controls.forEach((ctrl) => {
      ctrl.addEventListener('blur', () => {
        const msg = validateControl(ctrl);
        setFieldError(ctrl, msg, Boolean(msg));
      });
      ctrl.addEventListener('input', () => {
        if (ctrl.getAttribute('aria-invalid') === 'true') {
          setFieldError(ctrl, validateControl(ctrl), false);
        }
      });
      ctrl.addEventListener('change', () => {
        if (ctrl.getAttribute('aria-invalid') === 'true') {
          setFieldError(ctrl, validateControl(ctrl), false);
        }
      });
    });

    fieldsets.forEach((fs) => {
      fs.addEventListener('change', () => validateFieldset(fs, false));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (statusEl) {
        statusEl.className = 'form-status';
        statusEl.textContent = '';
      }

      let firstInvalid = null;
      controls.forEach((ctrl) => {
        const msg = validateControl(ctrl);
        setFieldError(ctrl, msg, false);
        if (msg && !firstInvalid) firstInvalid = ctrl;
      });
      fieldsets.forEach((fs) => {
        const ok = validateFieldset(fs, false);
        if (!ok && !firstInvalid) {
          firstInvalid = fs.querySelector('input[type="checkbox"]');
        }
      });

      if (firstInvalid) {
        if (statusEl) {
          statusEl.className = 'form-status is-error';
          statusEl.textContent = 'Please correct the highlighted fields below.';
        }
        firstInvalid.focus();
        return;
      }

      const payload = { type: kind };
      const fd = new FormData(form);
      for (const [k, v] of fd.entries()) {
        if (k === 'briefFileInput') continue;
        if (k === 'servicesNeeded') {
          payload[k] = payload[k] ? `${payload[k]}, ${v}` : String(v);
        } else if (k === 'cf-turnstile-response') {
          payload.turnstileToken = String(v);
        } else {
          payload[k] = String(v);
        }
      }

      const fileInput = form.querySelector('[data-brief-file]');
      const briefFileObj = fileInput && fileInput.files && fileInput.files[0];

      const origText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      try {
        if (briefFileObj) {
          payload.briefFile = await readFileAsBase64(briefFileObj);
        }

        const res = await fetch('/api/enquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.ok) {
          if (data.fields) {
            Object.entries(data.fields).forEach(([fieldName, msg]) => {
              const target = form.querySelector(`[name="${fieldName}"]`) || (fieldName === 'briefFile' ? fileInput : null);
              if (target) setFieldError(target, msg, false);
            });
          }
          throw new Error(data.error || 'We could not send your submission right now.');
        }

        if (statusEl) {
          const baseOk =
            form.dataset.successMessage ||
            'Thank you. Your details have been received and our team will respond shortly.';
          statusEl.className = 'form-status is-success form-status--ok';
          statusEl.textContent = data.enquiryId ? `${baseOk} Reference ID: ${data.enquiryId}.` : baseOk;
        }
        form.reset();
        if (startedInput) startedInput.value = String(Date.now());
        controls.forEach((c) => setFieldError(c, '', false));
      } catch (err) {
        if (statusEl) {
          statusEl.className = 'form-status is-error form-status--err';
          statusEl.textContent = err.message || 'Submission failed. Please email sales@markitly.co.in.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });
  });
})();
