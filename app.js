'use strict';

/**
 * Markitly: Confidential White-Label Creative Production Agency
 * Application Controller
 * Handles SPA routing, metadata updates, interactive studio deliverable inspector,
 * architectural service/portfolio rendering, partner review filtering, and enquiries.
 */

const $ = (sel, ctx = document) => (ctx && typeof ctx.querySelector === 'function' ? ctx.querySelector(sel) : null);
const $$ = (sel, ctx = document) => (ctx && typeof ctx.querySelectorAll === 'function' ? Array.from(ctx.querySelectorAll(sel)) : []);

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function throttle(fn, limit = 50) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= limit) {
      last = now;
      fn(...args);
    }
  };
}

/* ===== STATE ===== */
const state = {
  settings: {
    brandName: 'Markitly',
    mainTagline: 'Your Brand. Our Work. Your Success.',
    supportingTagline: 'You Handle the Clients. We Handle the Creative Work.',
    positioningStatement: 'The Creative Team Behind Your Agency.',
    ultimateMessage: 'You Build the Relationships. We Build the Creatives. Together, We Grow.',
    heroSubheadline: 'Your clients need creative work. You need a team you can trust. We work behind the scenes to handle your graphic design and video editing, while you focus on growing your business.',
    ctaHeadline: 'Stop Managing Production. Start Growing Your Agency.',
    ctaButton: "Let's Build Something Together",
    ctaDescription: 'Let Markitly operate as your behind-the-scenes production department. You focus on winning accounts and client relationships while our team executes the creative deliverables.',
    salesEmail: 'Sales@markitly.co.in',
    careerEmail: 'Career@markitly.co.in',
    phone1: '+91 6295801248',
    phone2: '+91 8609247597',
    calendlyUrl: 'https://calendly.com/markitly-agency/partner-discovery'
  },
  services: [],
  portfolio: [],
  homeFilter: 'All Work',
  pageFilter: 'All Work',
  pageSearch: ''
};

/* ===== SEO METADATA PER ROUTE (No Em-Dashes) ===== */
const ROUTE_META = {
  '/': {
    title: 'Markitly | White-Label Creative Production Agency: Your Brand. Our Work. Your Success.',
    desc: 'White-label graphic design services, white-label video editing, and creative outsourcing for agencies across Bengal and India.'
  },
  '/about': {
    title: 'About Markitly | A Creative Partner That Works Behind Your Brand',
    desc: 'Learn how Markitly operates behind the scenes as a confidential B2B white-label creative production partner for marketing and branding agencies.'
  },
  '/services': {
    title: 'Services | Creative Work. Without the Extra Work. | Markitly',
    desc: 'Explore white-label graphic design and video editing services for marketing agencies, freelancers and creative studios.'
  },
  '/services/graphic-design': {
    title: 'White-Label Graphic Design Services | Markitly',
    desc: 'Outsourced graphic design team for agencies: social media posts, ad banners, posters, brochures, pitch decks, thumbnails, and brand identity.'
  },
  '/services/video-editing': {
    title: 'White-Label Video Editing Services | Markitly',
    desc: 'White-label video editing for agencies: Instagram Reels, YouTube Shorts, promotional videos, corporate videos, podcast editing, and motion graphics.'
  },
  '/white-label-partnership': {
    title: 'Become a Partner | Creative Production Outsourcing | Markitly',
    desc: 'Dedicated creative support, bulk graphic design orders, bulk video editing, and recurring monthly white-label production partnerships.'
  },
  '/become-a-partner': {
    title: 'Become a Partner | Let\'s Grow Together | Markitly',
    desc: 'Looking for a creative team to support your agency? Work with Markitly for white-label graphic design and video editing.'
  },
  '/how-it-works': {
    title: 'How It Works | You Manage. We Create. | Markitly',
    desc: 'You get the client, send us the work, we create, and you deliver under your brand. A simple 4-step creative partnership.'
  },
  '/contact': {
    title: 'Contact Us | Let\'s Start a Conversation | Markitly',
    desc: 'Connect with Markitly at +91 6295801248 or +91 8609247597, or email Sales@markitly.co.in for white-label creative fulfillment.'
  },
  '/careers': {
    title: 'Careers | Want to Be Part of Markitly?',
    desc: 'We are interested in connecting with creative people who enjoy designing, editing videos and bringing ideas to life.'
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Markitly',
    desc: 'Privacy and confidential white-label data protection standards for Markitly B2B agency partners.'
  },
  '/terms': {
    title: 'Terms & Conditions | Markitly',
    desc: 'B2B white-label production terms, non-solicitation commitment, and intellectual property transfer guidelines.'
  }
};

