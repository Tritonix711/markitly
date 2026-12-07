# MARKITLY — PRODUCT REQUIREMENTS DOCUMENT (PRD)
**Version:** 2.0 (Complete Rebuild & Strategic Positioning Specification)  
**Date:** December 2026  
**Domain:** `https://markitly.co.in`  
**Company Type:** Managed B2B Outsourcing & On-Demand Professional Workforce Company  
**Primary Tagline:** **Markitly – Your On-Demand Business Workforce.**

---

## 1. Purpose of This Document
This Product Requirements Document (PRD) captures the **complete architecture, business model, content inventory, verified contact details, API keys, environment variables, media assets, UI/UX standards, and SEO + Generative AI Optimization (GEO) requirements** of the Markitly website. It is designed as a self-contained blueprint so the entire project can be cleanly deleted and rebuilt from scratch on any modern stack without losing critical configuration, assets, or strategic requirements.

---

## 2. Executive Summary & Core Positioning

### 2.1 Brand Identity & Positioning
- **Company Name:** Markitly
- **Primary Tagline:** **Markitly – Your On-Demand Business Workforce.**
- **Core Positioning Statement:**  
  *Markitly helps businesses build digital products, grow their presence, and manage professional work through a flexible, managed network of skilled professionals.*
- **Category:** Managed B2B Outsourcing and On-Demand Professional Workforce Company.
- **Anti-Positioning (What Markitly Is NOT):**
  - **Do NOT** position Markitly as a self-serve freelancing marketplace (such as Fiverr or Upwork) where clients browse freelancer profiles, review bids, and manage contractors alone.
  - **Do NOT** position Markitly as a generic digital marketing agency.
- **Workforce Base & Long-Term Vision:**
  - Markitly is building a curated network of skilled professionals **primarily from India** across engineering, design, media, marketing, operations, and data.
  - **Phase 1 (Current):** Managed B2B outsourcing business—Markitly acquires customers, reviews requirements, assigns vetted specialists, coordinates execution, performs quality checks, and ensures milestone delivery.
  - **Phase 2 (Long-Term Ambition):** Technology-powered professional workforce platform built on proven managed-delivery workflows.

### 2.2 Content Integrity Rule (Zero Unsupported Claims)
- **Do NOT** fabricate or publish unverified figures for company size, employee/freelancer headcount, global office presence, completed project counts, revenue, or client counts.
- Only publish verifiable facts, real portfolio examples, and accurate capability specifications.

---

## 3. Verified Contact Details, Accounts & Repositories

Preserve these exact contact identifiers (note lowercase starting letters on emails):

| Channel / Identifier | Exact Value | Usage |
| :--- | :--- | :--- |
| **Primary Website URL** | `https://markitly.co.in` | Canonical root, sitemap, Schema.org `@id`, `llms.txt` |
| **Sales & Business Email** | `sales@markitly.co.in` | Business project enquiries, agency partnerships, general contact (lowercase `s`) |
| **Careers & Talent Email** | `career@markitly.co.in` | Specialist / freelancer network applications (lowercase `c`) |
| **Telephone (India) 1** | `+91 6295801248` (`tel:+916295801248`) | Direct business & consultation telephone |
| **Telephone (India) 2** | `+91 8609247597` (`tel:+918609247597`) | Secondary business telephone |
| **Consultation Booking URL** | `https://calendly.com/markitly-agency/partner-discovery` | "Request a Consultation" CTA links |
| **GitHub Remote (`origin`)** | `https://github.com/Tritonix711/markitly.git` | Active deployment repository (`main` branch) |
| **GitHub Remote (`upstream`)** | `https://github.com/markitly4/markitly.git` | Secondary upstream remote |

---

## 4. API Keys, Environment Variables & External Services

### 4.1 Environment Variables (`.env` / Vercel Project Settings)
All secret keys must remain strictly server-side and never be committed in `.env` files.

```env
# Web3Forms Delivery Key (present in current repo .env.example & api/enquiry.js)
WEB3FORMS_ACCESS_KEY=cdb60e54-5d13-499d-8f43-f03dd95c553d

# Resend Transactional Email API (Recommended for production dual-inbox routing)
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx
MAIL_FROM=Markitly Website <website@markitly.co.in>
MAIL_TO_BUSINESS=sales@markitly.co.in
MAIL_TO_FREELANCER=career@markitly.co.in

# Optional: Cloudflare Turnstile Bot Verification
TURNSTILE_SECRET_KEY=0x4AAAAAA...
# Client-side site key goes in site.config.json -> turnstileSiteKey

# Optional: Extra CORS origins (e.g., Vercel preview URLs)
ALLOWED_ORIGINS=https://preview.markitly.co.in
```

