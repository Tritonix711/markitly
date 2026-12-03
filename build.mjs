// Markitly static site & GEO/SEO builder. Zero external dependencies.
// Usage: node build.mjs -> writes ./dist (HTML, assets, sitemap.xml, robots.txt, llms.txt, llms-full.txt)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const read = (p) => fs.readFileSync(p, 'utf8');
const config = JSON.parse(read(path.join(ROOT, 'site.config.json')));
const catalog = JSON.parse(read(path.join(SRC, 'data', 'services.json')));
const concepts = JSON.parse(read(path.join(SRC, 'data', 'concepts.json')));
const layout = read(path.join(SRC, 'layout.html'));
const partial = (name) => read(path.join(SRC, 'partials', `${name}.html`));

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* ---------- Navigation ---------- */
const NAV = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'services', label: 'Services', href: '/services', hasDropdown: true },
  { id: 'industries', label: 'Industries', href: '/#industries' },
  { id: 'partnerships', label: 'Agency Partnerships', href: '/#agency-partnerships' },
  { id: 'about', label: 'About Us', href: '/about' },
  { id: 'contact', label: 'Contact', href: '/contact' }
];

const chevronDown =
  '<svg class="nav-chevron" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false"><path d="M2.25 4.25L6 8l3.75-3.75" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function serviceSubmenuLinks() {
  return catalog.divisions
    .map(
      (d) =>
        `<li><a href="/services#${d.id}"><span class="nav-sub-title">${esc(d.name)}</span><span class="nav-sub-pillar mono">${esc(d.pillar)}</span></a></li>`
    )
    .join('\n              ');
}

function desktopNavHtml(active) {
  return NAV.map((n) => {
    const current = n.id === active ? ' aria-current="page"' : '';
    if (!n.hasDropdown) {
      return `<li><a href="${n.href}"${current}>${esc(n.label)}</a></li>`;
    }
    return `<li class="nav-item--dropdown" data-nav-dropdown>
            <div class="nav-drop-trigger">
              <a href="${n.href}"${current}>${esc(n.label)}</a>
              <button type="button" class="nav-drop-btn" aria-expanded="false" aria-controls="nav-services-menu" aria-label="Show Services categories">
                ${chevronDown}
              </button>
            </div>
            <ul class="nav-dropdown" id="nav-services-menu" role="list">
              ${serviceSubmenuLinks()}
              <li class="nav-dropdown-all"><a href="/services">View all ${catalog.divisions.reduce((sum, d) => sum + d.services.length, 0)} capabilities</a></li>
            </ul>
          </li>`;
  }).join('\n          ');
}

function mobileNavHtml(active) {
  return NAV.map((n) => {
    const current = n.id === active ? ' aria-current="page"' : '';
    if (!n.hasDropdown) {
      return `<li><a href="${n.href}"${current}>${esc(n.label)}</a></li>`;
    }
    const sub = catalog.divisions
      .map((d) => `<li><a href="/services#${d.id}">${esc(d.name)}</a></li>`)
      .join('\n              ');
    return `<li class="mobile-nav-group">
            <a href="${n.href}"${current}>${esc(n.label)}</a>
            <ul class="mobile-subnav" role="list" aria-label="Service categories">
              ${sub}
            </ul>
          </li>`;
  }).join('\n          ');
}

function footerNavHtml() {
  return NAV.map((n) => `<li><a href="${n.href}">${esc(n.label)}</a></li>`).join('\n          ');
}

/* ---------- Custom Architectural SVG Symbols ---------- */
const arrow =
  '<svg class="arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3.5 10h12.5M10.5 4.5L16 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const arrowSm =
  '<svg class="arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M2.5 8h10.5M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const arrowDiag =
  '<svg class="arrow-diag" viewBox="0 0 18 18" width="15" height="15" aria-hidden="true" focusable="false"><path d="M4.5 13.5L13.5 4.5M6.5 4.5h7v7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const icons = {
  'web-software':
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="25" height="17.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10.5h25M11.5 27h9M16 22.5V27" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9 15.5l3 2.5-3 2.5M15 20h6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'creative-media':
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="20.5" cy="19.5" r="7.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="13.5" r="2.2" fill="currentColor"/></svg>',
  'digital-marketing':
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><path d="M5 23.5h22M7.5 19.5l5.5-5.5 4.5 3.5L24.5 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 9h4.5v4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'business-support':
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="4" y="4.5" width="24" height="23" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 11.5h24M12.5 11.5v16M4 19.5h24" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="15.5" y="14" width="9" height="2.6" rx="1" fill="currentColor"/></svg>',
  'data-research':
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><ellipse cx="16" cy="8" rx="9.5" ry="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6.5 8v15.5c0 1.93 4.25 3.5 9.5 3.5s9.5-1.57 9.5-3.5V8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6.5 15.8c0 1.93 4.25 3.5 9.5 3.5s9.5-1.57 9.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  contact:
    '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="14" cy="14" r="3.2" fill="currentColor"/><path d="M14 2v3M14 23v3M2 14h3M23 14h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  match:
    '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="8.5" height="8.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="16" y="16" width="8.5" height="8.5" rx="2" fill="currentColor"/><path d="M12 7.8h8.2V16M16 20.2H7.8V12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  review:
    '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false"><rect x="4.5" y="3.5" width="19" height="21" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 14.5l3.3 3.3 6.7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  flex:
    '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false"><path d="M4 8.5h20M4 14h13M4 19.5h20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="19" y="11.5" width="5" height="5" rx="1.2" fill="currentColor"/></svg>',
  check:
    '<svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.5 9.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  geo:
    '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="14" cy="14" rx="4.5" ry="10" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 14h19M6.5 9h15M6.5 19h15" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'
};