/* ===== TOAST NOTIFICATIONS ===== */
function showToast(msg, isError = false) {
  const container = $('#toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 250);
  }, 3600);
}

/* ===== DATA LOADING ===== */
async function loadPublicData() {
  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const data = await res.json();
      if (data.settings) Object.assign(state.settings, data.settings);
      if (Array.isArray(data.services) && data.services.length) state.services = data.services;
      if (Array.isArray(data.portfolio) && data.portfolio.length) state.portfolio = data.portfolio;
    }
  } catch (err) {
    console.warn('Using local dataset defaults:', err);
  }
  renderAllServices();
  renderAllPortfolios();
}

/* ===== ROUTER ===== */
function normalizeRoute(path) {
  const clean = (path || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return ROUTE_META[clean] ? clean : '/';
}

function navigateTo(route, push = true) {
  let targetRoute = normalizeRoute(route);
  if (targetRoute === '/white-label-partnership' || targetRoute === '/become-a-partner') {
    navigateTo('/contact');
    return;
  }
  if (targetRoute === '/portfolio') {
    navigateTo('/services');
    return;
  }

  $$('.page-view').forEach(view => {
    const viewRoute = view.getAttribute('data-route-view');
    const isMatch = viewRoute === targetRoute || (targetRoute === '/become-a-partner' && viewRoute === '/white-label-partnership');
    view.classList.toggle('active', isMatch);
  });

  $$('.nav-link, .mobile-nav-link').forEach(link => {
    const linkRoute = link.getAttribute('data-route');
    const isServicesChild = targetRoute.startsWith('/services');
    const active = linkRoute === targetRoute || (linkRoute === '/services' && isServicesChild);
    link.classList.toggle('active', active);
  });

  const meta = ROUTE_META[targetRoute] || ROUTE_META['/'];
  document.title = meta.title;
  const metaDesc = $('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', meta.desc);

  if (push && window.location.pathname !== targetRoute) {
    window.history.pushState({ route: targetRoute }, '', targetRoute);
  }

  closeMobileMenu();
  window.scrollTo({ top: 0, behavior: 'auto' });
  setTimeout(observeReveals, 50);
}

function initRouter() {
  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-route]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigateTo(link.getAttribute('data-route'));
  });

  window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname, false);
  });

  navigateTo(window.location.pathname, false);
}

/* ===== MOBILE DRAWER & NAVBAR CONTROLLER ===== */
function closeMobileMenu() {
  const hamburger = $('#hamburgerBtn') || $('#hamburger');
  const drawer = $('#mobileDrawer');
  const overlay = $('#mobileDrawerOverlay');
  const navLinks = $('#navLinks');

  if (hamburger) {
    hamburger.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
  }
  if (drawer) drawer.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
  if (navLinks) navLinks.classList.remove('open');
  document.body.style.overflow = '';
}

function openMobileMenu() {
  const hamburger = $('#hamburgerBtn') || $('#hamburger');
  const drawer = $('#mobileDrawer');
  const overlay = $('#mobileDrawerOverlay');

  if (hamburger) {
    hamburger.classList.add('active');
    hamburger.setAttribute('aria-expanded', 'true');
  }
  if (drawer) drawer.classList.add('open');
  if (overlay) overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function initNavigation() {
  const header = $('#siteHeader') || $('header');
  const hamburger = $('#hamburgerBtn') || $('#hamburger');
  const closeBtn = $('#mobileCloseBtn');
  const overlay = $('#mobileDrawerOverlay');
  const drawer = $('#mobileDrawer');
  const progressBar = $('#progress-bar');
  const backToTop = $('#backToTop');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      const isOpen = drawer ? drawer.classList.contains('open') : false;
      if (isOpen) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMobileMenu);
  }

  if (overlay) {
    overlay.addEventListener('click', closeMobileMenu);
  }

  if (drawer) {
    drawer.addEventListener('click', e => {
      if (e.target.closest('a')) {
        closeMobileMenu();
      }
    });
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeMobileMenu();
      closePortfolioModal();
      closeMeetingModal();
    }
  });

  const onScroll = throttle(() => {
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (backToTop) backToTop.classList.toggle('visible', y > 420);

    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min((y / docHeight) * 100, 100) : 0;
      progressBar.style.width = `${pct}%`;
    }
  }, 24);

  window.addEventListener('scroll', onScroll, { passive: true });
  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
  onScroll();
}