### 4.2 Important Delivery Architecture Note (Web3Forms `403` Behavior)
During live server testing on the existing codebase (`api/enquiry.js`), calling `https://api.web3forms.com/submit` directly from a Node.js backend triggered **HTTP `403 Forbidden`** because Web3Forms' Cloudflare WAF blocks free-tier server-side requests.
- **Rebuild Recommendation:**
  1. **Primary (Recommended):** Configure `RESEND_API_KEY` + `MAIL_FROM` in production so `/api/enquiry` delivers directly server-to-server via `https://api.resend.com/emails`, allowing `business` / `partnership` / `contact` submissions to route to `sales@markitly.co.in` and `freelancer` submissions to route to `career@markitly.co.in`.
  2. **Secondary Fallback (Web3Forms):** If using Web3Forms (`cdb60e54-5d13-499d-8f43-f03dd95c553d`), `/api/enquiry` should perform server-side validation, spam-trap checks, rate limiting, and Turnstile verification first, then return `{ ok: true, clientRelay: "web3forms", web3Payload }` on `403` so the browser completes the POST to `https://api.web3forms.com/submit`. Note that a single Web3Forms key only delivers to the single inbox registered to that key.
  3. **Local Development Fallback:** When running locally without network or keys, persist submissions to `data/submissions.jsonl` (gitignored).

### 4.3 Optional Analytics Keys (`site.config.json`)
- `analytics.plausibleDomain`: `""` (Plausible privacy-safe script)
- `analytics.gaMeasurementId`: `""` (Google Analytics 4 `gtag.js`)
- `turnstileSiteKey`: `""` (Cloudflare Turnstile widget key)

### 4.4 Google Drive Hosted Video IDs (Media Inventory)
All playable showreel and portfolio videos are embedded via `https://drive.google.com/file/d/<VIDEO_ID>/preview`:

**Featured Screening Theater (`SHOWREEL_FILMS`):**
1. **Seedance Action** (`seedance-action`) — `1wGwSc2MPWsr7lMK8yuhpelnSqCsgSgSH` — Poster: `src/assets/portfolio/seedance-action.jpg`
2. **The First Meet** (`the-first-meet`) — `1YRGAUCbIk9FZ6CJjMkqcNH7iUFIvz3Q8` — Poster: `src/assets/portfolio/the-first-meet.jpg`
3. **MPJ Jewellers Brand Film** (`mpj-jewellers`) — `171RmxgCzJGC0FE0EgdOUNaOVnVgGSZ51` — Poster: `src/assets/portfolio/mpj-jewellers.jpg`
4. **CIMB Commercial Film** (`cimb-commercial`) — `1vudQTZQWmNgRNs3OpXRFRbabKmHS0Ub0` — Poster: `src/assets/portfolio/cimb-commercial.jpg`

**Portfolio Gallery Playable Reels (`src/data/concepts.json`):**
1. **Grayphon Real Estate architectural reel** (`grayphon-property-reel`) — `1ivWXQYeBVtWQQm0kzYrhT8dSLH4LOTT-` — Poster: `src/assets/portfolio/grayphon-property-reel.jpg`
2. **IDP Education counsellor talking-head reel** (`idp-education-reel`) — `1acIEAcKE6yX5k9R_lmoJAy5m2YElByIm` — Poster: `src/assets/portfolio/idp-education-reel.jpg`
3. **Turtle soundstage behind-the-scenes film** (`turtle-campaign-bts`) — `1sA0o--l8LnVIm1F_bw-FysBPYo7ov2er` — Poster: `src/assets/portfolio/turtle-bts.jpg`

---

## 5. Business Model & Service Architecture

### 5.1 Managed Outsourcing Model
- **Client Touchpoint:** Businesses or partner agencies submit project or ongoing capacity requirements.
- **Markitly Core Layer:** Reviews requirements, scope, budget, and timeline → identifies suitable professionals from our India-based network → prepares a clear proposal → coordinates execution, milestones, and quality checks.
- **Deliverable Handover:** Client receives verified deliverables per agreed scope and milestones; Markitly settles specialist compensation and earns its managed service margin.