const DIVISION_MEDIA = {
  'web-software': {
    image: '/assets/work/digital-web.jpg',
    width: 1376,
    height: 768,
    alt: 'Matte laptop on travertine displaying a modern web application and software architecture grid',
    deliverablePreview: ['Web & SaaS Applications', 'Custom Software & APIs', 'Ongoing Site Maintenance']
  },
  'creative-media': {
    image: '/assets/work/creative-brand.jpg',
    width: 896,
    height: 1200,
    alt: 'Studio photograph of a Swiss-grid brand print system, identity cards, and visual colour swatches',
    deliverablePreview: ['UI/UX & Brand Systems', 'Video & Motion Exports', 'Campaign Design Suites']
  },
  'digital-marketing': {
    image: '/assets/work/creative-video.jpg',
    width: 1376,
    height: 768,
    alt: 'Digital studio workstation presenting campaign production timelines and performance media workflows',
    deliverablePreview: ['SEO & AI Search (GEO)', 'Performance & Paid Ads', 'Social & Content Systems']
  },
  'business-support': {
    image: '/assets/work/studio-space.jpg',
    width: 1376,
    height: 768,
    alt: 'Daylight consultancy workspace representing structured project coordination and business operations support',
    deliverablePreview: ['Project Coordination', 'SOPs & Documentation', 'Executive & Admin Support']
  },
  'data-research': {
    image: '/assets/work/operations-ledger.jpg',
    width: 1200,
    height: 896,
    alt: 'Overhead editorial photograph of structured analytical spreadsheets, ledgers, and archival records',
    deliverablePreview: ['Clean Data & Tally Entry', 'Verified Web Research', 'KPI & Pivot Analysis']
  }
};

/* ---------- Canonical FAQ Data (Shared by UI + FAQPage JSON-LD + llms-full.txt) ---------- */
const HOME_FAQS = [
  {
    q: 'What is Markitly and how does the managed outsourcing model work?',
    a: 'Markitly is a managed B2B outsourcing and on-demand professional workforce company. You submit your project or ongoing support requirements to Markitly; we review the scope, budget, and timeline, assign suitable professionals from our network primarily from India, coordinate execution and quality checks, and deliver completed work against agreed milestones.'
  },
  {
    q: 'Is Markitly a freelancing marketplace or a traditional agency?',
    a: 'Neither. Unlike freelancing marketplaces where clients must browse profiles, filter bids, and manage individual contractors themselves, Markitly acts as your single accountable delivery partner. And unlike rigid traditional agencies, we provide flexible, multi-discipline capacity across engineering, creative media, marketing, operations, and data without fixed overhead.'
  },
  {
    q: 'What services can businesses outsource through Markitly?',
    a: 'Markitly organises all capabilities into five major categories: Web & Software Development (websites, web apps, e-commerce, custom software, SaaS, API integrations, maintenance), Creative & Media Solutions (graphic design, video editing, motion graphics, branding, UI/UX design), Digital Marketing Solutions (social media, SEO & GEO, performance marketing, content marketing, digital advertising), Business & Administrative Support (virtual assistance, admin, business operations, project coordination, documentation), and Data & Research Solutions (data entry, processing, management, web research, data analysis).'
  },
  {
    q: 'How do Agency & White-Label Partnerships work?',
    a: 'Digital marketing agencies, creative studios, web development firms, and software consultancies partner with Markitly to expand delivery capacity without adding permanent payroll. Markitly executes websites, custom software, creative assets, marketing support, or data work behind the scenes while the partner agency retains full client ownership and brand identity.'
  },
  {
    q: 'Who executes the projects assigned through Markitly?',
    a: 'Projects are executed by skilled independent professionals across our vetted workforce network, primarily based in India, matched by technical stack and domain experience. Markitly manages communication, milestone tracking, and internal quality verification before handover.'
  },
  {
    q: 'How are scope, budget, and timelines confirmed?',
    a: 'Once you submit requirements via our business enquiry or partnership form, the Markitly team reviews your objectives, clarifies technical or creative details, and prepares a clear proposal detailing deliverables, timeline, and budget before work begins.'
  },
  {
    q: 'Does Markitly support both one-off projects and ongoing business support?',
    a: 'Yes. Businesses engage Markitly for standalone builds—such as custom software, SaaS MVPs, website launches, or brand identity systems—as well as recurring monthly workflows including website maintenance, digital marketing, virtual assistance, project coordination, and data management.'
  }
];

/* ---------- Breadcrumb Generator ---------- */
function renderBreadcrumbs(name, title, noindex) {
  if (name === 'index' || noindex) return '';
  const shortLabel =
    NAV.find((n) => n.href === `/${name}`)?.label ||
    title.split('|')[0].trim();
  return `    <nav class="breadcrumb-bar" aria-label="Breadcrumb">
      <div class="wrap">
        <ol class="breadcrumbs" role="list">
          <li><a href="/">Home</a></li>
          <li aria-current="page">${esc(shortLabel)}</li>
        </ol>
      </div>
    </nav>`;
}

/* ---------- Clients We Serve Animated Logo Marquee ---------- */
const CLIENT_LOGOS = [
  { src: '/assets/clients/the-gurukul.jpg', alt: 'The Gurukul', name: 'The Gurukul' },
  { src: '/assets/clients/dream-land-academy.jpg', alt: 'Dream Land Academy', name: 'Dream Land Academy' },
  { src: '/assets/clients/green-park-diagnostic.jpg', alt: 'Green Park Diagnostic and Polyclinic', name: 'Green Park Diagnostic' },
  { src: '/assets/clients/class-learning.jpg', alt: 'CLASS Centre for Learning and Students Success', name: 'CLASS Learning Centre' },
  { src: '/assets/clients/jysmt.jpg', alt: 'Jatiya Youth Sikhya Mission of Technology (JYSMT)', name: 'JYSMT', rounded: true },
  { src: '/assets/clients/wellness-clinic.jpg', alt: 'Healthcare and Wellness Partner', name: 'Healthcare Partner' },
  { src: '/assets/clients/horizon-travels.jpg', alt: 'Travel and Hospitality Partner', name: 'Travel Partner' }
];

