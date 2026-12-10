// Usage: node build.mjs -> writes ./dist (HTML, assets, sitemap.xml, robots.txt, llms.txt, llms-full.txt)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const config = JSON.parse(read(path.join(ROOT, 'site.config.json')));
const catalog = JSON.parse(read(path.join(SRC, 'data', 'services.json')));
const concepts = JSON.parse(read(path.join(SRC, 'data', 'concepts.json')));
const layout = read(path.join(SRC, 'layout.html'));
const headerTpl = read(path.join(SRC, 'partials', 'header.html'));
const footerTpl = read(path.join(SRC, 'partials', 'footer.html'));

const ARROW_SM = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ARROW_DIAG = `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5m0 0H6m5.5 0V10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_CHECK = `<svg class="icon-check" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" fill-opacity=".12"/><path d="M6.5 10.2 8.8 12.5l4.7-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_PLAY = `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.5 4.7a1 1 0 0 1 1.5-.86l8.5 5.3a1 1 0 0 1 0 1.72l-8.5 5.3A1 1 0 0 1 6.5 15.3V4.7Z"/></svg>`;

/* ---------- Canonical Verified Data ---------- */
const CLIENT_LOGOS = [
  { src: '/assets/clients/the-gurukul.jpg', alt: 'The Gurukul', name: 'The Gurukul' },
  { src: '/assets/clients/dream-land-academy.jpg', alt: 'Dream Land Academy', name: 'Dream Land Academy' },
  { src: '/assets/clients/green-park-diagnostic.jpg', alt: 'Green Park Diagnostic and Polyclinic', name: 'Green Park Diagnostic' },
  { src: '/assets/clients/class-learning.jpg', alt: 'CLASS Centre for Learning and Students Success', name: 'CLASS Learning Centre' },
  { src: '/assets/clients/jysmt.jpg', alt: 'Jatiya Youth Sikhya Mission of Technology (JYSMT)', name: 'JYSMT', rounded: true },
  { src: '/assets/clients/wellness-clinic.jpg', alt: 'Healthcare and Wellness Partner', name: 'Healthcare Partner' },
  { src: '/assets/clients/horizon-travels.jpg', alt: 'Travel and Hospitality Partner', name: 'Travel Partner' }
];

const SHOWREEL_FILMS = [
  {
    id: 'seedance-action',
    title: 'Seedance Action',
    category: 'Generative AI Action Sequence',
    summary: 'Hybrid generative AI cinema sequence pairing dramatic aerial motion, atmospheric lighting continuity and theatrical sound pacing.',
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
    tools: 'Generative AI Film · Colour Finishing · Soundscape',
    poster: '/assets/portfolio/the-first-meet.jpg',
    alt: 'Atmospheric forest horizon still from The First Meet AI narrative opening sequence',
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
    summary: 'Warm, human-centred commercial spot edited around intimate everyday moments, tactile close-ups and clean brand narrative beats.',
    tools: 'Adobe Premiere Pro · DaVinci Resolve · Brand Spot',
    poster: '/assets/portfolio/cimb-commercial.jpg',
    alt: 'Warm sunlit close-up frame of a door opening from the CIMB commercial film edit',
    videoId: '1vudQTZQWmNgRNs3OpXRFRbabKmHS0Ub0'
  }
];

const HOME_FAQS = [
  {
    q: 'What is Markitly and how does the managed outsourcing model work?',
    a: 'Markitly is a managed B2B outsourcing and on-demand professional workforce company. You submit your project or ongoing operational requirements to Markitly; we review scope, budget and timeline, assign vetted specialists from our India-based network, coordinate execution and quality checks and deliver completed work against agreed milestones.'
  },
  {
    q: 'Is Markitly a self-serve freelancing marketplace or a traditional agency?',
    a: 'Neither. Unlike freelancing marketplaces such as Fiverr or Upwork where clients must browse profiles, compare bids and manage contractors alone, Markitly acts as your single accountable delivery partner. And unlike rigid single-discipline agencies, we supply flexible capacity across software, creative media, digital marketing, operations and data.'
  },
  {
    q: 'What services can businesses outsource through Markitly?',
    a: 'Markitly organises 33 capabilities across six core categories: Web & Software Development (websites, web applications, e-commerce, custom software, SaaS, API integrations, maintenance), Creative & Media Solutions (graphic design, video editing, motion graphics, branding, UI/UX), Digital Marketing Solutions (social media, SEO & GEO, performance marketing, content, digital ads), Business & Administrative Support, Data & Research Solutions and Consumer Research & Product Testing.'
  },
  {
    q: 'How do Agency & White-Label Partnerships work?',
    a: 'Digital marketing agencies, creative studios, web development companies and software consultancies partner with Markitly to expand delivery capacity behind the scenes. Markitly executes websites, software, creative assets, marketing, or operational work while your agency retains 100% of its client relationships, pricing control and brand identity.'
  },
  {
    q: 'Who executes the projects assigned through Markitly?',
    a: 'Projects are delivered by skilled specialists across Markitly\'s curated professional network primarily from India, matched by technical stack and domain experience. Markitly handles requirement scoping, coordination, milestone tracking and internal quality verification before handover.'
  },
  {
    q: 'How are scope, budget and timelines confirmed before work begins?',
    a: 'Every engagement begins with structured scoping. After you submit your requirements or book a consultation call, Markitly reviews technical feasibility, clarifies deliverables and provides a clear proposal detailing scope boundaries, budget and milestone dates before execution starts.'
  }
];