### 5.2 Five-Step "How It Works" Flow
1. **Submit Requirements:** Business shares project goals, required service, description, estimated budget, and timeline.
2. **Scope, Budget & Timeline Review:** Markitly reviews technical feasibility, scope boundaries, budget fit, and delivery schedule.
3. **Professional Selection & Proposal:** Markitly identifies suitable professionals from its network and prepares a structured project proposal.
4. **Managed Execution & Quality Checks:** Once approved, Markitly coordinates execution, milestones, and quality assurance—never leaving the client to manage individual freelancers.
5. **Milestone & Final Delivery:** Client receives completed work according to agreed scope and milestones.

### 5.3 Three Core Service Outcomes (Homepage Pillars)
- **BUILD:** Websites, web applications, custom software, SaaS products, e-commerce, API integrations, and digital solutions → links to **Web & Software Development**.
- **GROW:** Graphic design, video editing, motion graphics, branding, UI/UX design, creative production, SEO/GEO, and digital marketing → links to **Creative & Media Solutions** and **Digital Marketing Solutions**.
- **OPERATE:** Business operations, virtual assistance, administrative support, project coordination, documentation, data management, web research, and data analysis → links to **Business & Administrative Support** and **Data & Research Solutions**.

### 5.4 Five Major Service Categories (27 Capabilities)
**Web & Software Development must be prominently positioned as a flagship offering (not a secondary service).**

1. **Web & Software Development (`web-software` — Pillar: BUILD)**
   - Website development (`website-development`)
   - Web application development (`web-application-development`)
   - E-commerce development (`ecommerce-development`)
   - Custom software development (`custom-software`)
   - SaaS development (`saas-development`)
   - API integration (`api-integration`)
   - Website maintenance (`website-maintenance`)
2. **Creative & Media Solutions (`creative-media` — Pillar: GROW)**
   - Graphic design (`graphic-design`)
   - Video editing (`video-editing`)
   - Motion graphics (`motion-graphics`)
   - Branding and visual identity (`branding-identity`)
   - UI/UX design (`ui-ux-design`)
3. **Digital Marketing Solutions (`digital-marketing` — Pillar: GROW)**
   - Social media management (`social-media`)
   - Search engine optimisation (`seo` — including Technical SEO + Generative Engine Optimization / GEO)
   - Performance marketing (`performance-marketing`)
   - Content marketing (`content-marketing`)
   - Digital advertising (`digital-advertising`)
4. **Business & Administrative Support (`business-support` — Pillar: OPERATE)**
   - Virtual assistance (`virtual-assistance`)
   - Administrative support (`administrative-support`)
   - Business operations (`business-operations`)
   - Project coordination (`project-coordination`)
   - Documentation (`documentation`)
5. **Data & Research Solutions (`data-research` — Pillar: OPERATE)**
   - Data entry (`data-entry`)
   - Data processing (`data-processing`)
   - Data management (`data-management`)
   - Web research (`web-research`)
   - Data analysis (`data-analysis`)

### 5.5 Agency & White-Label Partnerships
- **Target Partners:** Digital marketing agencies, creative agencies, web development companies, software consultancies, and B2B service providers needing additional execution capacity.
- **Value Proposition:** Partners outsource websites, custom software, creative production, marketing, or operational work to Markitly behind the scenes while retaining **100% of their own client relationships, pricing control, and brand identity**.
- **Dedicated Section & Form:** Required on the website with a dedicated partnership enquiry form.

### 5.6 Industries Supported
- Startups & SaaS Companies
- Digital & Creative Agencies
- Software & IT Consultancies
- SMEs & Growing Enterprises
- E-Commerce & Retail Brands
- Education & Training Institutions
- Healthcare & Clinics
- B2B & Professional Services

---

## 6. Existing Project Analysis (Current Codebase Inventory)

If rebuilding cleanly, note what exists in the current repository (`markitly-website` v2.0.0):

