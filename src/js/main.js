(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Privacy-safe analytics (never reads form contents) ---------- */
  function track(name, props) {
    try {
      if (typeof window.plausible === 'function') window.plausible(name, props ? { props } : undefined);
      if (typeof window.gtag === 'function') window.gtag('event', name, props || {});
    } catch (_) { /* analytics must never interfere */ }
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track]');
    if (!el) return;
    const props = { page: document.body.dataset.page };
    if (el.dataset.service) props.service = el.dataset.service;
    track(el.dataset.track, props);
  });
  if (document.body.dataset.page === 'services') track('service-page-view', { page: 'services' });

  /* ---------- Header scroll state & subtle progress hairline ---------- */
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');
  const updateScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 16);
    if (progressBar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  /* ---------- Mobile navigation drawer ---------- */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      const lbl = toggle.querySelector('.menu-label');
      if (lbl) lbl.textContent = open ? 'Close' : 'Menu';
      nav.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });
  }

  /* ---------- Scroll reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      }),
      { rootMargin: '0px 0px 120px 0px', threshold: 0.01 }
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Hero interactive division showcase ---------- */
  const hero = document.querySelector('[data-hero-showcase]');
  if (hero) {
    const tabs = [...hero.querySelectorAll('[data-hero-tab]')];
    const plates = [...hero.querySelectorAll('[data-hero-plate]')];
    const activate = (id) => {
      tabs.forEach((t) => {
        const on = t.dataset.heroTab === id;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      plates.forEach((p) => p.classList.toggle('is-active', p.dataset.heroPlate === id));
    };
    tabs.forEach((t) => {
      t.addEventListener('click', () => activate(t.dataset.heroTab));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const i = tabs.indexOf(t);
        const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        activate(next.dataset.heroTab);
      });
    });
  }

  /* ---------- Homepage interactive service divisions + visual specimen ---------- */
  const divRoot = document.querySelector('[data-divisions]');
  if (divRoot) {
    const items = [...divRoot.querySelectorAll('[data-div-item]')];
    const slides = [...divRoot.querySelectorAll('[data-div-slide]')];
    const setDiv = (id) => {
      items.forEach((item) => {
        const on = item.dataset.divItem === id;
        item.classList.toggle('is-active', on);
        const btn = item.querySelector('[data-div-trigger]');
        if (btn) btn.setAttribute('aria-expanded', String(on));
      });
      slides.forEach((s) => s.classList.toggle('is-active', s.dataset.divSlide === id));
    };
    items.forEach((item) => {
      const btn = item.querySelector('[data-div-trigger]');
      if (!btn) return;
      btn.addEventListener('click', () => setDiv(item.dataset.divItem));
    });
  }

  /* ---------- Concept Study Slide-Over Drawer ---------- */
  const dataEl = document.getElementById('concepts-data');
  const drawer = document.getElementById('case-drawer');
  const backdrop = document.getElementById('case-drawer-backdrop');
  if (dataEl && drawer && backdrop) {
    const concepts = JSON.parse(dataEl.textContent || '[]');
    const byId = Object.fromEntries(concepts.map((c) => [c.id, c]));
    let lastFocus = null;

    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(() => { drawer.hidden = true; backdrop.hidden = true; }, reduceMotion ? 0 : 280);
      if (lastFocus) lastFocus.focus();
    };

    const openDrawer = (id, trigger) => {
      const c = byId[id];
      if (!c) return;
      lastFocus = trigger || document.activeElement;
      document.getElementById('drawer-kicker').textContent = `Concept Study · ${c.divisionNumber} / ${c.divisionName}`;
      const img = document.getElementById('drawer-img');
      img.src = c.image;
      img.alt = c.imageAlt;
      document.getElementById('drawer-title').textContent = c.title;
      document.getElementById('drawer-summary').textContent = c.shortSummary;
      document.getElementById('drawer-problem').textContent = c.problem;

      const delList = document.getElementById('drawer-deliverables');
      delList.innerHTML = '';
      c.deliverables.forEach((d) => {
        const li = document.createElement('li');
        li.textContent = d;
        delList.appendChild(li);
      });

      const toolList = document.getElementById('drawer-tools');
      toolList.innerHTML = '';
      c.tools.forEach((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        toolList.appendChild(li);
      });

      document.getElementById('drawer-cta').href = `/for-businesses?service=${c.serviceId}#project-form`;
      document.getElementById('drawer-service-link').href = `/services#${c.serviceId}`;

      drawer.hidden = false;
      backdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
        document.getElementById('drawer-close').focus();
      });
      track('concept-study-open', { service: c.serviceId });
    };

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-case]');
      if (btn) openDrawer(btn.dataset.openCase, btn);
    });
    document.getElementById('drawer-close').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
    });
  }

  /* ---------- Services page: live filter, search & desktop scroll-spy ---------- */
  const filterBar = document.querySelector('[data-service-filter]');
  if (filterBar) {
    const tabs = [...filterBar.querySelectorAll('[data-filter-div]')];
    const search = document.getElementById('svc-search');
    const sections = [...document.querySelectorAll('[data-division-section]')];
    const items = [...document.querySelectorAll('[data-svc-division]')];
    const empty = document.getElementById('svc-empty');
    const resetBtn = document.getElementById('svc-reset');
    let activeDiv = 'all';

    const applyFilter = () => {
      const q = (search?.value || '').trim().toLowerCase();
      let visibleCount = 0;
      items.forEach((el) => {
        const divOk = activeDiv === 'all' || el.dataset.svcDivision === activeDiv;
        const textOk = !q || (el.dataset.svcSearch || '').includes(q);
        const show = divOk && textOk;
        el.hidden = !show;
        if (show) visibleCount += 1;
      });
      sections.forEach((sec) => {
        const hasVisible = [...sec.querySelectorAll('[data-svc-division]')].some((x) => !x.hidden);
        sec.hidden = !hasVisible;
      });
      if (empty) empty.hidden = visibleCount > 0;
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeDiv = tab.dataset.filterDiv;
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        applyFilter();
      });
    });
    if (search) search.addEventListener('input', applyFilter);
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeDiv = 'all';
        if (search) search.value = '';
        tabs.forEach((t) => {
          const on = t.dataset.filterDiv === 'all';
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', String(on));
        });
        applyFilter();
      });
    }

    const spyLinks = [...document.querySelectorAll('[data-spy-link]')];
    if (spyLinks.length && 'IntersectionObserver' in window) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const id = en.target.dataset.divisionSection;
            spyLinks.forEach((a) => a.classList.toggle('is-current', a.dataset.spyLink === id));
          });
        },
        { rootMargin: '-25% 0px -60% 0px' }
      );
      sections.forEach((s) => spy.observe(s));
    }
  }

  /* ---------- Interactive capability cells & service chips ---------- */
  const serviceSelect = document.querySelector('select[name="service"]');
  const serviceChips = [...document.querySelectorAll('[data-chip-service]')];
  const syncServiceChips = () => {
    if (!serviceSelect) return;
    serviceChips.forEach((c) => c.classList.toggle('is-selected', c.dataset.chipService === serviceSelect.value));
  };
  if (serviceSelect) {
    serviceSelect.addEventListener('change', syncServiceChips);
    serviceChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        serviceSelect.value = chip.dataset.chipService;
        serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        serviceSelect.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    document.querySelectorAll('[data-pick-service]').forEach((link) => {
      link.addEventListener('click', () => {
        serviceSelect.value = link.dataset.pickService;
        serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        serviceSelect.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }

  const skillSelect = document.querySelector('select[name="skill"]');
  if (skillSelect) {
    document.querySelectorAll('[data-pick-skill]').forEach((link) => {
      link.addEventListener('click', () => {
        skillSelect.value = link.dataset.pickSkill;
        skillSelect.dispatchEvent(new Event('change', { bubbles: true }));
        skillSelect.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }

  /* ---------- Live character meters ---------- */
  document.querySelectorAll('[data-meter-for]').forEach((meter) => {
    const field = document.getElementById(meter.dataset.meterFor);
    if (!field) return;
    const min = parseInt(field.getAttribute('minlength') || '0', 10);
    const update = () => {
      const len = field.value.trim().length;
      if (!len) { meter.textContent = `Min ${min} chars`; meter.classList.remove('is-ready'); }
      else if (len < min) { meter.textContent = `${len} / ${min} min`; meter.classList.remove('is-ready'); }
      else { meter.textContent = `${len} chars · Ready`; meter.classList.add('is-ready'); }
    };
    field.addEventListener('input', update);
  });

  /* ---------- Forms (validation + real backend /api/enquiry) ---------- */
  const MESSAGES = {
    required: 'This field is required.',
    email: 'Enter a valid email address, for example name@company.com.',
    phone: 'Enter a valid phone number, with 7 to 15 digits.',
    url: 'Enter a valid link, for example https://yourportfolio.com.',
    min: (n) => `Please write at least ${n} characters.`
  };

  function validateField(input) {
    const value = input.value.trim();
    if (input.required && !value) return MESSAGES.required;
    if (!value) return '';
    if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return MESSAGES.email;
    if (input.type === 'tel') {
      const digits = value.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15 || /[^\d\s+()\-.]/.test(value)) return MESSAGES.phone;
    }
    if (input.type === 'url') {
      try {
        const u = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
        if (!u.hostname.includes('.')) return MESSAGES.url;
      } catch (_) { return MESSAGES.url; }
    }
    const min = parseInt(input.getAttribute('minlength') || '0', 10);
    if (min && value.length < min) return MESSAGES.min(min);
    return '';
  }

  function setError(input, message) {
    const field = input.closest('.field');
    const err = field && field.querySelector('.error');
    if (!field || !err) return;
    field.classList.toggle('has-error', Boolean(message));
    err.textContent = message;
    if (message) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  }

  function loadTurnstile(siteKey, slot) {
    return new Promise((resolve) => {
      const state = { token: '' };
      const render = () => {
        window.turnstile.render(slot, {
          sitekey: siteKey,
          callback: (t) => { state.token = t; },
          'expired-callback': () => { state.token = ''; },
          'error-callback': () => { state.token = ''; }
        });
        resolve(state);
      };
      if (window.turnstile) return render();
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = render;
      s.onerror = () => resolve(state);
      document.head.appendChild(s);
    });
  }

  document.querySelectorAll('form[data-form]').forEach((form) => {
    const kind = form.dataset.form;
    const status = form.querySelector('.form-status');
    const submit = form.querySelector('button[type="submit"]');
    const startedAt = form.querySelector('[name="startedAt"]');
    const slot = form.querySelector('.turnstile-slot');
    const siteKey = document.body.dataset.turnstile;
    let turnstile = null;
    let started = false;

    const preset = new URLSearchParams(location.search).get('service');
    const svc = form.querySelector('select[name="service"]');
    if (preset && svc && [...svc.options].some((o) => o.value === preset)) {
      svc.value = preset;
      syncServiceChips();
    }

    const markStarted = () => {
      if (started) return;
      started = true;
      startedAt.value = String(Date.now());
      if (siteKey && slot) loadTurnstile(siteKey, slot).then((s) => { turnstile = s; });
    };
    form.addEventListener('focusin', markStarted, { once: true });
    form.addEventListener('input', markStarted, { once: true });

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type === 'hidden' || el.closest('.hp')) return;
      el.addEventListener('blur', () => {
        if (el.value || el.closest('.field').classList.contains('has-error')) setError(el, validateField(el));
      });
      el.addEventListener('input', () => {
        if (el.closest('.field').classList.contains('has-error')) setError(el, validateField(el));
      });
      el.addEventListener('change', () => {
        if (el.closest('.field').classList.contains('has-error')) setError(el, validateField(el));
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';
      status.classList.remove('is-error');

      let firstInvalid = null;
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type === 'hidden' || el.closest('.hp')) return;
        const msg = validateField(el);
        setError(el, msg);
        if (msg && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        status.textContent = 'Please correct the highlighted fields.';
        status.classList.add('is-error');
        return;
      }
      if (siteKey && (!turnstile || !turnstile.token)) {
        status.textContent = 'Please complete the spam check before submitting.';
        status.classList.add('is-error');
        return;
      }

      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = typeof v === 'string' ? v.trim() : v; });
      if (data.portfolioUrl && !/^https?:\/\//i.test(data.portfolioUrl)) data.portfolioUrl = `https://${data.portfolioUrl}`;
      if (turnstile) data.turnstileToken = turnstile.token;

      const label = submit.innerHTML;
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      submit.textContent = 'Sending...';
      status.textContent = 'Sending your details...';

      try {
        const res = await fetch(form.getAttribute('action'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) {
          if (out.fields) {
            Object.entries(out.fields).forEach(([name, msg]) => {
              const el = form.elements[name];
              if (el) setError(el, msg);
            });
          }
          throw new Error(out.error || 'Something went wrong while sending. Please try again.');
        }
        status.textContent = '';
        form.classList.add('is-done');
        const ok = form.querySelector('.success');
        if (ok) ok.focus();
        track(`${kind}-form-submit`, { page: document.body.dataset.page });
      } catch (err) {
        const offline = !navigator.onLine;
        status.textContent = offline
          ? 'You appear to be offline. Check your connection and try again.'
          : err.message || 'Something went wrong while sending. Please try again.';
        status.classList.add('is-error');
        if (window.turnstile && slot) { try { window.turnstile.reset(); if (turnstile) turnstile.token = ''; } catch (_) {} }
      } finally {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
        submit.innerHTML = label;
      }
    });
  });
})();