const RESEARCH_FAQS = [
  {
    q: 'Do you conduct research only in rural areas?',
    a: 'No. Our research programmes can cover metropolitan cities, Tier 1, Tier 2 and Tier 3 cities, small towns and rural communities, depending on project requirements and participant availability.'
  },
  {
    q: 'Can you conduct research in Mumbai, Delhi, Bengaluru or Kolkata?',
    a: 'We can assess projects in these and other locations based on the target participant profile, sample requirements, fieldwork arrangements and available recruitment capacity.'
  },
  {
    q: 'Can we combine urban and rural consumers in one study?',
    a: 'Yes. A study can include multiple geographical segments, provided the research design defines suitable sample sizes and participant criteria for each segment.'
  },
  {
    q: 'Can you conduct nationwide research?',
    a: 'Nationwide projects can be evaluated and proposed based on location coverage, recruitment feasibility, sample design, budget and fieldwork requirements. Nationwide availability is not automatically guaranteed.'
  },
  {
    q: 'Can you research premium consumers in metropolitan cities?',
    a: 'Yes. Projects can be designed for selected consumer segments, including premium and category-specific buyers, subject to recruitment feasibility.'
  },
  {
    q: 'Can you research consumers in villages and small towns?',
    a: 'Yes. We can plan local-language surveys, interviews and field research in selected communities through local coordination.'
  },
  {
    q: 'Can you test a new product before its launch?',
    a: 'Yes, subject to product eligibility, applicable regulations, safety assessment and participant consent.'
  },
  {
    q: 'Do you provide product certification or laboratory testing?',
    a: 'No. Our services focus on consumer research and feedback. We do not provide statutory product certification, regulatory approval or laboratory certification unless a separately authorised service is formally established.'
  },
  {
    q: 'How much does a research project cost?',
    a: 'Pricing depends on methodology, participant count, geographical coverage, recruitment difficulty, logistics and reporting requirements. We provide a customised quotation after reviewing your research brief.'
  },
  {
    q: 'How long does a study take?',
    a: 'Timelines depend on the methodology, participant availability, sample size, locations and project complexity. A project schedule is shared during proposal preparation.'
  }
];

/* ---------- Shared HTML Fragments ---------- */
function navServiceLinksHtml() {
  return catalog.divisions
    .map((d) => {
      const subLinks =
        d.id === 'consumer-research'
          ? `<div class="dropdown-subanchors">${d.services
              .map((s) => `<a href="${d.url}#${s.id}">${esc(s.name)}</a>`)
              .join('')}</div>`
          : '';
      return `<li>
        <div class="dropdown-entry">
          <a class="dropdown-item" href="${d.url}">
            <span class="dropdown-item-head">
              <strong>${esc(d.name)}</strong>
              <span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">${esc(d.pillar)}</span>
            </span>
            <span class="dropdown-item-sub">${esc(d.tagline)}</span>
          </a>
          ${subLinks}
        </div>
      </li>`;
    })
    .join('\n');
}

function mobileServiceLinksHtml() {
  return catalog.divisions
    .map(
      (d) => `<li><a class="mobile-subitem" href="${d.url}"><span>${esc(d.name)}</span><span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">${esc(d.pillar)}</span></a></li>`
    )
    .join('\n');
}

function clientsMarqueeHtml() {
  const renderList = (hidden) =>
    `<ul class="clients-list" role="list"${hidden ? ' aria-hidden="true"' : ''}>${CLIENT_LOGOS.map(
      (c) =>
        `<li class="client-tile"><img src="${c.src}" alt="${hidden ? '' : esc(c.alt)}" loading="lazy" width="200" height="100"${c.rounded ? ' class="is-badge"' : ''}></li>`
    ).join('')}</ul>`;

  return `<section class="clients-band" aria-label="Organisations we support">
  <div class="wrap clients-head">
    <p class="section-kicker mono">Organisations We Support</p>
    <p class="clients-sub">Trusted by startups, growing enterprises, educational institutions, healthcare clinics and partner organisations.</p>
  </div>
  <div class="clients-viewport">
    <div class="clients-track">
      ${renderList(false)}
      ${renderList(true)}
    </div>
  </div>
</section>`;
}

function capabilityTickerHtml() {
  const items = catalog.divisions.flatMap((d) =>
    d.services.map((s) => ({ href: `${d.url}#${s.id}`, name: s.name }))
  );
  const renderList = (hidden) =>
    `<ul class="ticker-list" role="list"${hidden ? ' aria-hidden="true"' : ''}>${items
      .map((item) => `<li><a href="${item.href}"${hidden ? ' tabindex="-1"' : ''}>${esc(item.name)}</a></li>`)
      .join('')}</ul>`;

  return `<div class="capability-ticker" aria-label="All 33 managed service capabilities">
  <div class="ticker-track">
    ${renderList(false)}
    ${renderList(true)}
  </div>
</div>`;
}