function clientsMarquee() {
  const renderList = (hidden) =>
    `<ul class="clients-list" role="list"${hidden ? ' aria-hidden="true"' : ''}>${CLIENT_LOGOS.map(
      (c) =>
        `<li class="client-tile"><img src="${c.src}" alt="${hidden ? '' : esc(c.alt)}" loading="lazy" width="220" height="120"${c.rounded ? ' class="is-badge"' : ''}></li>`
    ).join('')}</ul>`;

  return `<section class="clients-band" aria-label="Organisations we support">
  <div class="wrap clients-head">
    <div class="clients-head-copy">
      <p class="section-label mono">Organisations we support</p>
      <p class="clients-sub">Trusted by startups, growing businesses, institutions, and partner organisations.</p>
    </div>
  </div>
  <div class="clients-viewport" id="clients-marquee-track">
    <div class="clients-track">
      ${renderList(false)}
      ${renderList(true)}
    </div>
  </div>
</section>`;
}

/* ---------- Homepage Capability Ticker ---------- */
function capabilityTicker() {
  const names = catalog.divisions.flatMap((d) =>
    d.services.map((s) => ({ id: s.id, name: s.name }))
  );
  const renderList = (hidden) =>
    `<ul class="ticker-list" role="list"${hidden ? ' aria-hidden="true"' : ''}>${names
      .map(
        (n) =>
          `<li><a href="/services#${n.id}"${hidden ? ' tabindex="-1"' : ''}><span class="ticker-dot" aria-hidden="true"></span>${esc(n.name)}</a></li>`
      )
      .join('')}</ul>`;
  return `${renderList(false)}${renderList(true)}`;
}

