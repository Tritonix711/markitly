(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Privacy-safe analytics (never reads form contents) ---------- */
  function track(name, props) {
    try {
      if (typeof window.plausible === 'function') window.plausible(name, props ? { props } : undefined);
      if (typeof window.gtag === 'function') window.gtag('event', name, props || {});
    } catch (_) {
      /* analytics must never interfere with UX */
    }
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track]');
    if (!el) return;
    const props = { page: document.body.dataset.page };
    if (el.dataset.service) props.service = el.dataset.service;
    track(el.dataset.track, props);
  });

  if (document.body.dataset.page === 'services') {
    track('service-page-view', { page: 'services' });
  }

  /* ---------- Sticky header elevation + scroll-driven progress fallback ---------- */
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress');
  const needsJsScrollTimeline = !window.CSS?.supports?.('animation-timeline', 'scroll()');

  const updateScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 18);
    if (progressBar && needsJsScrollTimeline) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? Math.min(1, Math.max(0, y / scrollable)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  if (needsJsScrollTimeline) window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  /* ---------- Scroll-Driven Reveal Fallback (only when view() timeline unsupported) ---------- */
  const supportsViewTimeline = window.CSS?.supports?.('(animation-timeline: view()) and (animation-range: entry)');
  if (!supportsViewTimeline) {
    const reveals = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add('is-in');
              io.unobserve(en.target);
            }
          }),
        { rootMargin: '0px 0px 80px 0px', threshold: 0.01 }
      );
      reveals.forEach((el) => io.observe(el));
    }
  }

  /* ---------- Top-Layer <dialog> Exit Transition & Light-Dismiss Helpers ---------- */
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit() && !reduceMotion) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 450))
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function wireDialogDismiss(dialog) {
    if (!dialog) return;
    dialog.addEventListener('cancel', (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeTopLayer(dialog);
      }
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) closeTopLayer(dialog);
      });
    }
  }

  /* ---------- Desktop Services Dropdown (Click + Keyboard + Hover) ---------- */
  document.querySelectorAll('[data-nav-dropdown]').forEach((item) => {
    const btn = item.querySelector('.nav-drop-btn');
    const menu = item.querySelector('.nav-dropdown');
    if (!btn || !menu) return;

    const setOpen = (open) => {
      item.dataset.open = open ? 'true' : 'false';
      btn.setAttribute('aria-expanded', String(open));
    };

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(item.dataset.open !== 'true');
    });

    item.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (item.dataset.open === 'true' || item.contains(document.activeElement))) {
        setOpen(false);
        btn.focus();
      }
    });

    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', (e) => {
      if (!item.contains(e.target)) setOpen(false);
    });
  });

  /* ---------- Mobile Navigation <dialog> Drawer ---------- */
  const menuOpenBtn = document.getElementById('menu-open-btn');
  const menuCloseBtn = document.getElementById('menu-close-btn');
  const navDialog = document.getElementById('nav-dialog');

  if (menuOpenBtn && navDialog) {
    wireDialogDismiss(navDialog);

    menuOpenBtn.addEventListener('click', () => {
      if (!navDialog.open) {
        navDialog.showModal();
        menuOpenBtn.setAttribute('aria-expanded', 'true');
      }
    });

    if (menuCloseBtn) {
      menuCloseBtn.addEventListener('click', () => closeTopLayer(navDialog));
    }

    navDialog.addEventListener('close', () => {
      menuOpenBtn.setAttribute('aria-expanded', 'false');
      navDialog.returnValue = '';
    });

    navDialog.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeTopLayer(navDialog);
    });

    window.matchMedia('(min-width: 1121px)').addEventListener('change', (m) => {
      if (m.matches && navDialog.open) navDialog.close();
    });
  }

  /* ---------- Accessible Tabbed Controllers (Selection Follows Focus + beforematch) ---------- */
  function setupTabs({ root, tabAttr, panelAttr }) {
    if (!root) return;
    const tabs = [...root.querySelectorAll(`[${tabAttr}]`)];
    const panels = [...root.querySelectorAll(`[${panelAttr}]`)];
    if (!tabs.length || !panels.length) return;

    const hasFocusGroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');

    const activate = (id, scrollTab = true) => {
      tabs.forEach((tab) => {
        const selected = tab.getAttribute(tabAttr) === id;
        tab.setAttribute('aria-selected', String(selected));
        tab.toggleAttribute('focusgroupstart', selected);
        if (!hasFocusGroup) {
          tab.tabIndex = selected ? 0 : -1;
        }
        if (selected && scrollTab) {
          try {
            tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
          } catch (_) {
            /* older scrollIntoView options fallback */
          }
        }
      });

      panels.forEach((panel) => {
        const active = panel.getAttribute(panelAttr) === id;
        panel.hidden = !active;
      });
    };

    if (!hasFocusGroup) {
      tabs.forEach((tab) => {
        tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      });
    }

    tabs.forEach((tab) => {
      const id = tab.getAttribute(tabAttr);
      tab.addEventListener('click', () => activate(id));
      tab.addEventListener('focus', () => {
        if (tab.getAttribute('aria-selected') !== 'true') activate(id);
      });

      if (!hasFocusGroup) {
        tab.addEventListener('keydown', (e) => {
          const idx = tabs.indexOf(tab);
          let nextIdx = -1;
          if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabs.length - 1;
          if (nextIdx < 0) return;
          e.preventDefault();
          tabs[nextIdx].focus();
        });
      }
    });

    root.addEventListener('beforematch', (e) => {
      const matchedPanel = e.target.closest(`[${panelAttr}]`);
      if (matchedPanel) {
        activate(matchedPanel.getAttribute(panelAttr), true);
      }
    });
  }

  setupTabs({
    root: document.querySelector('[data-hero-showcase]'),
    tabAttr: 'data-hero-tab',
    panelAttr: 'data-hero-panel'
  });

  setupTabs({
    root: document.querySelector('[data-divisions]'),
    tabAttr: 'data-div-tab',
    panelAttr: 'data-div-panel'
  });

  /* ---------- Concept / Work Showcase Modal <dialog> (With Playable Video Support) ---------- */
  const dataEl = document.getElementById('concepts-data');
  const caseDialog = document.getElementById('case-dialog');

  function makeVideoIframe(videoId, title) {
    const iframe = document.createElement('iframe');
    iframe.src = `https://drive.google.com/file/d/${encodeURIComponent(videoId)}/preview`;
    iframe.title = `${title} video player`;
    iframe.allow = 'autoplay; fullscreen';
    iframe.allowFullscreen = true;
    iframe.loading = 'eager';
    return iframe;
  }

  if (dataEl && caseDialog) {
    wireDialogDismiss(caseDialog);
    const concepts = JSON.parse(dataEl.textContent || '[]');
    const byId = Object.fromEntries(concepts.map((c) => [c.id, c]));
    const dialogImg = document.getElementById('dialog-img');
    const dialogVideoSlot = document.getElementById('dialog-video-slot');
    const dialogPlayBtn = document.getElementById('dialog-play-btn');
    let activeCase = null;

    const resetDialogVideo = () => {
      if (dialogVideoSlot) {
        dialogVideoSlot.replaceChildren();
        dialogVideoSlot.hidden = true;
      }
      if (dialogImg) dialogImg.hidden = false;
    };

    if (dialogPlayBtn && dialogVideoSlot) {
      dialogPlayBtn.addEventListener('click', () => {
        if (!activeCase?.videoId) return;
        dialogVideoSlot.replaceChildren(makeVideoIframe(activeCase.videoId, activeCase.title));
        dialogVideoSlot.hidden = false;
        dialogPlayBtn.hidden = true;
        if (dialogImg) dialogImg.hidden = true;
        track('showcase-video-play', { service: activeCase.serviceId });
      });
    }

    const openCase = (id) => {
      const c = byId[id];
      if (!c) return;
      activeCase = c;
      resetDialogVideo();

      document.getElementById('dialog-kicker').textContent = `Specialist Showcase · ${c.serviceName}`;
      dialogImg.src = c.image;
      dialogImg.alt = c.imageAlt;
      if (dialogPlayBtn) dialogPlayBtn.hidden = !c.videoId;

      document.getElementById('dialog-title').textContent = c.title;
      document.getElementById('dialog-summary').textContent = c.shortSummary;
      document.getElementById('dialog-problem').textContent = c.problem;

      const delList = document.getElementById('dialog-deliverables');
      delList.replaceChildren(
        ...c.deliverables.map((d) => {
          const li = document.createElement('li');
          li.textContent = d;
          return li;
        })
      );

      const toolList = document.getElementById('dialog-tools');
      toolList.replaceChildren(
        ...c.tools.map((t) => {
          const li = document.createElement('li');
          li.textContent = t;
          return li;
        })
      );

      document.getElementById('dialog-cta').href = `/for-businesses?service=${c.serviceId}#project-form`;
      document.getElementById('dialog-service-link').href = `/services#${c.serviceId}`;

      if (!caseDialog.open) caseDialog.showModal();
      track('concept-study-open', { service: c.serviceId });
    };

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-case]');
      if (btn) openCase(btn.dataset.openCase);
    });

    caseDialog.querySelector('form[method="dialog"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      closeTopLayer(caseDialog);
    });

    caseDialog.addEventListener('close', () => {
      resetDialogVideo();
      activeCase = null;
      caseDialog.returnValue = '';
    });
  }

  /* ---------- Featured Widescreen Film Screening Theater ---------- */
  const reelDataEl = document.getElementById('showreel-data');
  const reelTheater = document.querySelector('[data-reel-theater]');
  if (reelDataEl && reelTheater) {
    const films = JSON.parse(reelDataEl.textContent || '[]');
    const byId = Object.fromEntries(films.map((f) => [f.id, f]));
    const poster = document.getElementById('reel-poster');
    const playBtn = document.getElementById('reel-play-btn');
    const slot = document.getElementById('reel-embed-slot');
    const titleEl = document.getElementById('reel-active-title');
    const toolsEl = document.getElementById('reel-active-tools');
    const summaryEl = document.getElementById('reel-active-summary');
    const chapterBtns = [...reelTheater.querySelectorAll('[data-reel-select]')];
    let currentFilm = films[0];

    const startPlayback = (film) => {
      if (!film?.videoId || !slot) return;
      slot.replaceChildren(makeVideoIframe(film.videoId, film.title));
      slot.hidden = false;
      if (poster) poster.hidden = true;
      if (playBtn) playBtn.hidden = true;
      track('featured-film-play', { service: 'video-editing' });
    };

    const selectFilm = (id, autoPlay = false) => {
      const film = byId[id];
      if (!film) return;
      currentFilm = film;
      chapterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.reelSelect === id)));
      if (titleEl) titleEl.textContent = film.title;
      if (toolsEl) toolsEl.textContent = film.tools;
      if (summaryEl) summaryEl.textContent = film.summary;
      if (poster) {
        poster.src = film.poster;
        poster.alt = film.alt;
      }
      if (autoPlay) {
        startPlayback(film);
      } else if (slot) {
        slot.replaceChildren();
        slot.hidden = true;
        if (poster) poster.hidden = false;
        if (playBtn) playBtn.hidden = false;
      }
    };

    playBtn?.addEventListener('click', () => startPlayback(currentFilm));
    chapterBtns.forEach((btn) => {
      btn.addEventListener('click', () => selectFilm(btn.dataset.reelSelect, true));
    });
  }

  /* ---------- Homepage Freelancer Work Gallery Filter ---------- */
  const workGallery = document.querySelector('[data-work-gallery]');
  if (workGallery) {
    const workBtns = [...workGallery.querySelectorAll('[data-work-filter]')];
    const workCards = [...workGallery.querySelectorAll('[data-work-category]')];
    workBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.workFilter;
        workBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        workCards.forEach((card) => {
          card.hidden = cat !== 'all' && card.dataset.workCategory !== cat;
        });
      });
    });
  }

  /* ---------- Services Directory Live Filter, Search & Scroll-Spy ---------- */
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
          t.setAttribute('aria-pressed', String(t === tab));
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
          t.setAttribute('aria-pressed', String(t.dataset.filterDiv === 'all'));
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

  /* ---------- Interactive Capability Cells & Quick Service Chips ---------- */
  const serviceSelect = document.querySelector('select[name="service"]');
  const serviceChips = [...document.querySelectorAll('[data-chip-service]')];
  const syncServiceChips = () => {
    if (!serviceSelect) return;
    serviceChips.forEach((c) => {
      const active = c.dataset.chipService === serviceSelect.value;
      c.classList.toggle('is-selected', active);
      c.setAttribute('aria-pressed', String(active));
    });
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

  /* ---------- Passive Character Meters ---------- */
  document.querySelectorAll('[data-meter-for]').forEach((meter) => {
    const field = document.getElementById(meter.dataset.meterFor);
    if (!field) return;
    const min = parseInt(field.getAttribute('minlength') || '0', 10);
    const update = () => {
      const len = field.value.trim().length;
      if (!len) {
        meter.textContent = `Min ${min} chars`;
        meter.classList.remove('is-ready');
      } else if (len < min) {
        meter.textContent = `${len} / ${min} min`;
        meter.classList.remove('is-ready');
      } else {
        meter.textContent = `${len} chars · Ready`;
        meter.classList.add('is-ready');
      }
    };
    field.addEventListener('input', update);
  });

  /* ---------- Accessible Forms (Blur Validation + Live Announcer + /api/enquiry) ---------- */
  const MESSAGES = {
    required: 'This field is required.',
    servicesNeeded: 'Select at least one service category to outsource.',
    email: 'Enter a valid email address, for example name@company.com.',
    phone: 'Enter a valid phone number with 7 to 15 digits.',
    url: 'Enter a valid website link, for example https://yourcompany.com.',
    min: (n) => `Please write at least ${n} characters.`
  };

  const errorAnnouncer = document.createElement('div');
  errorAnnouncer.setAttribute('aria-live', 'polite');
  errorAnnouncer.className = 'visually-hidden';
  document.body.append(errorAnnouncer);
  let announceTimer;

  function announceFormError(labelText, message) {
    if (!message) return;
    clearTimeout(announceTimer);
    errorAnnouncer.textContent = '';
    announceTimer = setTimeout(() => {
      errorAnnouncer.textContent = labelText ? `${labelText}: ${message}` : message;
    }, 350);
  }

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
      } catch (_) {
        return MESSAGES.url;
      }
    }
    const min = parseInt(input.getAttribute('minlength') || '0', 10);
    if (min && value.length < min) return MESSAGES.min(min);
    return '';
  }

  function setError(input, message, announce = false) {
    const field = input.closest('.field');
    const err = field && field.querySelector('.error');
    if (!field || !err) return;
    field.classList.toggle('has-error', Boolean(message));
    err.textContent = message;
    const errId = input.dataset.error || err.id;
    const existingIds = (input.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errId);

    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (errId) {
        existingIds.push(errId);
        input.setAttribute('aria-describedby', existingIds.join(' '));
      }
      if (announce) {
        const label = input.labels?.[0]?.textContent?.replace('*', '').trim() || '';
        announceFormError(label, message);
      }
    } else {
      input.setAttribute('aria-invalid', 'false');
      if (existingIds.length) input.setAttribute('aria-describedby', existingIds.join(' '));
      else input.removeAttribute('aria-describedby');
    }
  }

  function setCheckboxGroupError(groupEl, message, announce = false) {
    const err = groupEl.querySelector('.error');
    if (!err) return;
    groupEl.classList.toggle('has-error', Boolean(message));
    err.textContent = message;
    const boxes = [...groupEl.querySelectorAll('input[type="checkbox"]')];
    const errId = groupEl.dataset.error || err.id;
    boxes.forEach((box) => {
      box.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (message && errId) box.setAttribute('aria-describedby', errId);
      else box.removeAttribute('aria-describedby');
    });
    if (message && announce) {
      const legend = groupEl.querySelector('legend')?.textContent?.replace('*', '').trim() || '';
      announceFormError(legend, message);
    }
  }

  function validateCheckboxGroup(groupEl) {
    const checked = groupEl.querySelectorAll('input[type="checkbox"]:checked').length;
    return checked > 0 ? '' : MESSAGES.servicesNeeded;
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
    const btnText = submit?.querySelector('.btn-text');
    const startedAt = form.querySelector('[name="startedAt"]');
    const slot = form.querySelector('.turnstile-slot');
    const siteKey = document.body.dataset.turnstile;
    let turnstile = null;
    let started = false;

    const preset = new URLSearchParams(window.location.search).get('service');
    const svc = form.querySelector('select[name="service"]');
    if (preset && svc && [...svc.options].some((o) => o.value === preset)) {
      svc.value = preset;
      syncServiceChips();
    }

    const markStarted = () => {
      if (started) return;
      started = true;
      startedAt.value = String(Date.now());
      if (siteKey && slot) {
        loadTurnstile(siteKey, slot).then((s) => { turnstile = s; });
      }
    };
    form.addEventListener('focusin', markStarted, { once: true });
    form.addEventListener('input', markStarted, { once: true });

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type === 'hidden' || el.closest('.hp')) return;
      el.setAttribute('aria-invalid', 'false');
      if (el.type === 'checkbox') return;
      el.addEventListener('blur', () => {
        if (el.value || el.closest('.field')?.classList.contains('has-error')) {
          setError(el, validateField(el), true);
        }
      });
      el.addEventListener('input', () => {
        if (el.closest('.field')?.classList.contains('has-error')) {
          setError(el, validateField(el), false);
        }
      });
      el.addEventListener('change', () => {
        if (el.closest('.field')?.classList.contains('has-error')) {
          setError(el, validateField(el), false);
        }
      });
    });

    const checkboxGroups = [...form.querySelectorAll('[data-checkbox-group]')];
    checkboxGroups.forEach((group) => {
      group.addEventListener('change', () => {
        if (group.classList.contains('has-error')) {
          setCheckboxGroupError(group, validateCheckboxGroup(group), false);
        }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';
      status.classList.remove('is-error');

      let firstInvalid = null;
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type === 'hidden' || el.type === 'checkbox' || el.closest('.hp')) return;
        const msg = validateField(el);
        setError(el, msg, false);
        if (msg && !firstInvalid) firstInvalid = el;
      });

      checkboxGroups.forEach((group) => {
        const msg = validateCheckboxGroup(group);
        setCheckboxGroupError(group, msg, false);
        if (msg && !firstInvalid) {
          firstInvalid = group.querySelector('input[type="checkbox"]');
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        status.textContent = 'Please correct the highlighted fields above.';
        status.classList.add('is-error');
        return;
      }

      if (siteKey && (!turnstile || !turnstile.token)) {
        status.textContent = 'Please complete the spam check before submitting.';
        status.classList.add('is-error');
        return;
      }

      // Silent honeypot spam guard
      const honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value.trim()) {
        form.reset();
        form.classList.add('is-done');
        return;
      }

      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      checkboxGroups.forEach((group) => {
        const name = group.dataset.checkboxGroup;
        if (name) payload[name] = fd.getAll(name).join(', ');
      });
      payload.type = kind;
      if (turnstile && turnstile.token) payload.turnstileToken = turnstile.token;

      // Normalize optional URL schemes before sending
      for (const urlKey of ['portfolioUrl', 'agencyWebsite']) {
        const rawUrl = String(payload[urlKey] || '').trim();
        if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
          payload[urlKey] = `https://${rawUrl}`;
        }
      }

      const originalText = btnText ? btnText.textContent : submit.textContent;
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      if (btnText) btnText.textContent = 'Sending...';
      else submit.textContent = 'Sending...';

      try {
        const signal = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(15000) : undefined;
        const res = await fetch(form.getAttribute('action') || '/api/enquiry', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload),
          signal
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || out.ok === false) {
          if (out.fields) {
            for (const [k, errText] of Object.entries(out.fields)) {
              const group = form.querySelector(`[data-checkbox-group="${k}"]`);
              if (group) {
                setCheckboxGroupError(group, errText, false);
              } else {
                const el = form.querySelector(`[name="${k}"]`);
                if (el) setError(el, errText, false);
              }
            }
          }
          throw new Error(out.error || 'Something went wrong while sending. Please try again.');
        }
        if (out.clientRelay === 'web3forms' && out.web3Payload) {
          const w3 = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify(out.web3Payload),
            signal
          });
          const w3Out = await w3.json().catch(() => ({}));
          if (!w3.ok || w3Out.success === false) {
            throw new Error(w3Out.message || 'We could not send your details right now. Please email sales@markitly.co.in.');
          }
        }
        status.textContent = '';
        form.reset();
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          if (el.type !== 'hidden' && !el.closest('.hp')) el.setAttribute('aria-invalid', 'false');
        });
        syncServiceChips();
        form.classList.add('is-done');
        const ok = form.querySelector('.success');
        if (ok) ok.focus();
        track(`${kind}-form-submit`, { page: document.body.dataset.page });
      } catch (err) {
        const offline = !navigator.onLine;
        const timedOut = err instanceof DOMException && err.name === 'TimeoutError';
        status.textContent = offline
          ? 'You appear to be offline. Check your connection and try again.'
          : timedOut
            ? 'The request timed out. Please try again in a moment.'
            : err.message || 'Something went wrong while sending. Please try again.';
        status.classList.add('is-error');
      } finally {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
        if (btnText) btnText.textContent = originalText;
        else submit.textContent = originalText;
      }
    });
  });
})();
