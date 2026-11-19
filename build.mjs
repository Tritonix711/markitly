// Markitly static site builder. Zero dependencies.
// Usage: node build.mjs -> writes ./dist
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

/* ---------- navigation ---------- */
const NAV = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'services', label: 'Services', href: '/services' },
  { id: 'businesses', label: 'For Businesses', href: '/for-businesses' },
  { id: 'freelancers', label: 'For Freelancers', href: '/for-freelancers' },
  { id: 'about', label: 'About Us', href: '/about' },
  { id: 'contact', label: 'Contact', href: '/contact' }
];

const navHtml = (active) =>
  NAV.map(
    (n) =>
      `<li><a href="${n.href}"${n.id === active ? ' aria-current="page"' : ''}>${n.label}</a></li>`
  ).join('\n          ');

/* ---------- custom Neo-Industrial geometric icons ---------- */
const arrow =
  '<svg class="arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 10h13M11 4.5L16.5 10 11 15.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square"/></svg>';

const arrowSm =
  '<svg class="arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M2.5 8h10.5M9 3.5L13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>';

const arrowDiag =
  '<svg class="arrow-diag" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 14L14 4M6 4h8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>';

const icons = {
  creative:
    '<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true" focusable="false"><circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="16" y="16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="13" cy="13" r="2.5" fill="currentColor"/></svg>',
  operations:
    '<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true" focusable="false"><rect x="4" y="5" width="28" height="26" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 13h28M14 13v18M4 22h28" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="17" y="16" width="11" height="3" fill="currentColor"/></svg>',
  digital:
    '<svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true" focusable="false"><rect x="4" y="6" width="28" height="20" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 12h28M13 30h10M18 26v4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 18h7M10 21.5h12" stroke="currentColor" stroke-width="1.6"/></svg>',
  contact:
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4" stroke="currentColor" stroke-width="1.6"/></svg>',
  match:
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="4" y="4" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="18" y="18" width="10" height="10" fill="currentColor"/><path d="M14 9h9v9M18 23H9v-9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  review:
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><rect x="5" y="4" width="22" height="24" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 16.5l4 4 8-8.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>',
  flex:
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><path d="M5 10h22M5 16h15M5 22h22" stroke="currentColor" stroke-width="1.6"/><rect x="21" y="13" width="6" height="6" fill="currentColor"/></svg>'
};

const DIVISION_MEDIA = {
  creative: {
    image: '/assets/work/creative-brand.jpg',
    secondary: '/assets/work/creative-video.jpg',
    alt: 'Studio photograph of a concept Swiss-grid brand print system and stationery',
    secondaryAlt: 'Studio photograph of a video editing workstation with colour-graded footage and timeline',
    caption: 'Print identity, posters, social creatives & multi-track video editing'
  },
  operations: {
    image: '/assets/work/operations-ledger.jpg',
    secondary: '/assets/work/studio-space.jpg',
    alt: 'Overhead editorial photograph of a clean accounting spreadsheet tablet, ledger notebook and archival folders',
    secondaryAlt: 'Minimalist architectural studio worktable in daylight',
    caption: 'Tally entry, monthly bookkeeping, Excel systems & document processing'
  },
  digital: {
    image: '/assets/work/digital-web.jpg',
    secondary: '/assets/work/studio-space.jpg',
    alt: 'Studio photograph of a graphite laptop displaying a clean modern website grid on travertine',
    secondaryAlt: 'Minimalist architectural studio worktable in daylight',
    caption: 'Business websites, web applications, SEO, social management & automation'
  }
};