### 6.1 Current Tech Stack & Files
- **Architecture:** Zero-dependency Node.js static site generator (`build.mjs`) compiling templates in `src/` → `./dist`, served locally by `server.mjs` and hosted on Vercel (`vercel.json`) with serverless function `api/enquiry.js`.
- **Pages in `src/pages/`:** `index.html`, `services.html`, `for-businesses.html`, `for-freelancers.html`, `about.html`, `contact.html`, `privacy.html`, `404.html`.
- **Partials & Layout:** `src/layout.html`, `src/partials/header.html`, `src/partials/footer.html`.
- **Data Files:** `src/data/services.json` (5 categories, 27 services), `src/data/concepts.json` (6 portfolio showcase items).
- **Frontend Assets:** `src/css/main.css`, `src/js/main.js`.

### 6.2 Reusable Image Assets (`src/assets/`)
Preserve the `src/assets/` folder before deleting the repo!
- **Brand Icons & Logos:**
  - `src/assets/logo.png`, `src/assets/logo-light.png`, `src/assets/og.png` (1200×630), `src/assets/apple-touch-icon.png`, `src/root/favicon.svg`
  - Source files: `src/assets/source/logo-full.png`, `logo-light-full.png`, `logo-original.jpg`
- **Client Logos (`src/assets/clients/` — 7 files):**
  - `the-gurukul.jpg`, `dream-land-academy.jpg`, `green-park-diagnostic.jpg`, `class-learning.jpg`, `jysmt.jpg`, `wellness-clinic.jpg`, `horizon-travels.jpg`
- **Concept / Category Visuals (`src/assets/work/` — 5 files):**
  - `digital-web.jpg` (1376×768)
  - `creative-brand.jpg` (896×1200)
  - `creative-video.jpg` (1376×768)
  - `studio-space.jpg` (1376×768)
  - `operations-ledger.jpg` (1200×896)
- **Portfolio Showcase Stills (`src/assets/portfolio/` — 11 files):**
  - `studio-san-editorial.jpg`, `odella-live-poster.jpg`, `grayphon-property-reel.jpg`, `ralson-product-ad.jpg`, `idp-education-reel.jpg`, `turtle-bts.jpg`, `seedance-action.jpg`, `the-first-meet.jpg`, `mpj-jewellers.jpg`, `cimb-commercial.jpg`, `sajjaya-brand-creative.jpg`

### 6.3 Weaknesses Identified in Existing Build (To Fix in Rebuild)
1. **URL Structure for SEO:** Service categories, Industries, and Agency Partnerships currently rely heavily on `#hash` anchors (`/#industries`, `/#agency-partnerships`, `/services#web-software`), which Google does not index as distinct landing pages.
2. **Web3Forms Server Blocking:** Calling Web3Forms directly from Node.js returns `403` without client-side relay or Resend.
3. **Visual Design Feedback:** Avoid editorial/newspaper serif aesthetics and avoid `01` / `02` / `1.` / `2.` step numbers on cards, tabs, and process items. Use a clean, modern B2B technology & workforce UI.
4. **Browser Testing:** Enable remote debugging or include automated Playwright E2E tests in the new build so rendered desktop/mobile layouts, interactive tabs, and forms are verified automatically.

---

## 7. Website Navigation, Pages, CTAs & Form Specifications

### 7.1 Navigation Structure
- **Desktop & Mobile Top Navigation:**  
  `Home` | `Services` *(dropdown with the 5 categories)* | `Industries` | `Agency Partnerships` | `About Us` | `Contact`
- **Primary Calls to Action (CTAs):**
  - `Outsource a Project`
  - `Discuss Your Requirements`
  - `Request a Consultation`
  - `Become a Business Partner`
- **Rule:** Keep navigation clean, responsive, and free of redundant pages or freelancer-marketplace CTAs in the main header. Link specialist applications (`Join Specialist Network` / `career@markitly.co.in`) cleanly in the footer and Contact page.

### 7.2 Required Forms & Validation Rules (`POST /api/enquiry`)
1. **Business Enquiry Form (`type: "business"`)**
   - **Required:** `fullName` (name), `company` (company name), `email`, `service` (required service across 5 categories), `budget` (estimated budget), `timeline` (expected timeline), `description` (min 20 chars, max 4000).
   - **Optional:** `phone` (validated 7–15 digits if provided), `links`, `extra`.
2. **Agency Partnership Form (`type: "partnership"`)**
   - **Required:** `company` (agency name), `agencyWebsite` (valid `http/https` URL), `fullName` (contact name), `email` (business email), `servicesNeeded` (multi-select across the 5 service categories), `collaborationDetails` (min 20 chars).
   - **Optional:** `phone`, `collaborationModel`.