/* ---------- Homepage Interactive 5-Category Service Divisions ---------- */
function homeDivisions() {
  const tabs = catalog.divisions
    .map((d, idx) => {
      const selected = idx === 0;
      return `
        <button
          type="button"
          class="div-tab"
          id="div-tab-${d.id}"
          role="tab"
          aria-selected="${selected}"
          ${selected ? 'focusgroupstart' : ''}
          data-div-tab="${d.id}"
        >
          <span class="div-tab-num mono">${esc(d.pillar)}</span>
          <span class="div-tab-label">${esc(d.shortName)}</span>
        </button>`;
    })
    .join('\n');

  const panels = catalog.divisions
    .map((d, idx) => {
      const m = DIVISION_MEDIA[d.id];
      const hiddenAttr = idx === 0 ? '' : ' hidden';
      return `
      <div
        class="div-panel"
        id="div-panel-${d.id}"
        role="tabpanel"
        aria-labelledby="div-tab-${d.id}"
        data-div-panel="${d.id}"${hiddenAttr}
      >
        <div class="div-panel-inner">
          <figure class="div-panel-visual">
            <div class="div-panel-img">
              <img src="${m.image}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy">
              <span class="specimen-chip mono">${esc(d.pillar)} &middot; ${esc(d.shortName)}</span>
            </div>
            <figcaption class="div-panel-caption">
              <div class="div-panel-summary">
                <h3>${esc(d.name)}</h3>
                <p>${esc(d.summary)}</p>
              </div>
              <ul class="spec-tags" role="list" aria-label="Key delivery areas">
                ${m.deliverablePreview.map((item) => `<li class="mono">${esc(item)}</li>`).join('')}
              </ul>
            </figcaption>
          </figure>

          <div class="div-panel-index">
            <div class="div-index-head">
              <span class="mono">Included capabilities (${d.services.length})</span>
              <span class="mono">Select to inspect scope</span>
            </div>

            <ul class="div-cap-list" role="list">
              ${d.services
                .map(
                  (s) => `
              <li>
                <a class="div-cap-link" href="/services#${s.id}" data-track="home-service-link" data-service="${s.id}">
                  <span class="div-cap-body">
                    <span class="div-cap-title">${esc(s.name)}</span>
                    <span class="div-cap-sub">${esc(s.includes.slice(0, 3).join(' / '))}</span>
                  </span>
                  <span class="div-cap-go" aria-hidden="true">${arrowDiag}</span>
                </a>
              </li>`
                )
                .join('')}
            </ul>

            <div class="div-panel-actions">
              <a class="btn btn--primary" href="/for-businesses?service=${d.services[0].id}#project-form" data-track="home-div-enquire-${d.id}">Outsource ${esc(d.shortName)} ${arrowSm}</a>
              <a class="link-arrow" href="/services#${d.id}" data-track="service-directory-${d.id}">Full ${esc(d.name.toLowerCase())} specs ${arrowSm}</a>
            </div>
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  return `<div class="divisions-explorer" data-divisions>
    <div class="div-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="Markitly service categories">
      ${tabs}
    </div>
    <div class="div-panels">
      ${panels}
    </div>
  </div>`;
}

/* ---------- Featured Widescreen Cinema & AI Film Screening Stage ---------- */
const SHOWREEL_FILMS = [
  {
    id: 'seedance-action',
    title: 'Seedance Action',
    category: 'Generative AI Action Sequence',
    summary: 'Hybrid generative AI cinema sequence pairing dramatic aerial motion, atmospheric lighting continuity, and theatrical sound pacing.',
    tools: 'Generative AI Video · Premiere Pro · Sound Design',
    poster: '/assets/portfolio/seedance-action.jpg',
    alt: 'Widescreen cinema still of a twin-engine aircraft gliding through backlit clouds from the Seedance Action generative AI film sequence',
    videoId: '1wGwSc2MPWsr7lMK8yuhpelnSqCsgSgSH'
  },
  {
    id: 'the-first-meet',
    title: 'The First Meet',
    category: 'AI Narrative & Worldbuilding',
    summary: 'Atmospheric AI-generated opening sequence over misty forest landscapes crafted with lyrical pacing and visual continuity.',
    tools: 'Generative AI Cinematography · Premiere Pro · AI Audio',
    poster: '/assets/portfolio/the-first-meet.jpg',
    alt: 'Widescreen AI narrative film frame looking out over a misty sunlit green valley with birds flying in the distance',
    videoId: '1YRGAUCbIk9FZ6CJjMkqcNH7iUFIvz3Q8'
  },
  {
    id: 'mpj-jewellers',
    title: 'MPJ Jewellers Brand Film',
    category: 'Commercial Brand Film',
    summary: 'Polished commercial brand film uniting sunlit architectural compositions with poised luxury editorial rhythm and colour grading.',
    tools: 'Adobe Premiere Pro · DaVinci Resolve · Commercial Master',
    poster: '/assets/portfolio/mpj-jewellers.jpg',
    alt: 'Sunlit architectural glass tower framing from the MPJ Jewellers commercial brand film',
    videoId: '171RmxgCzJGC0FE0EgdOUNaOVnVgGSZ51'
  },
  {
    id: 'cimb-commercial',
    title: 'CIMB Commercial Film',
    category: 'Commercial Post-Production',
    summary: 'Warm, human-centred commercial spot edited around intimate everyday moments, tactile close-ups, and clean brand narrative beats.',
    tools: 'Adobe Premiere Pro · DaVinci Resolve · Brand Spot',
    poster: '/assets/portfolio/cimb-commercial.jpg',
    alt: 'Warm sunlit close-up frame of a door opening from the CIMB commercial film edit',
    videoId: '1vudQTZQWmNgRNs3OpXRFRbabKmHS0Ub0'
  }
];

function featuredVideoStage() {
  const first = SHOWREEL_FILMS[0];
  const safeJson = JSON.stringify(SHOWREEL_FILMS).replace(/</g, '\\u003c');
  const buttons = SHOWREEL_FILMS.map(
    (f, idx) => `
      <button type="button" class="reel-chapter" data-reel-select="${f.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
        <span class="reel-chapter-cat mono">${esc(f.category)}</span>
        <strong class="reel-chapter-title">${esc(f.title)}</strong>
        <span class="reel-chapter-play mono">Watch film ${arrowSm}</span>
      </button>`
  ).join('\n');

  return `<div class="reel-theater reveal" data-reel-theater>
  <div class="reel-theater-bar">
    <div class="reel-now">
      <span class="mono reel-kicker">Featured Production Showcase</span>
      <h3 class="reel-title" id="reel-active-title">${esc(first.title)}</h3>
    </div>
    <p class="reel-meta mono" id="reel-active-tools">${esc(first.tools)}</p>
  </div>

  <div class="reel-screen" id="reel-screen">
    <img class="reel-poster" id="reel-poster" src="${first.poster}" alt="${esc(first.alt)}" width="1280" height="720" loading="lazy">
    <button type="button" class="reel-play-btn" id="reel-play-btn" aria-label="Play featured video">
      <span class="reel-play-icon" aria-hidden="true"></span>
      <span>Play Film</span>
    </button>
    <div class="reel-embed-slot" id="reel-embed-slot" hidden></div>
  </div>

  <p class="reel-summary" id="reel-active-summary">${esc(first.summary)}</p>

  <div class="reel-chapters" role="group" aria-label="Select a video to screen">
    ${buttons}
  </div>
  <script type="application/json" id="showreel-data">${safeJson}</script>
</div>`;
}

/* ---------- Homepage Portfolio Showcase ---------- */
function homeConcepts() {
  const cards = concepts
    .map(
      (c) => `
      <article class="case-card reveal" data-case-id="${c.id}" data-work-category="${c.category || 'design'}">
        <button class="case-trigger" type="button" data-open-case="${c.id}" aria-haspopup="dialog">
          <div class="case-media case-media--${c.frameTone || 'dark'}">
            <img src="${c.image}" alt="${esc(c.imageAlt)}" loading="lazy" width="800" height="1000">
            <span class="case-tag mono">${esc(c.badge || c.serviceName)}</span>
            <span class="case-cta-pill mono">View project ${arrowDiag}</span>
          </div>
          <div class="case-body">
            <div class="case-meta-top">
              <span class="mono">${esc(c.serviceName)} &middot; Managed Delivery</span>
              <span class="case-index-arrow" aria-hidden="true">${arrowDiag}</span>
            </div>
            <h3>${esc(c.title)}</h3>
            <p>${esc(c.shortSummary)}</p>
          </div>
        </button>
      </article>`
    )
    .join('\n');

  const safeJson = JSON.stringify(concepts).replace(/</g, '\\u003c');
  return `${cards}\n<script type="application/json" id="concepts-data">${safeJson}</script>`;
}

/* ---------- Homepage FAQ Accordion ---------- */
function homeFaqHtml() {
  return HOME_FAQS.map(
    (item, idx) => `
      <details class="faq-item reveal"${idx === 0 ? ' open' : ''}>
        <summary>${esc(item.q)}</summary>
        <div class="faq-answer">
          <p>${esc(item.a)}</p>
        </div>
      </details>`
  ).join('\n');
}

/* ---------- Services Directory Page ---------- */
function servicesDirectory() {
  return catalog.divisions
    .map((d) => {
      const m = DIVISION_MEDIA[d.id];
      const items = d.services
        .map((s) => {
          const searchBlob = `${d.name} ${d.shortName} ${d.pillar} ${s.name} ${s.description} ${s.includes.join(' ')} ${s.solves} ${s.deliverables.join(' ')}`.toLowerCase();
          return `
        <article class="svc-card" id="${s.id}" data-svc-division="${d.id}" data-svc-search="${esc(searchBlob)}">
          <div class="svc-main">
            <div class="svc-kicker">
              <span class="svc-div-tag mono">${esc(d.pillar)} &middot; ${esc(d.name)}</span>
            </div>
            <h3>${esc(s.name)}</h3>
            <p class="svc-desc">${esc(s.description)}</p>
            <ul class="svc-includes" role="list" aria-label="Included capabilities">
              ${s.includes.map((x) => `<li>${esc(x)}</li>`).join('')}
            </ul>
          </div>
          <div class="svc-detail">
            <dl class="svc-specs">
              <div class="svc-spec-box">
                <dt class="mono">Problem it solves</dt>
                <dd>${esc(s.solves)}</dd>
              </div>
              <div class="svc-spec-box">
                <dt class="mono">Typical deliverables</dt>
                <dd><ul role="list">${s.deliverables.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></dd>
              </div>
              <div class="svc-spec-box">
                <dt class="mono">Practical scenario</dt>
                <dd>${esc(s.example)}</dd>
              </div>
            </dl>
            <div class="svc-foot">
              <a class="btn btn--outline btn--sm" href="/for-businesses?service=${s.id}#project-form" data-track="service-enquiry" data-service="${s.id}">Outsource ${esc(s.name.toLowerCase())} ${arrowSm}</a>
            </div>
          </div>
        </article>`;
        })
        .join('\n');

      const featuredClass = d.id === 'web-software' ? ' division-section--featured' : '';
      return `
      <section class="division-section${featuredClass}" id="${d.id}" data-division-section="${d.id}" aria-labelledby="${d.id}-title">
        <header class="division-header">
          <div class="division-header-copy">
            <div class="division-header-meta">
              <span class="division-badge mono">${esc(d.pillar)}</span>
              <span class="division-icon">${icons[d.id]}</span>
              <span class="division-count mono">${d.services.length} Services</span>
            </div>
            <h2 id="${d.id}-title">${esc(d.name)}</h2>
            <p>${esc(d.summary)}</p>
          </div>
          <figure class="division-header-media">
            <img src="${m.image}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy">
            <figcaption class="mono">${esc(d.pillar)} &middot; ${esc(d.name)}</figcaption>
          </figure>
        </header>
        <div class="division-list">${items}</div>
      </section>`;
    })
    .join('\n');
}

/* ---------- Capability & Role Grids ---------- */
function serviceGrid() {
  return `<div class="cap-grid">${catalog.divisions
    .flatMap((d) =>
      d.services.map(
        (s) => `
      <a class="cap-cell" href="#project-form" data-pick-service="${s.id}" data-track="biz-pick-service" data-service="${s.id}">
        <span class="cap-div mono">${esc(d.shortName)}</span>
        <strong class="cap-name">${esc(s.name)}</strong>
        <span class="cap-sub">${esc(s.includes.slice(0, 2).join(' · '))}</span>
        <span class="cap-go" aria-hidden="true">${arrowDiag}</span>
      </a>`
      )
    )
    .join('')}</div>`;
}

const FREELANCER_SKILLS = [
  { name: 'Web & software development', role: 'Web & software developers', area: 'Websites, SaaS, custom software & APIs' },
  { name: 'UI/UX design', role: 'UI/UX designers', area: 'Product interfaces, wireframes & Figma systems' },
  { name: 'Graphic design & branding', role: 'Graphic & brand designers', area: 'Visual identity, campaign assets & print' },
  { name: 'Video editing & motion graphics', role: 'Video editors & motion artists', area: 'Brand films, Reels & product motion' },
  { name: 'SEO & digital marketing', role: 'Digital marketers & SEO/GEO pros', area: 'Search, performance ads & content' },
  { name: 'Social media & content', role: 'Social & content specialists', area: 'B2B copywriting & channel management' },
  { name: 'Virtual & admin support', role: 'Operations & project coordinators', area: 'Virtual assistance, SOPs & workflow support' },
  { name: 'Data & research', role: 'Data & research analysts', area: 'Data processing, web research & analysis' }
];

function freelancerRoleGrid() {
  return `<div class="cap-grid cap-grid--roles">${FREELANCER_SKILLS.map(
    (sk) => `
    <a class="cap-cell" href="#apply" data-pick-skill="${esc(sk.name)}" data-track="freelancer-pick-skill">
      <span class="cap-div mono">Specialist track</span>
      <strong class="cap-name">${esc(sk.role)}</strong>
      <span class="cap-sub">${esc(sk.area)}</span>
      <span class="cap-go" aria-hidden="true">${arrowDiag}</span>
    </a>`
  ).join('')}</div>`;
}

function serviceOptions() {
  const groups = catalog.divisions
    .map(
      (d) =>
        `<optgroup label="${esc(d.name)}">${d.services
          .map((s) => `<option value="${s.id}">${esc(s.name)}</option>`)
          .join('')}</optgroup>`
    )
    .join('');
  return `<option value="">Select a required service</option>${groups}<option value="not-sure">Not sure yet (help me scope)</option><option value="other">Multi-service or custom scope</option>`;
}

function serviceQuickChips() {
  const featuredIds = new Set([
    'website-development',
    'web-application-development',
    'custom-software',
    'saas-development',
    'ui-ux-design',
    'graphic-design',
    'video-editing',
    'seo',
    'performance-marketing',
    'virtual-assistance',
    'business-operations',
    'data-analysis'
  ]);
  return catalog.divisions
    .flatMap((d) =>
      d.services
        .filter((s) => featuredIds.has(s.id))
        .map(
          (s) => `<button type="button" class="chip" data-chip-service="${s.id}" aria-pressed="false">${esc(s.name)}</button>`
        )
    )
    .join('');
}

function partnerServiceCheckboxes() {
  return catalog.divisions
    .map(
      (d, idx) => `
      <label class="partner-check" for="p-svc-${idx}">
        <input type="checkbox" id="p-svc-${idx}" name="servicesNeeded" value="${esc(d.name)}">
        <span>${esc(d.name)}</span>
      </label>`
    )
    .join('');
}

function skillOptions() {
  return `<option value="">Select your primary skill</option>${FREELANCER_SKILLS.map(
    (s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`
  ).join('')}<option value="Other">Other specialist skill</option>`;
}

function contactDetails() {
  const c = config.contact;
  const rows = [];
  if (c.salesEmail)
    rows.push(
      `<div><dt class="mono">Business &amp; partnership enquiries</dt><dd><a href="mailto:${esc(c.salesEmail)}" data-track="contact-email-sales">${esc(c.salesEmail)}</a></dd></div>`
    );
  if (c.careersEmail)
    rows.push(
      `<div><dt class="mono">Specialist network &amp; careers</dt><dd><a href="mailto:${esc(c.careersEmail)}" data-track="contact-email-careers">${esc(c.careersEmail)}</a></dd></div>`
    );
  if (c.phones && c.phones.length)
    rows.push(
      `<div><dt class="mono">Direct telephone (India)</dt><dd class="contact-phones">${c.phones
        .map((p) => `<a href="tel:${esc(p.replace(/[^+\d]/g, ''))}" data-track="contact-phone">${esc(p)}</a>`)
        .join('')}</dd></div>`
    );
  if (c.calendlyUrl)
    rows.push(
      `<div><dt class="mono">Consultation call</dt><dd><a href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener" data-track="contact-calendly">Request a consultation ${arrowDiag}</a></dd></div>`
    );
  if (c.social && c.social.length)
    rows.push(
      `<div><dt class="mono">Social</dt><dd>${c.social
        .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener" data-track="contact-social">${esc(s.label)}</a>`)
        .join('<br>')}</dd></div>`
    );
  return `<dl class="contact-list">${rows.join('')}</dl>`;
}

function footerContact() {
  const c = config.contact;
  const lines = [];
  if (c.salesEmail)
    lines.push(`<a href="mailto:${esc(c.salesEmail)}" data-track="contact-email-sales">${esc(c.salesEmail)}</a>`);
  if (c.careersEmail)
    lines.push(`<a href="mailto:${esc(c.careersEmail)}" data-track="contact-email-careers">${esc(c.careersEmail)}</a>`);
  if (c.phones && c.phones.length) {
    c.phones.forEach((p) =>
      lines.push(`<a href="tel:${esc(p.replace(/[^+\d]/g, ''))}" data-track="contact-phone">${esc(p)}</a>`)
    );
  }
  if (c.calendlyUrl)
    lines.push(`<a href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener" data-track="contact-calendly">Request a Consultation</a>`);
  return lines.join('');
}

function analytics() {
  const a = config.analytics || {};
  let out = '';
  if (a.plausibleDomain)
    out += `<script defer data-domain="${esc(a.plausibleDomain)}" src="https://plausible.io/js/script.js"></script>\n`;
  if (a.gaMeasurementId)
    out += `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(a.gaMeasurementId)}"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(a.gaMeasurementId)}');</script>\n`;
  return out;
}

/* ---------- Connected JSON-LD Knowledge @graph (GEO + Rich Results SEO) ---------- */
function buildPageJsonLd({ name, fullTitle, description, canonical, noindex }) {
  const c = config.contact;
  const orgId = `${config.siteUrl}/#organization`;
  const siteId = `${config.siteUrl}/#website`;
  const pageId = `${canonical}#webpage`;

  const contactPoints = [];
  if (c.salesEmail) {
    contactPoints.push({
      '@type': 'ContactPoint',
      contactType: 'B2B outsourcing and agency partnerships',
      email: c.salesEmail,
      telephone: (c.phones && c.phones[0]) || undefined,
      areaServed: 'Worldwide',
      availableLanguage: ['en', 'hi']
    });
  }
  if (c.careersEmail) {
    contactPoints.push({
      '@type': 'ContactPoint',
      contactType: 'specialist network applications',
      email: c.careersEmail,
      areaServed: 'IN',
      availableLanguage: ['en', 'hi']
    });
  }

  const offerCatalog = {
    '@type': 'OfferCatalog',
    name: 'Markitly Managed B2B Outsourcing Services',
    itemListElement: catalog.divisions.map((div) => ({
      '@type': 'OfferCatalog',
      name: div.name,
      description: div.summary,
      itemListElement: div.services.map((svc) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          '@id': `${config.siteUrl}/services#${svc.id}`,
          name: svc.name,
          description: svc.description,
          provider: { '@id': orgId },
          serviceType: div.name,
          areaServed: 'Worldwide'
        }
      }))
    }))
  };

  const graph = [
    {
      '@type': ['Organization', 'ProfessionalService'],
      '@id': orgId,
      name: config.name,
      url: config.siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${config.siteUrl}/assets/logo.png`
      },
      image: `${config.siteUrl}/assets/og.png`,
      slogan: config.tagline,
      description: config.description,
      email: c.salesEmail || undefined,
      telephone: (c.phones && c.phones[0]) || undefined,
      areaServed: ['Worldwide', 'IN'],
      contactPoint: contactPoints,
      knowsAbout: [
        ...catalog.divisions.flatMap((d) => d.services.map((s) => s.name)),
        'Managed B2B Outsourcing',
        'On-Demand Professional Workforce',
        'Agency White-Label Partnerships',
        'Custom Software & SaaS Development',
        'Generative Engine Optimization (GEO)'
      ],
      hasOfferCatalog: offerCatalog
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      url: config.siteUrl,
      name: config.name,
      description: config.description,
      inLanguage: 'en-IN',
      publisher: { '@id': orgId }
    }
  ];

  if (!noindex) {
    const pageType =
      name === 'about'
        ? 'AboutPage'
        : name === 'contact'
          ? 'ContactPage'
          : name === 'services'
            ? 'CollectionPage'
            : 'WebPage';

    const pageNode = {
      '@type': pageType,
      '@id': pageId,
      url: canonical,
      name: fullTitle,
      description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': siteId },
      about: { '@id': orgId }
    };

    if (name !== 'index') {
      const shortLabel =
        NAV.find((n) => n.href === `/${name}`)?.label ||
        fullTitle.split('|')[0].trim();
      const crumbId = `${canonical}#breadcrumb`;
      pageNode.breadcrumb = { '@id': crumbId };
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': crumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${config.siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: shortLabel, item: canonical }
        ]
      });
    }

    graph.push(pageNode);

    if (name === 'services') {
      graph.push({
        '@type': 'ItemList',
        '@id': `${config.siteUrl}/services#categories`,
        name: 'Markitly Five Managed Outsourcing Categories',
        itemListElement: catalog.divisions.map((div, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: div.name,
          url: `${config.siteUrl}/services#${div.id}`
        }))
      });
    }

    if (name === 'index') {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${config.siteUrl}/#faq`,
        isPartOf: { '@id': pageId },
        mainEntity: HOME_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a
          }
        }))
      });
    }
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/* ---------- Generative Engine Optimization (GEO) Manifests: llms.txt & llms-full.txt ---------- */
function buildLlmsTxt() {
  const c = config.contact;
  const divLines = catalog.divisions
    .map(
      (d) =>
        `### ${d.number}. ${d.name} (${d.pillar})\n${d.summary}\n` +
        d.services
          .map((s) => `- [${s.name}](${config.siteUrl}/services#${s.id}): ${s.description}`)
          .join('\n')
    )
    .join('\n\n');

  return `# ${config.name}

> ${config.tagline} Markitly is a managed B2B outsourcing and on-demand professional workforce company helping businesses build digital products, grow their presence, and manage professional work through a flexible, managed network of skilled professionals primarily from India.

## Key Pages
- [Homepage](${config.siteUrl}/): Core positioning (BUILD / GROW / OPERATE), managed workflow, industries supported, Agency & White-Label Partnerships, and business enquiry form.
- [Services Directory](${config.siteUrl}/services): Complete specifications across all five service categories (${catalog.divisions.reduce((n, d) => n + d.services.length, 0)} capabilities).
- [Industries Supported](${config.siteUrl}/#industries): Sectors supported including startups, SaaS companies, agencies, SMBs, education, healthcare, and e-commerce.
- [Agency & White-Label Partnerships](${config.siteUrl}/#agency-partnerships): White-label outsourcing capacity for digital marketing, creative, web development, and software agencies.
- [Outsource a Project](${config.siteUrl}/for-businesses): Dedicated client scoping workflow and business enquiry form.
- [About Us](${config.siteUrl}/about): Mission, India-based professional workforce model, and long-term platform vision.
- [Contact](${config.siteUrl}/contact): Verified business, partnership, career, and consultation channels.
- [Extended LLM Reference](${config.siteUrl}/llms-full.txt): Complete service specifications, workflow steps, and FAQs.

## Five Service Categories
${divLines}

## Business Model Distinction
- Markitly is a **Managed B2B Outsourcing & On-Demand Professional Workforce Company**, not a self-serve freelance marketplace or generic agency.
- Markitly handles requirement scoping, professional allocation, project coordination, quality checks, and delivery.
- Agencies can partner with Markitly under white-label arrangements while maintaining their own client relationships and brand identity.

## Verified Contact Information
- Business & Partnership Enquiries: ${c.salesEmail}
- Specialist Network & Careers: ${c.careersEmail}
- Telephone (India): ${(c.phones || []).join(', ')}
- Consultation Call: ${c.calendlyUrl}
`;
}