/* ---------- homepage interactive service divisions ---------- */
function homeDivisions() {
  const rows = catalog.divisions
    .map((d, idx) => {
      const m = DIVISION_MEDIA[d.id];
      const active = idx === 0;
      return `
      <div class="div-item${active ? ' is-active' : ''}" data-div-item="${d.id}">
        <button class="div-trigger" type="button" aria-expanded="${active}" aria-controls="div-panel-${d.id}" data-div-trigger="${d.id}">
          <span class="div-num mono">${d.number}</span>
          <span class="div-icon">${icons[d.id]}</span>
          <span class="div-head-text">
            <span class="div-name">${esc(d.name)}</span>
            <span class="div-tags">${d.services.map((s) => esc(s.name)).join(' &middot; ')}</span>
          </span>
          <span class="div-count mono">${String(d.services.length).padStart(2, '0')} services</span>
        </button>
        <div class="div-body" id="div-panel-${d.id}">
          <p class="div-summary">${esc(d.summary)}</p>
          <ul class="div-sublist">
            ${d.services
              .map(
                (s) =>
                  `<li><a href="/services#${s.id}" data-track="home-service-link" data-service="${s.id}"><span>${esc(s.name)}</span>${arrowDiag}</a></li>`
              )
              .join('')}
          </ul>
          <div class="div-mobile-media">
            <img src="${m.image}" alt="${esc(m.alt)}" loading="lazy">
            <span class="mono">Concept visual</span>
          </div>
          <div class="div-foot">
            <a class="link-arrow" href="/services#${d.id}" data-track="service-directory-${d.id}">Explore ${esc(d.name)} ${arrowSm}</a>
            <a class="link-quiet mono" href="/for-businesses?service=${d.services[0].id}#project-form" data-track="home-div-enquire-${d.id}">Request project</a>
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  const stageSlides = catalog.divisions
    .map((d, idx) => {
      const m = DIVISION_MEDIA[d.id];
      return `
      <figure class="div-stage-slide${idx === 0 ? ' is-active' : ''}" data-div-slide="${d.id}">
        <div class="div-stage-frame">
          <img src="${m.image}" alt="${esc(m.alt)}" loading="lazy">
          <span class="specimen-badge mono">Concept Visual</span>
        </div>
        <figcaption class="div-stage-cap">
          <div class="div-stage-meta">
            <span class="mono">${d.number} / ${esc(d.name)}</span>
            <strong>${esc(m.caption)}</strong>
          </div>
          <a class="btn btn--ink btn--sm" href="/services#${d.id}" data-track="stage-explore-${d.id}">View scope ${arrowSm}</a>
        </figcaption>
      </figure>`;
    })
    .join('\n');

  return `<div class="divisions-grid" data-divisions>
    <div class="divisions-list">${rows}</div>
    <div class="divisions-stage" aria-live="polite">${stageSlides}</div>
  </div>`;
}

/* ---------- homepage concept showcase ---------- */
function homeConcepts() {
  const layoutClasses = ['case--tall', 'case--wide', 'case--wide', 'case--tall'];
  const cards = concepts
    .map(
      (c, i) => `
      <article class="case ${layoutClasses[i] || ''} reveal" data-case-id="${c.id}">
        <button class="case-trigger" type="button" data-open-case="${c.id}" aria-label="Inspect concept study: ${esc(c.title)}">
          <div class="case-media">
            <img src="${c.image}" alt="${esc(c.imageAlt)}" loading="lazy">
            <span class="case-badge mono">Concept Study</span>
            <span class="case-inspect mono">Inspect deliverable ${arrowDiag}</span>
          </div>
          <div class="case-meta">
            <div class="case-kicker">
              <span class="mono">${c.divisionNumber} / ${esc(c.serviceName)}</span>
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

/* ---------- services directory page ---------- */
function servicesDirectory() {
  return catalog.divisions
    .map((d) => {
      const m = DIVISION_MEDIA[d.id];
      const items = d.services
        .map((s, i) => {
          const searchBlob = `${d.name} ${s.name} ${s.description} ${s.includes.join(' ')} ${s.solves}`.toLowerCase();
          return `
        <article class="svc" id="${s.id}" data-svc-division="${d.id}" data-svc-search="${esc(searchBlob)}">
          <div class="svc-left">
            <span class="svc-index mono">${d.number}.${String(i + 1).padStart(2, '0')}</span>
            <h3>${esc(s.name)}</h3>
            <p class="svc-desc">${esc(s.description)}</p>
            <ul class="svc-includes" aria-label="Includes">${s.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          </div>
          <div class="svc-right">
            <dl class="svc-specs">
              <div>
                <dt class="mono">Problem it solves</dt>
                <dd>${esc(s.solves)}</dd>
              </div>
              <div>
                <dt class="mono">Typical deliverables</dt>
                <dd><ul>${s.deliverables.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></dd>
              </div>
              <div>
                <dt class="mono">Example scenario</dt>
                <dd>${esc(s.example)}</dd>
              </div>
            </dl>
            <div class="svc-foot">
              <a class="btn btn--outline btn--sm" href="/for-businesses?service=${s.id}#project-form" data-track="service-enquiry" data-service="${s.id}">Request ${esc(s.name.toLowerCase())} ${arrowSm}</a>
            </div>
          </div>
        </article>`;
        })
        .join('\n');

      return `
      <section class="division" id="${d.id}" data-division-section="${d.id}" aria-labelledby="${d.id}-title">
        <header class="division-banner">
          <div class="division-banner-copy">
            <div class="division-banner-top">
              <span class="division-num mono">${d.number}</span>
              <span class="division-icon">${icons[d.id]}</span>
              <span class="division-count mono">${String(d.services.length).padStart(2, '0')} capabilities</span>
            </div>
            <h2 id="${d.id}-title">${esc(d.name)}</h2>
            <p>${esc(d.summary)}</p>
          </div>
          <figure class="division-banner-media">
            <img src="${m.image}" alt="${esc(m.alt)}" loading="lazy">
            <figcaption class="mono">Concept visual &middot; ${esc(d.name)}</figcaption>
          </figure>
        </header>
        <div class="division-items">${items}</div>
      </section>`;
    })
    .join('\n');
}

/* ---------- aligned interactive grids for business & freelancer pages ---------- */
function serviceGrid() {
  return `<div class="cap-grid">${catalog.divisions
    .flatMap((d) =>
      d.services.map(
        (s) => `
      <a class="cap-cell" href="#project-form" data-pick-service="${s.id}" data-track="biz-pick-service" data-service="${s.id}">
        <span class="cap-div mono">${d.number} / ${esc(d.name.split(' ')[0])}</span>
        <span class="cap-name">${esc(s.name)}</span>
        <span class="cap-sub">${esc(s.includes.slice(0, 2).join(' · '))}</span>
        <span class="cap-go">${arrowDiag}</span>
      </a>`
      )
    )
    .join('')}</div>`;
}

const FREELANCER_SKILLS = [
  { name: 'Video editing', role: 'Video editors', area: 'Reels, Shorts & YouTube' },
  { name: 'Graphic design', role: 'Graphic designers', area: 'Posters, brands & ads' },
  { name: 'Web development', role: 'Web developers', area: 'Websites & web apps' },
  { name: 'Accounting', role: 'Accountants', area: 'Bookkeeping & ledgers' },
  { name: 'Tally operation', role: 'Tally operators', area: 'Vouchers & Tally Prime' },
  { name: 'Data entry', role: 'Data entry professionals', area: 'Records & Excel sheets' },
  { name: 'Digital marketing', role: 'Digital marketers', area: 'SEO & campaign support' },
  { name: 'Social media management', role: 'Social media managers', area: 'Planning & scheduling' },
  { name: 'Content writing', role: 'Content writers', area: 'Web, blog & ad copy' },
  { name: 'Virtual assistance', role: 'Virtual assistants', area: 'Docs & admin tasks' },
  { name: 'Other', role: 'Other skilled professionals', area: 'Automation & specialist work' }
];

function freelancerRoleGrid() {
  return `<div class="cap-grid cap-grid--roles">${FREELANCER_SKILLS.map(
    (sk, i) => `
    <a class="cap-cell" href="#apply" data-pick-skill="${esc(sk.name)}" data-track="freelancer-pick-skill">
      <span class="cap-div mono">${String(i + 1).padStart(2, '0')}</span>
      <span class="cap-name">${esc(sk.role)}</span>
      <span class="cap-sub">${esc(sk.area)}</span>
      <span class="cap-go">${arrowDiag}</span>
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
  return `<option value="">Select a service</option>${groups}<option value="not-sure">Not sure yet (help me scope)</option><option value="other">Other</option>`;
}

function serviceQuickChips() {
  return catalog.divisions
    .flatMap((d) => d.services.map((s) => `<button type="button" class="chip" data-chip-service="${s.id}">${esc(s.name)}</button>`))
    .join('');
}

function skillOptions() {
  return `<option value="">Select your primary skill</option>${FREELANCER_SKILLS.map(
    (s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`
  ).join('')}`;
}

function contactDetails() {
  const c = config.contact;
  const rows = [];
  if (c.salesEmail)
    rows.push(
      `<div><dt class="mono">Business enquiries</dt><dd><a href="mailto:${esc(c.salesEmail)}" data-track="contact-email-sales">${esc(c.salesEmail)}</a></dd></div>`
    );
  if (c.careersEmail)
    rows.push(
      `<div><dt class="mono">Freelancer applications</dt><dd><a href="mailto:${esc(c.careersEmail)}" data-track="contact-email-careers">${esc(c.careersEmail)}</a></dd></div>`
    );
  if (c.phones && c.phones.length)
    rows.push(
      `<div><dt class="mono">Telephone</dt><dd>${c.phones
        .map((p) => `<a href="tel:${esc(p.replace(/[^+\d]/g, ''))}" data-track="contact-phone">${esc(p)}</a>`)
        .join('<br>')}</dd></div>`
    );
  if (c.calendlyUrl)
    rows.push(
      `<div><dt class="mono">Discovery call</dt><dd><a href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener" data-track="contact-calendly">Schedule a conversation ${arrowDiag}</a></dd></div>`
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
    lines.push(`<a href="${esc(c.calendlyUrl)}" target="_blank" rel="noopener" data-track="contact-calendly">Schedule a call</a>`);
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

function orgJsonLd() {
  const c = config.contact;
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: config.name,
    url: config.siteUrl,
    logo: `${config.siteUrl}/assets/logo.png`,
    description: config.description,
    email: c.salesEmail || undefined,
    telephone: (c.phones && c.phones[0]) || undefined,
    areaServed: 'IN',
    knowsAbout: catalog.divisions.flatMap((d) => d.services.map((s) => s.name))
  });
}

