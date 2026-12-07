# Markitly — Your On-Demand Business Workforce

Managed B2B Outsourcing & On-Demand Professional Workforce website (`https://markitly.co.in`), built according to `PRD.md` v2.0.

## Architecture
- **Static Site Generator:** Zero-dependency Node.js (`build.mjs`) compiling `src/` into `./dist`.
- **Dedicated SEO/GEO Pages:**
  - `/` (`index.html`)
  - `/services` (`services.html`)
  - `/services/web-software-development`
  - `/services/creative-media`
  - `/services/digital-marketing`
  - `/services/business-support`
  - `/services/data-research`
  - `/industries`, `/agency-partnerships`, `/for-businesses`, `/for-freelancers`, `/about`, `/contact`, `/privacy`, `/404`
- **GEO & Search Manifests:** `robots.txt` (with explicit AI crawler permissions), `sitemap.xml`, `llms.txt`, `llms-full.txt`, and connected Schema.org `@graph` JSON-LD on every indexable URL.
- **Serverless Enquiry API:** `api/enquiry.js` with Resend primary dual-inbox routing (`sales@markitly.co.in` and `career@markitly.co.in`), Web3Forms fallback + client relay on HTTP 403 WAF, and local `data/submissions.jsonl` storage during offline development.

## Commands
- `npm run build` — Build `./dist`
- `npm run dev` — Build `./dist` and start local preview server on `http://127.0.0.1:4173`
- `npm test` — Run build, SEO/GEO validation, API validation, and responsive layout checks