/* ===== SCROLL REVEAL ===== */
function observeReveals() {
  const activeView = $('.page-view.active');
  if (!activeView) return;
  const targets = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale, .stagger', activeView);

  if (!('IntersectionObserver' in window)) {
    targets.forEach(t => t.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.07, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(t => observer.observe(t));
}

/* ===== HERO INTERACTIVE STUDIO INSPECTOR ===== */
window.switchStudioInspector = function(panelId, btn) {
  $$('.inspector-tab-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-selected', 'false');
  });
  if (btn) {
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
  }

  $$('.inspector-stage-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === panelId);
  });
};

/* ===== CUSTOM TECHNICAL SCHEMATIC GLYPHS (Non-Lucide) ===== */
function getCustomServiceSchematic(index) {
  const schematics = [
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="10" height="10" stroke="#00F0FF" stroke-width="1.5"/>
      <rect x="16" y="2" width="10" height="10" stroke="#FF2A85" stroke-width="1.5"/>
      <rect x="2" y="16" width="24" height="10" stroke="#00F0FF" stroke-width="1.5"/>
      <line x1="7" y1="21" x2="21" y2="21" stroke="#00FF9D" stroke-width="1.5"/>
      <circle cx="7" cy="7" r="1.5" fill="#00F0FF"/>
      <circle cx="21" cy="7" r="1.5" fill="#FF2A85"/>
    </svg>`,
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="4" width="24" height="20" stroke="#00F0FF" stroke-width="1.5"/>
      <line x1="2" y1="10" x2="26" y2="10" stroke="#00F0FF" stroke-width="1.2"/>
      <line x1="2" y1="17" x2="26" y2="17" stroke="#00F0FF" stroke-width="1.2"/>
      <line x1="13" y1="2" x2="13" y2="26" stroke="#FF2A85" stroke-width="1.8"/>
      <rect x="5" y="12" width="11" height="3" fill="#00F0FF"/>
      <rect x="10" y="19" width="12" height="3" fill="#00FF9D"/>
    </svg>`,
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" stroke="#00F0FF" stroke-width="1.5"/>
      <line x1="14" y1="2" x2="14" y2="26" stroke="#FF2A85" stroke-width="1.2" stroke-dasharray="2 2"/>
      <circle cx="14" cy="14" r="4" stroke="#00FF9D" stroke-width="1.5"/>
    </svg>`,
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M3 23 L14 4 L25 23 Z" stroke="#00F0FF" stroke-width="1.5"/>
      <circle cx="14" cy="16" r="4" stroke="#FF2A85" stroke-width="1.5"/>
      <rect x="12.5" y="2.5" width="3" height="3" fill="#00FF9D"/>
      <rect x="1.5" y="21.5" width="3" height="3" fill="#00F0FF"/>
      <rect x="23.5" y="21.5" width="3" height="3" fill="#00F0FF"/>
    </svg>`,
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M2 22 C 9 22, 9 6, 16 6 C 21 6, 22 16, 26 16" stroke="#00F0FF" stroke-width="1.8"/>
      <line x1="9" y1="6" x2="16" y2="6" stroke="#FF2A85" stroke-width="1.2"/>
      <circle cx="16" cy="6" r="2.5" fill="#FF2A85"/>
      <circle cx="2" cy="22" r="2" fill="#00FF9D"/>
      <circle cx="26" cy="16" r="2" fill="#00F0FF"/>
    </svg>`,
    `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="22" height="6" stroke="#00F0FF" stroke-width="1.5"/>
      <rect x="3" y="11" width="22" height="6" stroke="#FF2A85" stroke-width="1.5"/>
      <rect x="3" y="19" width="22" height="6" stroke="#00FF9D" stroke-width="1.5"/>
      <circle cx="7" cy="6" r="1.2" fill="#00F0FF"/>
      <circle cx="7" cy="14" r="1.2" fill="#FF2A85"/>
      <circle cx="7" cy="22" r="1.2" fill="#00FF9D"/>
    </svg>`
  ];
  return schematics[index % schematics.length];
}

/* ===== SERVICES RENDERING (2-Column Architectural Spec Matrix) ===== */
function buildServiceCardHTML(svc, idx) {
  const deliverables = (svc.deliverables || []).slice(0, 6);
  const unitCode = svc.code || `UNIT-0${idx + 1}`;
  return `
    <article class="service-card">
      <div>
        <div class="service-card-top">
          <div class="service-id-group">
            <div class="icon-box" style="margin-bottom:0;">
              ${getCustomServiceSchematic(idx)}
            </div>
            <div>
              <span class="service-unit-code">${escapeHtml(unitCode)}</span>
              <h3>${escapeHtml(svc.title)}</h3>
            </div>
          </div>
          <span class="service-tag">${escapeHtml(svc.badge || 'White-Label Spec')}</span>
        </div>
        <p>${escapeHtml(svc.shortDesc)}</p>
        <ul class="service-mini-list">
          ${deliverables.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>
      <div class="service-card-footer">
        <span class="service-turnaround">TURNAROUND SLA: ${escapeHtml(svc.turnaround || '48 hrs')}</span>
        <a href="${escapeHtml(svc.route || '/services')}" data-route="${escapeHtml(svc.route || '/services')}" class="service-detail-link">Inspect Deliverable Spec &rarr;</a>
      </div>
    </article>
  `;
}

function renderAllServices() {
  const html = state.services.map((svc, idx) => buildServiceCardHTML(svc, idx)).join('');
  ['#homeServicesGrid', '#servicesPageGrid'].forEach(sel => {
    const grid = $(sel);
    if (grid) grid.innerHTML = html;
  });
}

/* ===== CUSTOM STUDIO VISUAL PREVIEWS FOR PORTFOLIO CARDS ===== */
function buildPortfolioSchematicSVG(item) {
  const type = item.visualType || item.category;
  if (type === 'nle-timeline' || item.category === 'Video Editing') {
    return `
      <svg class="portfolio-schematic-svg" viewBox="0 0 420 130" fill="none" aria-hidden="true">
        <rect x="8" y="8" width="404" height="114" fill="#070B14" stroke="#1E2B45" stroke-width="1"/>
        <text x="18" y="24" fill="#00F0FF" font-family="IBM Plex Mono, monospace" font-size="9">TC 00:00:14:22 // 1080x1920 60FPS // REC.709</text>
        <text x="330" y="24" fill="#00FF9D" font-family="IBM Plex Mono, monospace" font-size="9">-14.0 LUFS</text>
        <!-- Track V2 Captions -->
        <text x="18" y="46" fill="#94A3B8" font-family="IBM Plex Mono, monospace" font-size="8">V3_SUB</text>
        <rect x="64" y="36" width="68" height="12" fill="rgba(252,238,10,0.22)" stroke="#FCEE0A" stroke-width="1"/>
        <rect x="138" y="36" width="92" height="12" fill="rgba(252,238,10,0.22)" stroke="#FCEE0A" stroke-width="1"/>
        <rect x="236" y="36" width="110" height="12" fill="rgba(252,238,10,0.22)" stroke="#FCEE0A" stroke-width="1"/>
        <!-- Track V1 Footage -->
        <text x="18" y="68" fill="#94A3B8" font-family="IBM Plex Mono, monospace" font-size="8">V1_RAW</text>
        <rect x="64" y="56" width="115" height="16" fill="rgba(0,240,255,0.2)" stroke="#00F0FF" stroke-width="1"/>
        <rect x="183" y="56" width="88" height="16" fill="rgba(157,78,221,0.28)" stroke="#9D4EDD" stroke-width="1"/>
        <rect x="275" y="56" width="122" height="16" fill="rgba(0,240,255,0.2)" stroke="#00F0FF" stroke-width="1"/>
        <!-- Track A1 Master Audio -->
        <text x="18" y="92" fill="#94A3B8" font-family="IBM Plex Mono, monospace" font-size="8">A1_WAV</text>
        <rect x="64" y="80" width="333" height="18" fill="rgba(0,255,157,0.1)" stroke="#00FF9D" stroke-width="1"/>
        <polyline points="70,89 82,83 90,94 102,82 114,93 128,85 142,92 158,82 174,95 190,84 208,91 225,83 244,94 262,84 282,92 300,83 320,93 340,85 360,91 385,87" stroke="#00FF9D" stroke-width="1.2" fill="none"/>
        <!-- Playhead -->
        <line x1="202" y1="12" x2="202" y2="116" stroke="#FF2A85" stroke-width="1.6"/>
        <polygon points="197,12 207,12 202,19" fill="#FF2A85"/>
      </svg>
    `;
  }
  if (type === 'motion-graph' || item.category === 'Motion Graphics') {
    return `
      <svg class="portfolio-schematic-svg" viewBox="0 0 420 130" fill="none" aria-hidden="true">
        <rect x="8" y="8" width="404" height="114" fill="#070B14" stroke="#1E2B45" stroke-width="1"/>
        <text x="18" y="24" fill="#00FF9D" font-family="IBM Plex Mono, monospace" font-size="9">AE_GRAPH_EDITOR // BEZIER_EASING // 4K_60FPS</text>
        <line x1="40" y1="102" x2="390" y2="102" stroke="#1E2B45" stroke-width="1"/>
        <line x1="40" y1="36" x2="40" y2="102" stroke="#1E2B45" stroke-width="1"/>
        <path d="M 40 100 C 130 100, 140 38, 230 38 C 300 38, 315 82, 385 42" stroke="#00F0FF" stroke-width="2" fill="none"/>
        <line x1="40" y1="100" x2="130" y2="100" stroke="#FF2A85" stroke-width="1" stroke-dasharray="3 2"/>
        <circle cx="130" cy="100" r="3.5" fill="#FF2A85"/>
        <circle cx="230" cy="38" r="4" fill="#00FF9D"/>
        <circle cx="385" cy="42" r="4" fill="#00F0FF"/>
      </svg>
    `;
  }
  if (type === 'brand-spec' || item.category === 'Branding') {
    return `
      <svg class="portfolio-schematic-svg" viewBox="0 0 420 130" fill="none" aria-hidden="true">
        <rect x="8" y="8" width="404" height="114" fill="#070B14" stroke="#1E2B45" stroke-width="1"/>
        <rect x="22" y="22" width="110" height="86" stroke="#00F0FF" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="77" cy="65" r="30" stroke="#00F0FF" stroke-width="1.5"/>
        <polygon points="77,38 102,80 52,80" stroke="#FF2A85" stroke-width="1.5" fill="rgba(255,42,133,0.12)"/>
        <rect x="152" y="22" width="72" height="38" fill="#00F0FF"/>
        <text x="158" y="74" fill="#E2E8F0" font-family="IBM Plex Mono, monospace" font-size="8">HEX #00F0FF</text>
        <rect x="234" y="22" width="72" height="38" fill="#FF2A85"/>
        <text x="240" y="74" fill="#E2E8F0" font-family="IBM Plex Mono, monospace" font-size="8">HEX #FF2A85</text>
        <rect x="316" y="22" width="78" height="38" fill="#101829" stroke="#00FF9D" stroke-width="1"/>
        <text x="322" y="74" fill="#00FF9D" font-family="IBM Plex Mono, monospace" font-size="8">CMYK 3MM BLEED</text>
        <text x="152" y="100" fill="#94A3B8" font-family="IBM Plex Mono, monospace" font-size="9">MASTER VECTOR SYSTEM // AI + EPS + SVG + PDF</text>
      </svg>
    `;
  }
  return `
    <svg class="portfolio-schematic-svg" viewBox="0 0 420 130" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="404" height="114" fill="#070B14" stroke="#1E2B45" stroke-width="1"/>
      <!-- 3 Multi-Ratio Ad Artboards -->
      <rect x="22" y="20" width="90" height="90" fill="#0C1426" stroke="#00F0FF" stroke-width="1.2"/>
      <text x="30" y="34" fill="#00F0FF" font-family="IBM Plex Mono, monospace" font-size="8">1:1 FEED</text>
      <rect x="30" y="42" width="74" height="36" fill="rgba(0,240,255,0.14)"/>
      <rect x="30" y="86" width="48" height="12" fill="#FF2A85"/>
      <rect x="128" y="20" width="74" height="90" fill="#0C1426" stroke="#9D4EDD" stroke-width="1.2"/>
      <text x="136" y="34" fill="#C084FC" font-family="IBM Plex Mono, monospace" font-size="8">4:5 PORTRAIT</text>
      <rect x="136" y="42" width="58" height="42" fill="rgba(157,78,221,0.2)"/>
      <rect x="218" y="20" width="54" height="90" fill="#0C1426" stroke="#00FF9D" stroke-width="1.2"/>
      <text x="223" y="34" fill="#00FF9D" font-family="IBM Plex Mono, monospace" font-size="8">9:16</text>
      <rect x="288" y="20" width="110" height="90" fill="#0A101E" stroke="#1E2B45" stroke-width="1"/>
      <text x="296" y="36" fill="#00F0FF" font-family="IBM Plex Mono, monospace" font-size="8">LAYER_TREE</text>
      <text x="296" y="54" fill="#E2E8F0" font-family="IBM Plex Mono, monospace" font-size="8">+ CTA_Button_Comp</text>
      <text x="296" y="70" fill="#E2E8F0" font-family="IBM Plex Mono, monospace" font-size="8">+ Headline_Grid</text>
      <text x="296" y="86" fill="#00FF9D" font-family="IBM Plex Mono, monospace" font-size="8">+ Product_Cutout</text>
      <text x="296" y="102" fill="#94A3B8" font-family="IBM Plex Mono, monospace" font-size="8">+ Safe_Zone_Guide</text>
    </svg>
  `;
}

/* ===== PORTFOLIO RENDERING & MODALS ===== */
const PORTFOLIO_CATEGORIES = ['All Work', 'Graphic Design', 'Social Media Creatives', 'Video Editing', 'Branding'];

function matchesPortfolioCategory(item, cat) {
  if (!cat || cat === 'All' || cat === 'All Work') return true;
  if (cat === 'Graphic Design') return item.category === 'Graphic Design';
  if (cat === 'Social Media Creatives') return item.category === 'Social Media' || item.category === 'Social Media Creatives';
  if (cat === 'Video Editing') return item.category === 'Video Editing' || item.category === 'Motion Graphics';
  if (cat === 'Branding') return item.category === 'Branding';
  return item.category === cat;
}

function buildPortfolioCardHTML(item) {
  const deliverables = (item.deliverables || []).slice(0, 4);
  const badgeLabel = item.isSample ? 'CONCEPT WORK' : 'UNBRANDED DELIVERABLE';
  return `
    <article class="portfolio-card" onclick="openPortfolioModal('${escapeHtml(item.id)}')" tabindex="0" role="button" aria-label="Inspect ${escapeHtml(item.title)}">
      <div class="portfolio-thumb">
        <div class="portfolio-thumb-top">
          <span class="portfolio-cat-pill">${escapeHtml(item.category)}</span>
          <span class="sample-badge">${escapeHtml(badgeLabel)}</span>
        </div>
        ${buildPortfolioSchematicSVG(item)}
        <div class="portfolio-thumb-mockup">SPEC: ${escapeHtml(item.format || 'White-Label Deliverable')}</div>
      </div>
      <div class="portfolio-body">
        <div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.summary)}</p>
          <div class="portfolio-tags">
            ${deliverables.map(d => `<span class="portfolio-tag">${escapeHtml(d)}</span>`).join('')}
          </div>
        </div>
        <div class="portfolio-meta">
          <span>SLA: ${escapeHtml(item.turnaround || '48 Hours')}</span>
          <span>OPEN DELIVERABLE SHEET &rarr;</span>
        </div>
      </div>
    </article>
  `;
}

function renderFilterButtons(containerSel, activeCat, onSelect) {
  const wrap = $(containerSel);
  if (!wrap) return;
  wrap.innerHTML = PORTFOLIO_CATEGORIES.map(cat => `
    <button type="button" class="filter-btn ${cat === activeCat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
  `).join('');

  $$('.filter-btn', wrap).forEach(btn => {
    btn.addEventListener('click', () => onSelect(btn.getAttribute('data-cat')));
  });
}

function renderAllPortfolios() {
  renderFilterButtons('#homePortfolioFilters, .portfolio-filter-bar', state.homeFilter, cat => {
    state.homeFilter = cat;
    renderAllPortfolios();
  });

  const homeGrid = $('#homePortfolioGrid');
  if (homeGrid) {
    const items = state.portfolio.filter(p => matchesPortfolioCategory(p, state.homeFilter));
    homeGrid.innerHTML = items.length
      ? items.slice(0, 6).map(buildPortfolioCardHTML).join('')
      : '<p style="color:var(--text-3); grid-column:1/-1; text-align:center; padding:32px 0;">No projects in this category yet.</p>';
  }

  renderFilterButtons('#pagePortfolioFilters', state.pageFilter, cat => {
    state.pageFilter = cat;
    renderAllPortfolios();
  });

  const pageGrid = $('#pagePortfolioGrid, #portfolioPageGrid');
  if (pageGrid) {
    const q = state.pageSearch.toLowerCase();
    const items = state.portfolio.filter(p => {
      const catMatch = matchesPortfolioCategory(p, state.pageFilter);
      const searchMatch = !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.format || '').toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
    pageGrid.innerHTML = items.length
      ? items.map(buildPortfolioCardHTML).join('')
      : '<p style="color:var(--text-3); grid-column:1/-1; text-align:center; padding:40px 0;">No matching projects found.</p>';
  }

  const gdGrid = $('#gdPortfolioGrid');
  if (gdGrid) {
    const gdItems = state.portfolio.filter(p => ['Graphic Design', 'Social Media', 'Branding'].includes(p.category)).slice(0, 4);
    gdGrid.innerHTML = gdItems.map(buildPortfolioCardHTML).join('');
  }

  const veGrid = $('#vePortfolioGrid');
  if (veGrid) {
    const veItems = state.portfolio.filter(p => ['Video Editing', 'Motion Graphics'].includes(p.category)).slice(0, 4);
    veGrid.innerHTML = veItems.map(buildPortfolioCardHTML).join('');
  }
}

window.openPortfolioModal = function(id) {
  const item = state.portfolio.find(p => p.id === id);
  const modal = $('#portfolioModal');
  if (!item || !modal) return;

  const banner = $('#modalBanner');
  banner.style.background = '#070B14';

  banner.innerHTML = `
    <div style="display:flex; gap:10px; align-items:center; justify-content:space-between;">
      <span class="portfolio-cat-pill">${escapeHtml(item.category)}</span>
      <span class="sample-badge">SPEC SHEET</span>
    </div>
    ${buildPortfolioSchematicSVG(item)}
    <div style="font-family:var(--font-mono); font-size:0.78rem; color:#00F0FF;">
      FORMAT: ${escapeHtml(item.format || 'White-Label Delivery')} &nbsp;//&nbsp; SLA: ${escapeHtml(item.turnaround || '48 Hours')}
    </div>
  `;

  $('#modalTitle').textContent = item.title;
  $('#modalSummary').textContent = item.summary;
  $('#modalDeliverables').innerHTML = (item.deliverables || []).map(d => `<li>${escapeHtml(d)}</li>`).join('');

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
};

window.closePortfolioModal = function() {
  const modal = $('#portfolioModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
};

window.openMeetingModal = function() {
  const modal = $('#meetingModal');
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
};

window.closeMeetingModal = function() {
  const modal = $('#meetingModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
};

/* ===== REVIEW FILTERING & SMOOTH JUMP ===== */
window.filterReviews = function(region, btn) {
  $$('.testimonial-filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  const cards = $$('.testimonial-card');
  cards.forEach(card => {
    const cardRegion = card.getAttribute('data-region');
    if (region === 'all' || cardRegion === region) {
      card.style.display = 'flex';
      card.style.animation = 'fadeInUp 0.3s ease both';
    } else {
      card.style.display = 'none';
    }
  });
};

window.scrollToFeatures = function(e) {
  if (e) e.preventDefault();
  closeMobileMenu();
  $$('.nav-link, .mobile-nav-pill').forEach(l => l.classList.remove('active'));
  $$('.nav-link[href="#features"], .mobile-nav-pill[href="#features"]').forEach(l => l.classList.add('active'));
  if (window.location.pathname !== '/') {
    navigateTo('/', false);
  }
  setTimeout(() => {
    const el = document.getElementById('features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 100);
};

window.scrollToReviews = function(e) {
  if (e) e.preventDefault();
  closeMobileMenu();
  $$('.nav-link, .mobile-nav-pill').forEach(l => l.classList.remove('active'));
  $$('.nav-link[href="#reviews"], .mobile-nav-pill[href="#reviews"]').forEach(l => l.classList.add('active'));
  if (window.location.pathname !== '/') {
    navigateTo('/', false);
  }
  setTimeout(() => {
    const el = document.getElementById('reviews');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 100);
};

/* ===== FAQ ACCORDION ===== */
window.toggleFaq = function(btn) {
  const item = btn.closest('.faq-item');
  if (!item) return;
  const wasOpen = item.classList.contains('open');
  $$('.faq-item').forEach(el => el.classList.remove('open'));
  if (!wasOpen) item.classList.add('open');
};

/* ===== PARTNERSHIP ENQUIRY FORM ===== */
function initEnquiryForm() {
  const form = $('#partnerEnquiryForm');
  const searchInput = $('#portfolioSearch');

  if (searchInput) {
    searchInput.addEventListener('input', e => {
      state.pageSearch = e.target.value;
      renderAllPortfolios();
    });
  }

  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const submitBtn = $('#enquirySubmitBtn');
    const selectedServices = $$('input[name="services"]:checked', form).map(cb => cb.value);

    const payload = {
      website_url: $('#website_url')?.value || '',
      fullName: $('#eqFullName')?.value.trim() || '',
      agencyName: $('#eqAgencyName')?.value.trim() || '',
      email: $('#eqEmail')?.value.trim() || '',
      phone: $('#eqPhone')?.value.trim() || '',
      country: $('#eqCountry')?.value.trim() || '',
      monthlyVolume: $('#eqVolume')?.value || '',
      services: selectedServices,
      details: $('#eqDetails')?.value.trim() || ''
    };

    if (!payload.fullName || !payload.agencyName || !payload.email || !payload.phone || !payload.country || !payload.monthlyVolume || !payload.details) {
      showToast('Please complete all required partnership fields.', true);
      return;
    }

    if (selectedServices.length === 0) {
      showToast('Please select at least one service required.', true);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting Partnership Enquiry...';

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Submission failed');

      form.style.display = 'none';
      const conf = $('#enquiryConfirmation');
      $('#enquiryConfirmationMsg').innerHTML = `
        Thank you, <strong>${escapeHtml(payload.fullName)}</strong>. Your white-label enquiry for <strong>${escapeHtml(payload.agencyName)}</strong> has been logged and routed to <strong>Sales@markitly.co.in</strong>. Our production coordinator will respond within 24 hours.
      `;

      const mailSubject = encodeURIComponent(`White-Label Partnership Enquiry: ${payload.agencyName}`);
      const mailBody = encodeURIComponent(
        `Full Name: ${payload.fullName}\nAgency: ${payload.agencyName}\nLocation: ${payload.country}\nPhone: ${payload.phone}\nServices: ${payload.services.join(', ')}\nMonthly Volume: ${payload.monthlyVolume}\n\nDetails:\n${payload.details}`
      );
      $('#mailtoDispatchBtn').setAttribute('href', `mailto:Sales@markitly.co.in?subject=${mailSubject}&body=${mailBody}`);
      conf.classList.add('show');
      showToast('Partnership enquiry submitted.');
    } catch (err) {
      showToast(err.message || 'Could not submit enquiry', true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Partnership Enquiry';
    }
  });

  const contactForm = $('#contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const payload = {
        fullName: $('#cName')?.value.trim() || '',
        agencyName: 'Direct Contact Enquiry',
        email: $('#cEmail')?.value.trim() || '',
        phone: $('#cPhone')?.value.trim() || '',
        services: ['Direct Contact Enquiry'],
        details: $('#cMessage')?.value.trim() || ''
      };

      if (!payload.fullName || !payload.email || !payload.details) {
        showToast('Please fill in your name, email and message.', true);
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Sending Message...'; }

      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Submission failed');
        contactForm.reset();
        showToast('Thank you! Your message has been sent to our team.');
      } catch (err) {
        showToast(err.message || 'Could not send message', true);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Send Message →'; }
      }
    });
  }
}

window.resetEnquiryForm = function() {
  const form = $('#partnerEnquiryForm');
  const conf = $('#enquiryConfirmation');
  if (form) {
    form.reset();
    form.style.display = 'block';
  }
  if (conf) conf.classList.remove('show');
};

/* ===== 3D TILT MICRO-INTERACTION ===== */
function initInteractiveTilt() {
  const card = $('.studio-inspector-console');
  if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerWidth < 1024) return;

  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -3;
    const rotateY = ((x - centerX) / centerX) * 3;
    card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
}

/* ===== BOOTSTRAP ===== */
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initRouter();
  initEnquiryForm();
  loadPublicData();
  observeReveals();
  initInteractiveTilt();
});