function buildLlmsFullTxt() {
  const c = config.contact;
  const detailedDivisions = catalog.divisions
    .map((d) => {
      const svcs = d.services
        .map(
          (s) => `#### ${s.name} (${config.siteUrl}/services#${s.id})
- **Summary**: ${s.description}
- **Includes**: ${s.includes.join('; ')}
- **Problem Solved**: ${s.solves}
- **Typical Deliverables**: ${s.deliverables.join('; ')}
- **Example Scenario**: ${s.example}
- **Enquiry Link**: ${config.siteUrl}/for-businesses?service=${s.id}#project-form`
        )
        .join('\n\n');
      return `### ${d.number}. ${d.name} (${d.pillar})\n${d.summary}\n\n${svcs}`;
    })
    .join('\n\n---\n\n');

  const faqText = HOME_FAQS.map((f) => `### Q: ${f.q}\nA: ${f.a}`).join('\n\n');

  return `# ${config.name}: Complete Entity & Service Reference (llms-full.txt)

> ${config.tagline} ${config.description}

## 1. Entity Summary
- **Name**: ${config.name}
- **Tagline**: ${config.tagline}
- **Website**: ${config.siteUrl}
- **Category**: Managed B2B Outsourcing and On-Demand Professional Workforce Company
- **Workforce Base**: Vetted network of skilled professionals primarily from India, serving businesses, startups, agencies, and organisations worldwide.
- **Operating Model**: Managed outsourcing (Markitly owns customer communication, specialist allocation, project coordination, quality assurance, and milestone delivery).

## 2. Three Core Service Outcomes
- **BUILD**: Websites, web applications, custom software, SaaS products, e-commerce, API integrations, and digital solutions.
- **GROW**: Graphic design, video editing, motion graphics, branding, UI/UX design, creative production, SEO/GEO, and digital marketing.
- **OPERATE**: Business operations, virtual & administrative assistance, project coordination, documentation, data management, research, and analysis.

## 3. Managed Outsourcing Workflow
1. **Submit Project Requirements**: The business shares project goals, required services, estimated budget, and expected timeline.
2. **Scope, Budget & Timeline Review**: Markitly evaluates technical and operational requirements and aligns expectations.
3. **Professional Selection & Proposal**: Markitly identifies suitable professionals from its India-based network and prepares a clear project proposal.
4. **Coordinated Execution & Quality Checks**: Once approved, Markitly coordinates execution, milestones, and quality checks without leaving the client to manage freelancers.
5. **Milestone & Final Delivery**: The customer receives completed work according to agreed scope and milestones.

## 4. Agency & White-Label Partnerships
- Designed for digital marketing agencies, creative agencies, web development companies, and software consultancies requiring dependable execution capacity.
- Partners outsource website builds, custom software, creative production, marketing support, and data work while retaining their own client relationships and brand identity.

## 5. Complete Service Specifications (Five Categories)
${detailedDivisions}

## 6. Frequently Asked Questions
${faqText}

## 7. Verified Contact Channels
- **Business & Partnership Enquiries**: ${c.salesEmail}
- **Specialist Network & Careers**: ${c.careersEmail}
- **Telephone**: ${(c.phones || []).join(' / ')}
- **Request a Consultation**: ${c.calendlyUrl}
`;
}