function homeDivisionsHtml() {
  const tabs = catalog.divisions
    .map(
      (d, idx) => `<button type="button" class="service-tab" role="tab" id="tab-${d.id}" aria-selected="${idx === 0 ? 'true' : 'false'}" aria-controls="panel-${d.id}" data-service-tab="${d.id}">
        <span class="service-tab-pillar mono">${esc(d.pillar)}</span>
        <span class="service-tab-title">${esc(d.shortName)}</span>
      </button>`
    )
    .join('\n');

  const panels = catalog.divisions
    .map((d, idx) => {
      const capLinks = d.services
        .map(
          (s) => `<li class="panel-cap-item">
            <a href="${d.url}#${s.id}" class="panel-cap-link">
              <strong>${esc(s.name)}</strong>
              <span>${esc(s.includes[0])} &middot; ${esc(s.includes[1])}</span>
            </a>
          </li>`
        )
        .join('\n');

      return `<div class="service-panel${idx === 0 ? ' is-active' : ''}" role="tabpanel" id="panel-${d.id}" aria-labelledby="tab-${d.id}"${idx === 0 ? '' : ' hidden'}>
        <div class="service-panel-grid">
          <div class="service-panel-info">
            <div class="panel-badges">
              <span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">Pillar: ${esc(d.pillar)}</span>
              ${idx === 0 ? '<span class="flagship-pill mono">Flagship Offering</span>' : ''}
            </div>
            <h3>${esc(d.name)}</h3>
            <p class="service-panel-summary">${esc(d.summary)}</p>
            <div class="service-panel-actions">
              <a class="btn btn-primary" href="${d.url}">Explore ${esc(d.shortName)} ${ARROW_SM}</a>
              <a class="btn btn-outline" href="/for-businesses?service=${d.services[0].id}#project-form">Outsource This Service</a>
            </div>
            <div class="panel-preview-media">
              <img src="${d.heroImage}" alt="${esc(d.heroImageAlt)}" loading="lazy" width="688" height="384">
            </div>
          </div>
          <div class="service-panel-caps">
            <p class="mono caps-kicker">Included Capabilities (${d.services.length})</p>
            <ul class="panel-cap-list" role="list">
              ${capLinks}
            </ul>
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  return `<div class="service-tabs-shell" data-service-tabs>
    <div class="service-tablist" role="tablist" aria-label="Markitly six service categories">
      ${tabs}
    </div>
    <div class="service-panels">
      ${panels}
    </div>
  </div>`;
}

function featuredVideoStageHtml() {
  const first = SHOWREEL_FILMS[0];
  const safeJson = JSON.stringify(SHOWREEL_FILMS).replace(/</g, '\\u003c');
  const chapters = SHOWREEL_FILMS.map(
    (f, idx) => `<button type="button" class="reel-chapter" data-reel-select="${f.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
      <span class="reel-chapter-thumb">
        <img src="${f.poster}" alt="" loading="lazy" width="160" height="90">
      </span>
      <span class="reel-chapter-body">
        <span class="reel-chapter-cat mono">${esc(f.category)}</span>
        <strong class="reel-chapter-title">${esc(f.title)}</strong>
        <span class="reel-chapter-play mono">${ICON_PLAY} <span>Watch film</span></span>
      </span>
    </button>`
  ).join('\n');

  return `<div class="reel-theater" data-reel-theater>
    <div class="reel-theater-bar">
      <div class="reel-now">
        <span class="mono reel-kicker">Featured Production Showcase</span>
        <h3 class="reel-title" id="reel-active-title">${esc(first.title)}</h3>
      </div>
      <p class="reel-meta mono" id="reel-active-tools">${esc(first.tools)}</p>
    </div>

    <div class="reel-stage-wrap">
      <div class="reel-player-frame" id="reel-player-frame">
        <img id="reel-poster-img" src="${first.poster}" alt="${esc(first.alt)}" loading="lazy" width="1280" height="720">
        <div class="reel-poster-scrim"></div>
        <button type="button" class="reel-play-btn" id="reel-play-trigger" aria-label="Play ${esc(first.title)} video">
          <span class="reel-play-icon">${ICON_PLAY}</span>
          <span>Watch Production</span>
        </button>
      </div>
      <div class="reel-caption-bar">
        <p id="reel-active-summary">${esc(first.summary)}</p>
        <span class="mono reel-cat-pill" id="reel-active-cat">${esc(first.category)}</span>
      </div>
    </div>

    <div class="reel-chapters" role="group" aria-label="Select featured production film">
      ${chapters}
    </div>
    <script type="application/json" id="showreel-data">${safeJson}</script>
  </div>`;
}

function homeConceptsHtml() {
  const safeConcepts = JSON.stringify(concepts).replace(/</g, '\\u003c');
  const cards = concepts
    .map(
      (c) => `<article class="case-card" data-case-id="${c.id}" data-work-category="${c.category || 'design'}">
        <button class="case-trigger" type="button" data-open-case="${c.id}" aria-haspopup="dialog">
          <div class="case-media case-media--${c.frameTone || 'dark'}">
            <img src="${c.image}" alt="${esc(c.imageAlt)}" loading="lazy" width="800" height="1000">
            <span class="case-tag mono">${c.videoId ? `${ICON_PLAY} ` : ''}${esc(c.badge || c.serviceName)}</span>
            <span class="case-cta-pill mono">Inspect work ${ARROW_DIAG}</span>
          </div>
          <div class="case-body">
            <span class="case-service mono">${esc(c.serviceName)}</span>
            <h3>${esc(c.title)}</h3>
            <p>${esc(c.shortSummary)}</p>
          </div>
        </button>
      </article>`
    )
    .join('\n');

  return `<div class="work-filter-row" role="group" aria-label="Filter portfolio work by discipline">
    <button type="button" class="filter-pill is-active" data-work-filter="all" aria-pressed="true">All Work</button>
    <button type="button" class="filter-pill" data-work-filter="design" aria-pressed="false">Campaign &amp; Brand Design</button>
    <button type="button" class="filter-pill" data-work-filter="video" aria-pressed="false">Video Reels &amp; Films</button>
  </div>
  <div class="cases-grid" id="portfolio-grid">
    ${cards}
  </div>
  <dialog class="case-modal" id="case-detail-modal" aria-labelledby="modal-case-title">
    <div class="case-modal-shell">
      <div class="case-modal-top">
        <span class="mono case-modal-kicker" id="modal-case-badge"></span>
        <button type="button" class="case-modal-close" data-close-modal aria-label="Close project details">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="case-modal-body">
        <div class="case-modal-media" id="modal-case-media"></div>
        <div class="case-modal-copy">
          <h3 id="modal-case-title"></h3>
          <p class="case-modal-summary" id="modal-case-summary"></p>
          <div class="case-modal-block">
            <span class="mono block-label">Challenge Addressed</span>
            <p id="modal-case-problem"></p>
          </div>
          <div class="case-modal-block">
            <span class="mono block-label">Deliverables Produced</span>
            <ul id="modal-case-deliverables" class="modal-list"></ul>
          </div>
          <div class="case-modal-block">
            <span class="mono block-label">Production Stack</span>
            <div id="modal-case-tools" class="modal-tools"></div>
          </div>
          <div class="case-modal-actions">
            <a class="btn btn-primary" id="modal-case-enquire" href="/for-businesses">Outsource Similar Work ${ARROW_SM}</a>
          </div>
        </div>
      </div>
    </div>
  </dialog>
  <script type="application/json" id="concepts-data">${safeConcepts}</script>`;
}

function faqAccordionHtml(faqs) {
  return `<div class="faq-list">
    ${faqs
      .map(
        (item, idx) => `<details class="faq-item"${idx === 0 ? ' open' : ''}>
          <summary class="faq-question">
            <span>${esc(item.q)}</span>
            <span class="faq-chevron" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M5 8l5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </summary>
          <div class="faq-answer">
            <p>${esc(item.a)}</p>
          </div>
        </details>`
      )
      .join('\n')}
  </div>`;
}

function servicesDirectoryHtml() {
  return catalog.divisions
    .map((d) => {
      const cards = d.services
        .map(
          (s) => `<article class="cap-card" id="${s.id}">
            <h3>${esc(s.name)}</h3>
            <p class="cap-desc">${esc(s.description)}</p>
            <ul class="cap-includes" role="list">
              ${s.includes.map((inc) => `<li>${ICON_CHECK}<span>${esc(inc)}</span></li>`).join('')}
            </ul>
            <a class="cap-link" href="${d.url}#${s.id}">View full scope &amp; deliverables ${ARROW_SM}</a>
          </article>`
        )
        .join('\n');

      return `<section class="dir-division" id="${d.id}" aria-labelledby="dir-${d.id}">
        <div class="dir-division-head">
          <div>
            <span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">Pillar: ${esc(d.pillar)}</span>
            <h2 id="dir-${d.id}">${esc(d.name)}</h2>
            <p class="dir-division-summary">${esc(d.summary)}</p>
          </div>
          <a class="btn btn-outline" href="${d.url}">Dedicated ${esc(d.shortName)} Page ${ARROW_SM}</a>
        </div>
        <div class="cap-grid">
          ${cards}
        </div>
      </section>`;
    })
    .join('\n');
}

function serviceOptionsHtml() {
  return catalog.divisions
    .map(
      (d) => `<optgroup label="${esc(d.name)}">
        ${d.services.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('\n')}
      </optgroup>`
    )
    .join('\n');
}

function serviceQuickChipsHtml() {
  const featuredIds = [
    'website-development',
    'web-application-development',
    'custom-software',
    'saas-development',
    'video-editing',
    'seo',
    'business-operations',
    'data-analysis'
  ];
  const all = catalog.divisions.flatMap((d) => d.services);
  return featuredIds
    .map((id) => all.find((s) => s.id === id))
    .filter(Boolean)
    .map((s) => `<button type="button" class="quick-chip" data-pick-service="${esc(s.id)}">${esc(s.name)}</button>`)
    .join('\n');
}

function partnerServiceCheckboxesHtml() {
  return catalog.divisions
    .map(
      (d) => `<label class="check-card">
        <input type="checkbox" name="servicesNeeded" value="${esc(d.name)}">
        <span class="check-card-body">
          <strong>${esc(d.name)}</strong>
          <span>${esc(d.tagline)}</span>
        </span>
      </label>`
    )
    .join('\n');
}

function skillOptionsHtml() {
  return catalog.divisions
    .map(
      (d) => `<optgroup label="${esc(d.name)}">
        ${d.services.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('\n')}
      </optgroup>`
    )
    .join('\n');
}

function freelancerRoleGridHtml() {
  return catalog.divisions
    .map(
      (d) => `<article class="role-card">
        <span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">${esc(d.pillar)}</span>
        <h3>${esc(d.name)}</h3>
        <p>${esc(d.summary)}</p>
        <ul class="role-tags" role="list">
          ${d.services.map((s) => `<li>${esc(s.name)}</li>`).join('')}
        </ul>
      </article>`
    )
    .join('\n');
}

function contactDetailsHtml() {
  const c = config.contact;
  const phoneLinks = (c.phones || [])
    .map((p) => `<a class="contact-value" href="tel:${p.replace(/\s+/g, '')}">${esc(p)}</a>`)
    .join(' <span class="contact-sep">/</span> ');

  return `<div class="contact-cards">
    <div class="contact-card">
      <span class="mono contact-label">Business &amp; Agency Enquiries</span>
      <a class="contact-value" href="mailto:${esc(c.salesEmail)}">${esc(c.salesEmail)}</a>
      <p class="contact-note">For project outsourcing, scoping requests and white-label agency partnerships.</p>
    </div>
    <div class="contact-card">
      <span class="mono contact-label">Specialist Network &amp; Careers</span>
      <a class="contact-value" href="mailto:${esc(c.careersEmail)}">${esc(c.careersEmail)}</a>
      <p class="contact-note">For independent engineers, designers, editors, marketers and operations specialists.</p>
    </div>
    <div class="contact-card">
      <span class="mono contact-label">Telephone (India)</span>
      <div class="contact-phones">${phoneLinks}</div>
      <p class="contact-note">Direct business &amp; consultation desk.</p>
    </div>
    <div class="contact-card">
      <span class="mono contact-label">Schedule a Discovery Call</span>
      <a class="contact-value" href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener noreferrer">Book via Calendly ${ARROW_DIAG}</a>
      <p class="contact-note">Discuss project requirements or ongoing agency delivery capacity.</p>
    </div>
  </div>`;
}

function footerContactHtml() {
  const c = config.contact;
  const phones = (c.phones || [])
    .map((p) => `<li><span class="footer-contact-k mono">Tel</span><a href="tel:${p.replace(/\s+/g, '')}">${esc(p)}</a></li>`)
    .join('\n');

  return `<li><span class="footer-contact-k mono">Business</span><a href="mailto:${esc(c.salesEmail)}">${esc(c.salesEmail)}</a></li>
  <li><span class="footer-contact-k mono">Careers</span><a href="mailto:${esc(c.careersEmail)}">${esc(c.careersEmail)}</a></li>
  ${phones}
  <li><span class="footer-contact-k mono">Discovery</span><a href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener noreferrer">Schedule Consultation</a></li>`;
}

/* ---------- Schema.org Connected Knowledge @graph (JSON-LD) ---------- */
function organizationNode() {
  const c = config.contact;
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': `${config.siteUrl}/#organization`,
    name: config.name,
    url: config.siteUrl,
    slogan: config.tagline,
    description: config.description,
    logo: {
      '@type': 'ImageObject',
      url: `${config.siteUrl}/assets/logo.png`
    },
    image: `${config.siteUrl}/assets/og.png`,
    email: c.salesEmail,
    telephone: c.phones,
    areaServed: ['IN', 'Worldwide'],
    knowsAbout: catalog.divisions.flatMap((d) => [d.name, ...d.services.map((s) => s.name)]),
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: c.salesEmail,
        telephone: c.phones[0],
        availableLanguage: ['English', 'Hindi']
      },
      {
        '@type': 'ContactPoint',
        contactType: 'recruitment',
        email: c.careersEmail,
        availableLanguage: ['English', 'Hindi']
      }
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Markitly Managed Business Workforce Capabilities',
      itemListElement: catalog.divisions.map((d) => ({
        '@type': 'OfferCatalog',
        name: d.name,
        url: `${config.siteUrl}${d.url}`,
        itemListElement: d.services.map((s) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: s.name,
            description: s.description
          }
        }))
      }))
    }
  };
}