/* ---------- page assembly ---------- */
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

  const shared = {
    arrow,
    arrow_sm: arrowSm,
    arrow_diag: arrowDiag,
    icon_creative: icons.creative,
    icon_operations: icons.operations,
    icon_digital: icons.digital,
    icon_contact: icons.contact,
    icon_match: icons.match,
    icon_review: icons.review,
    icon_flex: icons.flex,
    home_divisions: homeDivisions(),
    home_concepts: homeConcepts(),
    services_directory: servicesDirectory(),
    service_grid: serviceGrid(),
    service_chips: serviceQuickChips(),
    freelancer_role_grid: freelancerRoleGrid(),
    service_options: serviceOptions(),
    skill_options: skillOptions(),
    contact_details: contactDetails(),
    footer_contact: footerContact(),
    availability_note: esc(catalog.availabilityNote),
    total_services: String(totalServices),
    sales_email: esc(config.contact.salesEmail || ''),
    careers_email: esc(config.contact.careersEmail || ''),
    calendly_url: esc(config.contact.calendlyUrl || ''),
    turnstile_key: esc(config.turnstileSiteKey || ''),
    site_url: config.siteUrl,
    year: String(new Date().getFullYear())
  };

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
      canonical,
      robots: meta.noindex ? 'noindex, follow' : 'index, follow',
      og_image: `${config.siteUrl}/assets/og.png`,
      header: fill(partial('header'), { ...shared, nav_items: navHtml(meta.nav) }, 'header'),
      footer: fill(partial('footer'), { ...shared, nav_items: navHtml(null) }, 'footer'),
      analytics: analytics(),
      jsonld: orgJsonLd(),
      body_class: esc(meta.bodyClass || ''),
      page_id: esc(name),
      content: body
    };
    const html = fill(layout, vars, 'layout');
    fs.writeFileSync(path.join(DIST, `${name}.html`), html);
    if (!meta.noindex) sitemap.push(canonical);
  }

  // static assets
  copyDir(path.join(SRC, 'css'), path.join(DIST, 'assets', 'css'));
  copyDir(path.join(SRC, 'js'), path.join(DIST, 'assets', 'js'));
  copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'), ['source']);
  const root = path.join(SRC, 'root');
  if (fs.existsSync(root)) copyDir(root, DIST);

  // sitemap + robots
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
      .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`
  );
  fs.writeFileSync(
    path.join(DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`
  );
  console.log(`Built ${sitemap.length} indexable pages into dist/`);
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