/* ---------- Robots.txt (Welcoming Traditional Search + AI Answer Crawlers) ---------- */
function buildRobotsTxt() {
  const bots = [
    '*',
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'GPTBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended'
  ];
  const rules = bots
    .map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/`)
    .join('\n\n');

  return `${rules}\n\nSitemap: ${config.siteUrl}/sitemap.xml\n# LLM & Generative Engine Context: ${config.siteUrl}/llms.txt\n# Extended LLM Reference: ${config.siteUrl}/llms-full.txt\n`;
}

/* ---------- Page Assembly ---------- */
function fill(tpl, vars, where) {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key) => {
    if (!(key in vars)) throw new Error(`Unknown token {{${key}}} in ${where}`);
    return vars[key];
  });
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const totalServices = catalog.divisions.reduce((n, d) => n + d.services.length, 0);
  const primaryPhone = (config.contact.phones && config.contact.phones[0]) || '';

  const shared = {
    arrow,
    arrow_sm: arrowSm,
    arrow_diag: arrowDiag,
    icon_web_software: icons['web-software'],
    icon_creative_media: icons['creative-media'],
    icon_digital_marketing: icons['digital-marketing'],
    icon_business_support: icons['business-support'],
    icon_data_research: icons['data-research'],
    icon_contact: icons.contact,
    icon_match: icons.match,
    icon_review: icons.review,
    icon_flex: icons.flex,
    icon_check: icons.check,
    icon_geo: icons.geo,
    clients_marquee: clientsMarquee(),
    capability_ticker: capabilityTicker(),
    featured_video_stage: featuredVideoStage(),
    home_divisions: homeDivisions(),
    home_concepts: homeConcepts(),
    home_faqs: homeFaqHtml(),
    services_directory: servicesDirectory(),
    service_grid: serviceGrid(),
    service_chips: serviceQuickChips(),
    partner_service_checkboxes: partnerServiceCheckboxes(),
    freelancer_role_grid: freelancerRoleGrid(),
    service_options: serviceOptions(),
    skill_options: skillOptions(),
    contact_details: contactDetails(),
    footer_contact: footerContact(),
    availability_note: esc(catalog.availabilityNote),
    total_services: String(totalServices),
    sales_email: esc(config.contact.salesEmail || ''),
    careers_email: esc(config.contact.careersEmail || ''),
    phone_primary: esc(primaryPhone),
    phone_primary_tel: esc(primaryPhone.replace(/[^+\d]/g, '')),
    calendly_url: esc(config.contact.calendlyUrl || ''),
    turnstile_key: esc(config.turnstileSiteKey || ''),
    site_url: config.siteUrl,
    year: String(new Date().getFullYear())
  };

  const defaultKeywords =
    'Markitly, managed B2B outsourcing, on-demand business workforce, outsource web development India, custom software development outsourcing, SaaS development, creative and media outsourcing, digital marketing solutions, business administrative support, data and research solutions, white-label agency partnerships';

  const pagesDir = path.join(SRC, 'pages');
  const sitemap = [];

  for (const file of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
    const raw = read(path.join(pagesDir, file));
    const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
    if (!m) throw new Error(`${file}: missing <!--meta {...}--> header`);
    const meta = JSON.parse(m[1]);
    const body = fill(raw.slice(m[0].length), shared, file);
    const name = file.replace(/\.html$/, '');
    const urlPath = meta.path ?? (name === 'index' ? '/' : `/${name}`);
    const canonical = `${config.siteUrl}${urlPath === '/' ? '/' : urlPath}`;
    const fullTitle = meta.title.includes('Markitly') ? meta.title : `${meta.title} | Markitly`;

    const vars = {
      ...shared,
      title: esc(fullTitle),
      description: esc(meta.description),
      keywords: esc(meta.keywords || defaultKeywords),
      canonical,
      robots: meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1',
      og_type: 'website',
      og_image: `${config.siteUrl}/assets/og.png`,
      og_image_alt: esc('Markitly – Your On-Demand Business Workforce. Managed B2B outsourcing across software, creative, marketing, operations, and data.'),
      header: fill(partial('header'), { ...shared, nav_items: desktopNavHtml(meta.nav), mobile_nav_items: mobileNavHtml(meta.nav) }, 'header'),
      footer: fill(partial('footer'), { ...shared, nav_items: footerNavHtml() }, 'footer'),
      breadcrumbs: renderBreadcrumbs(name, fullTitle, Boolean(meta.noindex)),
      analytics: analytics(),
      jsonld: buildPageJsonLd({
        name,
        fullTitle,
        description: meta.description,
        canonical,
        noindex: Boolean(meta.noindex)
      }),
      body_class: esc(meta.bodyClass || ''),
      page_id: esc(name),
      content: body
    };
    const html = fill(layout, vars, 'layout');
    fs.writeFileSync(path.join(DIST, `${name}.html`), html);
    if (!meta.noindex) sitemap.push(canonical);
  }

  // Copy static assets
  copyDir(path.join(SRC, 'css'), path.join(DIST, 'assets', 'css'));
  copyDir(path.join(SRC, 'js'), path.join(DIST, 'assets', 'js'));
  copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'), ['source']);
  const root = path.join(SRC, 'root');
  if (fs.existsSync(root)) copyDir(root, DIST);

  // Sitemap, Robots (SEO + AI Crawlers), and GEO Manifests (llms.txt + llms-full.txt)
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
      .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`
  );
  fs.writeFileSync(path.join(DIST, 'robots.txt'), buildRobotsTxt());
  fs.writeFileSync(path.join(DIST, 'llms.txt'), buildLlmsTxt());
  fs.writeFileSync(path.join(DIST, 'llms-full.txt'), buildLlmsFullTxt());

  console.log(`Built ${sitemap.length} indexable pages + llms.txt + llms-full.txt into dist/`);
}

function copyDir(from, to, skip = []) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const s = path.join(from, e.name);
    const d = path.join(to, e.name);
    if (e.isDirectory()) copyDir(s, d, skip);
    else fs.copyFileSync(s, d);
  }
}

build();