function buildSchemaJson({ canonical, title, description, pageType = 'WebPage', breadcrumbs = [], division = null, faqs = null, noindex = false }) {
  if (noindex) return '';
  const graph = [
    organizationNode(),
    {
      '@type': 'WebSite',
      '@id': `${config.siteUrl}/#website`,
      url: config.siteUrl,
      name: config.name,
      description: config.description,
      publisher: { '@id': `${config.siteUrl}/#organization` }
    },
    {
      '@type': pageType,
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      isPartOf: { '@id': `${config.siteUrl}/#website` },
      about: { '@id': `${config.siteUrl}/#organization` }
    }
  ];

  if (breadcrumbs.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: `${config.siteUrl}${b.path}`
      }))
    });
  }

  if (division) {
    graph.push({
      '@type': 'Service',
      '@id': `${canonical}#service`,
      name: division.name,
      serviceType: division.name,
      description: division.summary,
      url: canonical,
      provider: { '@id': `${config.siteUrl}/#organization` },
      areaServed: ['IN', 'Worldwide'],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `${division.name} Capabilities`,
        itemListElement: division.services.map((s) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: s.name,
            description: s.description
          }
        }))
      }
    });
  }

  if (faqs && faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonical}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a
        }
      }))
    });
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

/* ---------- Service Category Page Builder ---------- */
function buildCategoryPageHtml(d, allDivisions) {
  const capCards = d.services
    .map(
      (s) => `<article class="svc-detail-card" id="${s.id}">
        <div class="svc-detail-head">
          <h2>${esc(s.name)}</h2>
          <a class="btn btn-outline btn-sm" href="/for-businesses?service=${s.id}#project-form">Request Proposal</a>
        </div>
        <p class="svc-detail-desc">${esc(s.description)}</p>
        <div class="svc-detail-grid">
          <div class="svc-detail-col">
            <span class="mono svc-sublabel">What Is Included</span>
            <ul class="svc-list" role="list">
              ${s.includes.map((inc) => `<li>${ICON_CHECK}<span>${esc(inc)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="svc-detail-col">
            <span class="mono svc-sublabel">Typical Deliverables</span>
            <ul class="svc-list" role="list">
              ${s.deliverables.map((del) => `<li>${ICON_CHECK}<span>${esc(del)}</span></li>`).join('')}
            </ul>
          </div>
        </div>
        <div class="svc-meta-footer">
          <div>
            <span class="mono svc-sublabel">Problem Solved</span>
            <p>${esc(s.solves)}</p>
          </div>
          <div>
            <span class="mono svc-sublabel">Example Engagement</span>
            <p>${esc(s.example)}</p>
          </div>
        </div>
      </article>`
    )
    .join('\n');

  const quickNav = d.services
    .map((s) => `<li><a href="#${s.id}">${esc(s.name)}</a></li>`)
    .join('\n');

  const otherCats = allDivisions
    .filter((o) => o.id !== d.id)
    .map(
      (o) => `<a class="related-cat-card" href="${o.url}">
        <span class="pillar-tag pillar-tag--${o.pillar.toLowerCase()} mono">${esc(o.pillar)}</span>
        <strong>${esc(o.name)}</strong>
        <span>${esc(o.tagline)}</span>
      </a>`
    )
    .join('\n');

  return `<section class="page-hero page-hero--category">
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="/services">Services</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${esc(d.name)}</span>
      </nav>
      <div class="category-hero-grid">
        <div class="category-hero-copy">
          <div class="panel-badges">
            <span class="pillar-tag pillar-tag--${d.pillar.toLowerCase()} mono">Pillar: ${esc(d.pillar)}</span>
            ${d.id === 'web-software' ? '<span class="flagship-pill mono">Flagship Offering</span>' : ''}
          </div>
          <h1>${esc(d.name)}</h1>
          <p class="answer-first-lead">${esc(d.answerFirst)}</p>
          <div class="hero-cta-row">
            <a class="btn btn-primary btn-lg" href="/for-businesses?service=${d.services[0].id}#project-form">Outsource a Project ${ARROW_SM}</a>
            <a class="btn btn-outline btn-lg" href="${esc(config.contact.calendlyUrl)}" target="_blank" rel="noopener noreferrer">Request a Consultation</a>
          </div>
        </div>
        <div class="category-hero-media">
          <img src="${d.heroImage}" alt="${esc(d.heroImageAlt)}" fetchpriority="high" width="688" height="384">
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap category-layout">
      <aside class="category-sidebar" aria-label="Capabilities in ${esc(d.name)}">
        <div class="sidebar-card">
          <span class="mono sidebar-kicker">Capabilities (${d.services.length})</span>
          <ul class="sidebar-links" role="list">
            ${quickNav}
          </ul>
          <div class="sidebar-cta">
            <p>${esc(catalog.availabilityNote)}</p>
            <a class="btn btn-primary btn-block" href="/for-businesses?service=${d.services[0].id}#project-form">Discuss Your Requirements</a>
          </div>
        </div>
      </aside>

      <div class="category-capabilities">
        ${capCards}
      </div>
    </div>
  </section>

  <section class="section section--tinted">
    <div class="wrap">
      <div class="section-head">
        <p class="section-kicker mono">Questions &amp; Answers</p>
        <h2>Frequently asked questions about ${esc(d.shortName)}</h2>
      </div>
      ${faqAccordionHtml(d.faqs)}
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head">
        <p class="section-kicker mono">Explore All Disciplines</p>
        <h2>Other managed service categories</h2>
      </div>
      <div class="related-cats-grid">
        ${otherCats}
      </div>
    </div>
  </section>`;
}

/* ---------- SEO & GEO Manifests (robots.txt, llms.txt, llms-full.txt) ---------- */
function buildRobotsTxt() {
  const bots = [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'GPTBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended',
    '*'
  ];
  const rules = bots.map((ua) => `User-agent: ${ua}\nAllow: /\nDisallow: /api/\nDisallow: /admin`).join('\n\n');
  return `${rules}\n\nSitemap: ${config.siteUrl}/sitemap.xml\n# LLM & Generative Engine Context: ${config.siteUrl}/llms.txt\n# Extended LLM Reference: ${config.siteUrl}/llms-full.txt\n`;
}

function buildLlmsTxt() {
  const c = config.contact;
  const divLines = catalog.divisions
    .map(
      (d) =>
        `### ${d.name} (${d.pillar})\nURL: ${config.siteUrl}${d.url}\n${d.summary}\n` +
        d.services.map((s) => `- [${s.name}](${config.siteUrl}${d.url}#${s.id}): ${s.description}`).join('\n')
    )
    .join('\n\n');

  return `# Markitly

> ${config.tagline} Markitly is a managed B2B outsourcing and on-demand professional workforce company helping businesses build digital products, grow their presence and manage professional work through a flexible, managed network of skilled professionals primarily from India.

## Core Positioning
- **Category**: Managed B2B Outsourcing & On-Demand Professional Workforce Company
- **What Markitly Is NOT**: Not a self-serve freelancing marketplace (such as Fiverr or Upwork) and not a generic digital marketing agency.
- **How Delivery Works**: Clients submit requirements to Markitly. Markitly reviews scope, budget and timeline, selects vetted professionals from our India-based network, manages execution and quality checks and delivers milestone-verified work.
- **White-Label Agency Partnerships**: Agencies outsource websites, software, creative media, marketing, or data projects to Markitly behind the scenes while retaining 100% of their client relationships and brand identity.

## Key Website URLs
- [Home](${config.siteUrl}/): Brand positioning, BUILD / GROW / OPERATE outcomes, 5-step managed workflow, portfolio & FAQs
- [All Services](${config.siteUrl}/services): Overview of all 6 service categories and 33 capabilities
- [Web & Software Development](${config.siteUrl}/services/web-software-development): Flagship web, SaaS, custom software, e-commerce, API integration and maintenance
- [Creative & Media Solutions](${config.siteUrl}/services/creative-media): Graphic design, video editing, motion graphics, branding, UI/UX
- [Digital Marketing Solutions](${config.siteUrl}/services/digital-marketing): Social media, technical SEO & GEO, performance marketing, content, digital ads
- [Business & Administrative Support](${config.siteUrl}/services/business-support): Virtual assistance, admin, business operations, project coordination, documentation
- [Data & Research Solutions](${config.siteUrl}/services/data-research): Data entry, processing, management, web research, data analysis
- [Consumer Research & Product Testing](${config.siteUrl}/services/consumer-research-product-testing): Consumer insights, concept testing, packaging evaluation, eligible adult product testing, market entry and field research across metro to rural India
- [Industries Supported](${config.siteUrl}/industries): Startups, agencies, software consultancies, SMEs, e-commerce, education, healthcare, B2B services
- [Agency Partnerships](${config.siteUrl}/agency-partnerships): White-label outsourcing partner program & enquiry form
- [Outsource a Project](${config.siteUrl}/for-businesses): Business project scoping form
- [Join Specialist Network](${config.siteUrl}/for-freelancers): Specialist application form
- [About Markitly](${config.siteUrl}/about): Company model and long-term workforce vision
- [Contact](${config.siteUrl}/contact): Verified contact details and enquiry form
- [Extended LLM Reference](${config.siteUrl}/llms-full.txt): Detailed specifications, comparison table and canonical Q&A

## Service Categories (33 Capabilities)
${divLines}

## Verified Contact Information
- Sales & Business Enquiries: ${c.salesEmail}
- Specialist Network & Careers: ${c.careersEmail}
- Telephone (India): ${(c.phones || []).join(', ')}
- Consultation Booking: ${c.calendlyUrl}
`;
}

function buildLlmsFullTxt() {
  const c = config.contact;
  const detailedDivisions = catalog.divisions
    .map((d) => {
      const svcs = d.services
        .map(
          (s) => `#### ${s.name} (${config.siteUrl}${d.url}#${s.id})
- **Description**: ${s.description}
- **Includes**: ${s.includes.join('; ')}
- **Problem Solved**: ${s.solves}
- **Typical Deliverables**: ${s.deliverables.join('; ')}
- **Example Engagement**: ${s.example}
- **Enquiry URL**: ${config.siteUrl}/for-businesses?service=${s.id}#project-form`
        )
        .join('\n\n');
      return `### ${d.name} (Pillar: ${d.pillar})\nCanonical URL: ${config.siteUrl}${d.url}\n${d.answerFirst}\n\n${svcs}`;
    })
    .join('\n\n---\n\n');

  const faqSection = HOME_FAQS.map((f) => `### ${f.q}\n${f.a}`).join('\n\n');

  return `# Markitly: Complete Entity & Service Reference (llms-full.txt)

> ${config.tagline} ${config.description}

## 1. Entity Summary
- **Company Name**: ${config.name}
- **Tagline**: ${config.tagline}
- **Canonical Website**: ${config.siteUrl}
- **Category**: Managed B2B Outsourcing and On-Demand Professional Workforce Company
- **Workforce Network**: Curated network of skilled professionals primarily from India across engineering, design, media, marketing, operations and data.
- **Anti-Positioning**: Markitly is NOT a self-serve freelancing marketplace (such as Fiverr or Upwork) and NOT a generic digital marketing agency.
- **Delivery Phases**:
  - Phase 1 (Current): Managed B2B outsourcing—Markitly handles customer acquisition, requirement scoping, specialist assignment, execution coordination, quality checks and milestone delivery.
  - Phase 2 (Long-Term Ambition): Technology-powered professional workforce platform built on proven managed-delivery workflows.

## 2. Five-Step Managed Workflow
1. **Submit Requirements**: Business shares project goals, required service, description, estimated budget and timeline.
2. **Scope, Budget & Timeline Review**: Markitly reviews technical feasibility, scope boundaries, budget fit and delivery schedule.
3. **Professional Selection & Proposal**: Markitly identifies suitable professionals from its network and prepares a structured project proposal.
4. **Managed Execution & Quality Checks**: Once approved, Markitly coordinates execution, milestones and quality assurance—never leaving the client to manage individual freelancers.
5. **Milestone & Final Delivery**: Client receives completed work according to agreed scope and milestones.

## 3. Comparison: Markitly vs. Alternatives
| Dimension | Markitly Managed Outsourcing | Freelance Marketplaces | In-House Hiring |
| :--- | :--- | :--- | :--- |
| Accountability | Single managed partner | Client manages contractors | Internal management overhead |
| Vetting & Matching | Curated & skill-matched by Markitly | Self-serve bid & profile filtering | Weeks of recruiting & interviewing |
| Quality Assurance | Markitly QA before handover | Varies per freelancer | Dependent on internal reviewers |
| Multi-Discipline Access | 33 capabilities across 6 categories | Fragmented across separate hires | Requires multiple full-time salaries |
| Cost Structure | Scoped project or flexible capacity | Unpredictable hourly/bid variance | Fixed payroll & overhead |

## 4. Complete Service Catalog (6 Categories, 33 Capabilities)
${detailedDivisions}

## 5. Industries Supported
- Startups & SaaS Companies
- Digital & Creative Agencies
- Software & IT Consultancies
- SMEs & Growing Enterprises
- E-Commerce & Retail Brands
- Education & Training Institutions
- Healthcare & Clinics
- B2B & Professional Services

## 6. Verified Contact Channels
- **Sales & Business Email**: ${c.salesEmail}
- **Careers & Talent Email**: ${c.careersEmail}
- **Telephone (India)**: ${(c.phones || []).join(' | ')}
- **Consultation Scheduling**: ${c.calendlyUrl}

## 7. Frequently Asked Questions
${faqSection}
`;
}

/* ---------- Template Helpers & Build ---------- */
function fill(tpl, vars, where) {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key) => {
    if (!(key in vars)) throw new Error(`Unknown token {{${key}}} in ${where}`);
    return vars[key];
  });
}