3. **Contact Form (`type: "contact"`)**
   - **Required:** `fullName`, `email`, `audience` (Business outsourcing / Agency partnership / Specialist network / General), `message` (min 10 chars).
   - **Optional:** `phone`.
4. **Specialist Network Application (`type: "freelancer"`)**
   - **Required:** `fullName`, `email`, `phone`, `skill`, `portfolioUrl` (valid URL), `intro` (min 20 chars).
   - **Optional:** `location`, `otherSkills`, `experience`, `availability`, `rate`, `samples`.
5. **Security & Anti-Spam Controls:**
   - Hidden honeypot field (`website`), minimum form-fill elapsed time (`startedAt >= 3000ms`), origin/CORS check, IP rate limiting, optional Cloudflare Turnstile verification, and strict server-side sanitization/HTML escaping.

---

## 8. UI/UX Design & Accessibility Requirements

- **Visual Direction:** Modern B2B technology & managed workforce aesthetic (clean white `#ffffff` / cool slate `#f8fafc` surfaces, midnight navy `#0b1120` contrast sections, royal blue `#2563eb` brand accents, crisp geometric sans-serif typography such as `Plus Jakarta Sans` + `IBM Plex Sans`, subtle card elevation).
- **Clean Labeling:** **No numbered step badges** (`01`, `02`, `1.`, `2.`) on process steps, outcome cards, industry cards, or sidebar links.
- **Responsive Design:** Zero horizontal overflow across mobile (`360px–640px`), tablet (`641px–1120px`), and desktop (`1121px+`), with accessible mobile `<dialog>` drawer and keyboard-navigable dropdowns/tabs.
- **Form Accessibility:**
  - Group checkbox sets with `<fieldset>` and `<legend>`.
  - Use `:user-invalid` styling, initialize `aria-invalid="false"` until interaction/submit, link error IDs in `aria-describedby` **only while invalid**, announce blur errors through one shared `aria-live="polite"` region, and move focus to the first invalid control on failed submit.

---

## 9. SEO & Generative AI Optimization (GEO) Requirements (Mandatory)

This website **must be engineered to rank on Google Search (SEO) and be accurately retrieved, understood, and cited by Generative AI / LLM answer engines (ChatGPT Search, Perplexity, Claude, Google AI Overviews — GEO).**

### 9.1 Technical SEO Requirements (Google Ranking)
1. **Dedicated Indexable URLs (Key Upgrade for Rebuild):**  
   Instead of relying solely on `#hash` fragments on `/services` or `/`, give primary commercial offerings their own crawlable, indexable URLs (with unique `<title>`, `<h1>`, `<meta description>`, canonical URL, and targeted copy):
   - `/` — Brand & Managed B2B Workforce overview (`Markitly – Your On-Demand Business Workforce`)
   - `/services` — Overview of all 5 service categories
   - `/services/web-software-development` — Dedicated page for websites, web apps, e-commerce, custom software, SaaS, API integration, and maintenance
   - `/services/creative-media` — Graphic design, video editing, motion graphics, branding, UI/UX
   - `/services/digital-marketing` — Social media, SEO/GEO, performance marketing, content marketing, digital ads
   - `/services/business-support` — Virtual assistance, admin, business operations, project coordination, documentation
   - `/services/data-research` — Data entry, processing, management, web research, data analysis
   - `/agency-partnerships` — Dedicated white-label agency partnership page (with `#agency-partnerships` section or link from homepage)
   - `/industries` — Dedicated industries page (Startups/SaaS, Agencies, Software Consultancies, SMEs, etc.)
   - `/about`, `/contact`, `/for-businesses`, `/for-freelancers`, `/privacy`
   - *(Note: Keep top nav to the 6 clean items `Home | Services | Industries | Agency Partnerships | About Us | Contact`, placing the 5 dedicated category pages inside the `Services` dropdown!)*
2. **On-Page & Technical Baseline:**
   - Unique, keyword-aligned `<title>` (`<= 60` chars) and `<meta name="description">` (`140–160` chars) on every URL.
   - Single `<h1>` per page, sequential `<h2>`/`<h3>` hierarchy, clean semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`).
   - `<link rel="canonical">`, `robots` meta (`index, follow, max-image-preview:large, max-snippet:-1`), auto-generated `sitemap.xml` with `<lastmod>` and `cleanUrls: true` (`trailingSlash: false`).
   - 301 permanent redirects in `vercel.json` for legacy URLs (`/become-a-partner`, `/white-label-partnership`, `/careers`, `/how-it-works`, `/portfolio`, `/privacy-policy`).
   - **Core Web Vitals (CWV):** Fast static/SSR delivery, `fetchpriority="high"` on hero LCP media, `loading="lazy"` on below-fold images, explicit `width`/`height` attributes to prevent CLS, minimal client JS.

### 9.2 Generative AI Optimization (GEO / LLM Ranking) Requirements
1. **Explicit AI Crawler Access (`robots.txt`):**  
   Explicitly allow `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Google-Extended`, and `Applebot-Extended` alongside `Googlebot` and `Bingbot` (`Disallow: /api/`).
2. **Machine-Readable LLM Context Files (`/llms.txt` & `/llms-full.txt`):**
   - Serve both at site root as `text/plain; charset=utf-8` with `X-Robots-Tag: all`.
   - Link both in `<head>` via `<link rel="alternate" type="text/plain">`.
   - Use `# Markitly` as H1 (never internal package names like `markitly-website`), include clear entity summary, exact service breakdown, managed workflow distinction vs. marketplaces, verified contact channels (`sales@markitly.co.in`, `career@markitly.co.in`), and structured Q&A.
3. **Connected Schema.org Knowledge `@graph` (JSON-LD):**
   - Every page must emit valid `application/ld+json` linking `@id` nodes:
     - `Organization` + `ProfessionalService` (`name: "Markitly"`, `slogan`, `url`, `logo`, `email: "sales@markitly.co.in"`, `telephone`, `areaServed`, `contactPoint`, `knowsAbout`, `hasOfferCatalog`)
     - `WebSite`, `WebPage` / `CollectionPage` / `AboutPage` / `ContactPage`, `BreadcrumbList`
     - `Service` schema on each dedicated category page
     - `FAQPage` schema matching visible Q&A content on `/` and key service pages
4. **Answer-First Content Architecture for AI Citation:**
   - Lead key pages and sections with direct, factual 40–60 word definitions (e.g., *"Markitly is a managed B2B outsourcing and on-demand professional workforce company based in India..."*).
   - Use structured comparison tables (Markitly Managed Outsourcing vs. Freelance Marketplaces vs. In-House Hiring) and bulleted deliverables so LLMs extract accurate facts without hallucinating.

### 9.3 Off-Page & Content Growth Signals (Required Beyond Code)
Technical SEO and `llms.txt` make the site crawlable and citation-ready; actually outranking competitors on Google and appearing in LLM answers also requires:
- Verified **Google Business Profile**, **LinkedIn Company Page**, and third-party B2B profiles (e.g., Clutch, GoodFirms) pointing consistently to `https://markitly.co.in` and `sales@markitly.co.in`.
- Publishing verifiable case studies (problem → architecture/approach → deliverables → client outcome) and high-intent B2B outsourcing guides (e.g., *White-Label Software Development for Agencies*, *Managed Outsourcing vs. Freelance Marketplaces*).
- Submitting `sitemap.xml` to **Google Search Console** and **Bing Webmaster Tools** (Bing indexing directly feeds ChatGPT Search).

---

## 10. Pre-Deletion Checklist Before Starting the New Project

Before deleting the current project directory, back up or verify access to:
1. **`src/assets/`** (all brand logos, `og.png`, `favicon.svg`, 7 client logos, 5 work visuals, 11 portfolio stills).
2. **Google Drive Video IDs** listed in Section 4.4 (verify public/preview sharing permissions remain active on Google Drive).
3. **API Keys & Accounts:**
   - Web3Forms key `cdb60e54-5d13-499d-8f43-f03dd95c553d` (confirm which email receives submissions in Web3Forms dashboard).
   - Resend API key & DNS verification (`SPF`/`DKIM` for `markitly.co.in`) if enabling server-side routing to `sales@markitly.co.in` and `career@markitly.co.in`.
   - Calendly link `https://calendly.com/markitly-agency/partner-discovery`.
   - GitHub remote access (`Tritonix711/markitly`) and Vercel project environment variables.