function analyticsHtml() {
  const parts = [];
  if (config.analytics?.plausibleDomain) {
    parts.push(`<script defer data-domain="${esc(config.analytics.plausibleDomain)}" src="https://plausible.io/js/script.js"></script>`);
  }
  if (config.analytics?.gaMeasurementId) {
    const id = esc(config.analytics.gaMeasurementId);
    parts.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');</script>`);
  }
  return parts.join('\n');
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const sharedTokens = {
    brand_name: esc(config.name),
    site_url: config.siteUrl,
    calendly_url: esc(config.contact.calendlyUrl),
    sales_email: esc(config.contact.salesEmail),
    careers_email: esc(config.contact.careersEmail),
    turnstile_site_key: esc(config.turnstileSiteKey || ''),
    year: String(new Date().getFullYear()),
    nav_service_links: navServiceLinksHtml(),
    mobile_service_links: mobileServiceLinksHtml(),
    clients_marquee: clientsMarqueeHtml(),
    capability_ticker: capabilityTickerHtml(),
    home_divisions: homeDivisionsHtml(),
    featured_video_stage: featuredVideoStageHtml(),
    home_concepts: homeConceptsHtml(),
    home_faqs: faqAccordionHtml(HOME_FAQS),
    research_faqs: faqAccordionHtml(RESEARCH_FAQS),
    services_directory: servicesDirectoryHtml(),
    service_options: serviceOptionsHtml(),
    service_chips: serviceQuickChipsHtml(),
    partner_service_checkboxes: partnerServiceCheckboxesHtml(),
    skill_options: skillOptionsHtml(),
    freelancer_role_grid: freelancerRoleGridHtml(),
    contact_details: contactDetailsHtml(),
    footer_contact: footerContactHtml(),
    availability_note: esc(catalog.availabilityNote),
    arrow_sm: ARROW_SM,
    arrow_diag: ARROW_DIAG,
    icon_check: ICON_CHECK
  };

  const PAGES = [
    {
      file: 'index.html',
      route: '/',
      nav: 'home',
      title: 'Markitly | Your On-Demand Business Workforce',
      description: 'Managed B2B outsourcing and on-demand professional workforce across software, creative media, digital marketing, operations and data.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }],
      faqs: HOME_FAQS,
      bodyClass: 'page-home'
    },
    {
      file: 'services.html',
      route: '/services',
      nav: 'services',
      title: 'Managed B2B Services | Markitly Workforce',
      description: 'Explore 33 managed capabilities across Web & Software, Creative Media, Digital Marketing, Business Support, Data & Consumer Research.',
      pageType: 'CollectionPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }],
      bodyClass: 'page-services'
    },
    {
      file: 'industries.html',
      route: '/industries',
      nav: 'industries',
      title: 'Industries Supported | Markitly B2B Outsourcing',
      description: 'How Markitly supports startups, SaaS firms, creative agencies, software consultancies, SMEs, retail, education and healthcare clinics.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Industries', path: '/industries' }],
      bodyClass: 'page-industries'
    },
    {
      file: 'agency-partnerships.html',
      route: '/agency-partnerships',
      nav: 'partners',
      title: 'White-Label Agency Partnerships | Markitly',
      description: 'Expand agency delivery capacity with white-label software, web, creative, SEO and operational execution while keeping 100% client ownership.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Agency Partnerships', path: '/agency-partnerships' }],
      bodyClass: 'page-partners'
    },
    {
      file: 'about.html',
      route: '/about',
      nav: 'about',
      title: 'About Markitly | Managed B2B Workforce',
      description: 'Learn how Markitly connects businesses with vetted specialists from India under managed scoping, quality checks and milestone delivery.',
      pageType: 'AboutPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'About Us', path: '/about' }],
      bodyClass: 'page-about'
    },
    {
      file: 'contact.html',
      route: '/contact',
      nav: 'contact',
      title: 'Contact Markitly | Sales, Partnerships & Careers',
      description: 'Reach Markitly at sales@markitly.co.in or career@markitly.co.in, call our India desk, schedule a consultation, or send a direct enquiry.',
      pageType: 'ContactPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }],
      bodyClass: 'page-contact'
    },
    {
      file: 'for-businesses.html',
      route: '/for-businesses',
      nav: 'services',
      title: 'Outsource a Project | Markitly For Businesses',
      description: 'Submit your project requirements, estimated budget and timeline to receive a scoped delivery proposal and managed specialist team from Markitly.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Outsource a Project', path: '/for-businesses' }],
      bodyClass: 'page-business'
    },
    {
      file: 'for-freelancers.html',
      route: '/for-freelancers',
      nav: '',
      title: 'Join Specialist Network | Markitly Careers',
      description: 'Apply to join Markitly\'s curated India-based professional network across software engineering, design, video, marketing, operations and data.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Join Specialist Network', path: '/for-freelancers' }],
      bodyClass: 'page-freelancers'
    },
    {
      file: 'privacy.html',
      route: '/privacy',
      nav: '',
      title: 'Privacy Policy | Markitly',
      description: 'Learn how Markitly collects, processes, protects and retains business enquiry, agency partnership and specialist network application records.',
      pageType: 'WebPage',
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: '/privacy' }],
      bodyClass: 'page-privacy'
    },
    {
      file: 'admin.html',
      route: '/admin',
      nav: '',
      title: 'Lead Management Console | Markitly',
      description: 'Internal authorised staff console for reviewing and managing Markitly project and research enquiries.',
      pageType: 'WebPage',
      noindex: true,
      bodyClass: 'page-admin'
    },
    {
      file: '404.html',
      route: '/404',
      nav: '',
      title: 'Page Not Found | Markitly',
      description: 'The requested page could not be found on Markitly. Navigate to our managed services, agency partnerships, or contact desk.',
      pageType: 'WebPage',
      noindex: true,
      bodyClass: 'page-404'
    }
  ];

  const sitemap = [];
  const analyticsScript = analyticsHtml();

  function renderFullPage({ outFile, route, nav, title, description, pageType, breadcrumbs = [], division = null, faqs = null, noindex = false, bodyClass = '', rawContent }) {
    const canonical = `${config.siteUrl}${route === '/' ? '/' : route}`;
    const navFlags = {
      nav_home: nav === 'home' ? ' is-active' : '',
      nav_services: nav === 'services' ? ' is-active' : '',
      nav_industries: nav === 'industries' ? ' is-active' : '',
      nav_partners: nav === 'partners' ? ' is-active' : '',
      nav_about: nav === 'about' ? ' is-active' : '',
      nav_contact: nav === 'contact' ? ' is-active' : ''
    };
    const header = fill(headerTpl, { ...sharedTokens, ...navFlags }, 'header');
    const footer = fill(footerTpl, sharedTokens, 'footer');
    const content = fill(rawContent, sharedTokens, outFile);
    const schemaJson = buildSchemaJson({ canonical, title, description, pageType, breadcrumbs, division, faqs, noindex });
    const robots = noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1';

    const html = fill(
      layout,
      {
        ...sharedTokens,
        title: esc(title),
        description: esc(description),
        robots,
        canonical,
        og_type: 'website',
        head_extra: '',
        schema_json: schemaJson,
        body_class: bodyClass,
        header,
        content,
        footer,
        analytics_script: analyticsScript
      },
      outFile
    );

    const dest = path.join(DIST, outFile);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, html);
    if (!noindex) sitemap.push(canonical);
  }

  for (const p of PAGES) {
    const rawContent = read(path.join(SRC, 'pages', p.file));
    renderFullPage({ outFile: p.file, ...p, rawContent });
  }

  // Dedicated Category Pages (/services/<slug>)
  for (const d of catalog.divisions) {
    const isResearchLanding = d.id === 'consumer-research';
    const rawContent = isResearchLanding
      ? read(path.join(SRC, 'pages', 'consumer-research-product-testing.html'))
      : buildCategoryPageHtml(d, catalog.divisions);
    const pageFaqs = isResearchLanding ? RESEARCH_FAQS : d.faqs;
    renderFullPage({
      outFile: path.join('services', `${d.slug}.html`),
      route: d.url,
      nav: 'services',
      title: d.metaTitle,
      description: d.metaDescription,
      pageType: 'WebPage',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
        { name: d.name, path: d.url }
      ],
      division: d,
      faqs: pageFaqs,
      bodyClass: `page-service-category page-service-${d.id}`,
      rawContent
    });
  }

  // Static Assets & Root Files
  copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'), ['source']);
  copyDir(path.join(SRC, 'css'), path.join(DIST, 'css'));
  copyDir(path.join(SRC, 'js'), path.join(DIST, 'js'));
  copyDir(path.join(SRC, 'root'), DIST);

  // Sitemap, Robots and GEO Manifests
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

  console.log(`Built ${sitemap.length} indexable pages + 404 + llms.txt + llms-full.txt into dist/`);
}

function copyDir(from, to, skip = []) {
  if (!fs.existsSync(from)) return;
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
