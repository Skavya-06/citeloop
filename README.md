# CiteLoop — Get recommended by AI assistants

**CiteLoop** is a self-serve **Generative Engine Optimization (GEO)** platform. It measures how AI assistants answer real buyer questions in your category, audits your website's AI-readiness, and turns the gaps into publish-ready content — in one closed loop.

Built **from scratch** for **Assignment 8 — AI-Powered Startup Replication Challenge** (deadline: 18 December 2026), inspired by the market **Curium** is building in. Not affiliated with or a copy of Curium.

| Link | URL |
| --- | --- |
| Live deployment (Vercel) | https://citeloop-ten.vercel.app |
| Public GitHub repository | https://github.com/Skavya-06/citeloop |
| Personal developer domain | `https://<yourname>.dev` — _redirect/subdomain to the live deployment_ |
| Demo video (YouTube, 5–10 min) | _add after recording — script in [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md)_ |

---

## Product overview

Buyers increasingly ask AI assistants (*"what's the best issue tracker for a small remote team?"*) instead of clicking through ten blue links. When an AI answer names four competitors and not your brand, you lose revenue you never see — and traditional SEO dashboards don't measure it.

CiteLoop is a **closed loop** for fixing that:

1. **Visibility Scan** — AI suggests the buyer prompts people actually ask in your category, then CiteLoop samples an independent AI assistant answering each prompt. Every mention is extracted with its **position, sentiment, snippet and cited sources**, producing:
   - **Mention rate** — share of sampled prompts where your brand appears
   - **Share of voice** — your mentions vs. tracked competitors
   - **Average position** — where you appear when you are mentioned
   - **Sentiment score** — how you are portrayed
   - **Share-of-voice leaderboard** and **gap prompts** (questions where you are missing)
2. **GEO Readiness Audit** — crawls up to 5 pages of your site like an AI crawler would (robots.txt, llms.txt, sitemap, JSON-LD, FAQ structure, comparison content, freshness, canonical, Open Graph…) and scores **AI-citability 0–100** across **14 weighted checks**.
3. **Fix Studio (RAG)** — retrieves the most relevant excerpts from your own crawled pages with **BM25**, combines them with your missing prompts, competitor mentions and audit issues, and generates five publish-ready assets:
   - 30-day GEO action plan (Markdown)
   - Answer-ready FAQ (Markdown)
   - Comparison page (Markdown)
   - `FAQPage` JSON-LD (valid JSON)
   - `llms.txt`
   Every draft can be previewed, copied, downloaded or deleted.
4. **Re-check** — re-run a scan after publishing; the dashboard tracks mention rate, share of voice and readiness over time, with deltas between scans.

Each visitor gets an anonymous workspace (httpOnly session cookie) with multiple projects, prompt editing, scan history and a draft library — no signup required.

---

## Problem statement

- **Discovery is moving into AI answers.** People ask ChatGPT, Gemini, Perplexity and Google AI Overviews for recommendations; those answers synthesize a handful of brands and cite sources.
- **Brands are flying blind.** A company can rank #1 on Google and still be absent from the AI answer — with no keyword ranking that reflects it.
- **Existing tools stop at half the loop.** Visibility trackers report you're missing; checklists tell you generic things to fix; content tools write content disconnected from both. Someone still has to connect *"which prompts are we missing?"* → *"which pages should we publish?"* → *"did it work?"*
- **Small teams can't afford enterprise GEO retainers.** Curium's product targets brands that want to be recommended in AI answers; CiteLoop explores a **self-serve, product-led version** of that workflow.

### Target audience

- Founders and growth/SEO leads at **bootstrapped SMBs and early-stage startups** in considered-purchase categories (SaaS, D2C, fintech, health, education).
- Marketing agencies that want a fast **AI-visibility audit + content deliverables** for their clients.
- Indie hackers and developers who want to publish `llms.txt` / `FAQPage` schema / answer-ready pages without hiring a consultant.

---

## Startup inspiration & research

### The startup: Curium

| Detail | Research finding |
| --- | --- |
| Funding | **$9M seed** (announced 9 December 2026) |
| Investors | Led by **General Catalyst** and **Nexus Venture Partners**, with **Vicus Ventures** |
| Headquarters | San Francisco; much of the team in Bengaluru |
| Leadership | Ameet Deshpande (CEO, per Axios Pro reporting) |
| Product | Gets brands recommended in AI answers (ChatGPT, Google AI, Claude) — finds gaps in AI answers and creates content to fix them, i.e. **Generative Engine Optimization (GEO)** |

**Sources**

- Dealroom: [Curium raises $9M to get brands into AI answers](https://dealroom.co/news/180331-curium-raises-9m-to-get-brands-into-ai-answers/)
- AI Funding Tracker: [Curium funding](https://aifundingtracker.com/curium-funding/)

### Why now

- **Money is moving into the category.** Curium's $9M seed closed on 9 Dec 2026, days before this project was built; GEO moved from a research term (Aggarwal et al., 2023) to a funded software category.
- **An open-source ecosystem is forming fast.** A GitHub search at the time of research showed **915+ GEO-related repositories**, **858 of them created in 2026** (TopCited/gh data collected Nov–Dec 2026). Teams are experimenting openly, but most repos are scripts, crawlers or MCP skills rather than a complete closed-loop product.
- **The workflow is naturally AI-native.** Prompt generation, answer sampling, mention extraction, audit narration and grounded content generation all map cleanly to LLM structured outputs + retrieval — a small team can ship a useful product quickly.
- **Buyer habits are shifting.** Zero-click AI answers are replacing comparison searches for "best X" queries, which is exactly the moment brands need to measure and influence.

### What CiteLoop takes from Curium — and what it does differently

| Aspect | Curium (as reported) | CiteLoop (this project) |
| --- | --- | --- |
| Core idea | Get brands recommended in AI answers; find gaps and create content to fix them | Same problem space, independently built |
| Model | VC-funded B2B product | Self-serve, no-signup prototype for SMBs/agencies |
| Visibility measurement | Enterprise product, architecture not public | Open implementation: prompt sampling via LLM structured outputs, transparent metrics |
| Fix delivery | Content created to fix gaps | RAG over your own crawled pages + 5 exportable deliverable formats |
| Design/code | Proprietary | Original code, original UI, built from scratch |

**Disclaimer:** CiteLoop is an independent, original interpretation built for an academic challenge. It is not affiliated with, endorsed by, or derived from Curium's proprietary code or designs.

---

## Open-source references & licenses

CiteLoop's code is **100% original** (no code was copied, vendored or forked). We studied these open-source projects as ecosystem benchmarks and references for concepts. Licenses were verified via the GitHub API during research (star counts as of Nov–Dec 2026).

| Repository | License | Approx. stars | What it does | What informed CiteLoop |
| --- | --- | --- | --- | --- |
| [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) | **MIT** | ~1,517 | Scores a site 0–100 on AI-answer readiness: crawler access, structured data, discovery | Weighted audit check concepts (crawlability, structure, discoverability) |
| [elmohq/elmo](https://github.com/elmohq/elmo) | **MIT** | ~911 | Self-hosted AEO/GEO visibility tracker: mentions, share of voice, sentiment, citations | Metric definitions for visibility tracking |
| [yaojingang/GEOInflow](https://github.com/yaojingang/GEOInflow) | **MIT** | ~904 | Self-hosted AI crawler and AI referral analytics | Crawler-user-agent awareness (GPTBot, ClaudeBot, PerplexityBot, etc.) |
| [limelit-co/open](https://github.com/limelit-co/open) | **Apache-2.0** | ~431 | Open resources/tooling around AI-era discoverability | Ecosystem framing |
| [GEO-optim/GEO](https://github.com/GEO-optim/GEO) | **Apache-2.0** | ~362 | Research code for the 2023 GEO paper that named the field | Conceptual basis of GEO |
| [cxcscmu/AutoGEO](https://github.com/cxcscmu/AutoGEO) | **MIT** | ~242 | Research on automated GEO content optimization | Motivation for grounding generated content in real site text |

CiteLoop itself is released under the **MIT License** (see [`LICENSE`](LICENSE)).

---

## Features & screenshots

### Landing page — product story + instant audit form

![CiteLoop landing page](docs/screenshots/landing.png)

- One-field brand + optional website / category / competitors form.
- Research-backed "Why now" section with funding sources and the open-source ecosystem table.

### Visibility dashboard

![CiteLoop visibility overview](docs/screenshots/overview.png)

- KPI cards with deltas vs. the previous scan: **mention rate, share of voice, average position, site readiness**.
- **Share-of-voice leaderboard** with your brand highlighted, plus mentions and average position per brand.
- **Visibility trend** chart (Recharts) across scans (mention rate, share of voice, readiness).
- **Prompt-by-prompt answer analysis**: each answer, brand mention chips (`#position Brand`), sentiment badge, competitor positions, cited sources, and gap markers.
- Prompt manager: add/remove up to 10 tracked prompts (1–10) or **Suggest with AI**.
- Workspace: project list, delete project, session history.

### Fix Studio (retrieval-augmented)

![CiteLoop Fix Studio](docs/screenshots/fix-studio.png)

- Five deliverable types, each grounded in retrieved excerpts from your own site.
- Draft library with **Preview**, **Copy**, **Download** (`.md` / `.json` / `.txt`) and **Delete**.

### GEO Readiness Audit

![CiteLoop site audit](docs/screenshots/site-audit.png)

- **AI-citability score ring 0–100** with passed/warning/failed counts.
- Signal chips: `llms.txt`, `robots.txt`, AI crawlers allowed/blocked, JSON-LD types, sitemap, crawled word count.
- Prioritised issues (severity, detail, concrete fix) and all 14 checks grouped by category.

### Workspace dashboard

![CiteLoop dashboard](docs/screenshots/dashboard.png)

### Audit checks (14 weighted checks, total 100 points)

| # | Check | Category | Weight | Pass / Warn / Fail logic |
| --- | --- | --- | --- | --- |
| 1 | AI crawlers allowed in robots.txt | Crawlability | 10 | Blocks GPTBot / OAI-SearchBot / ChatGPT-User / Google-Extended / ClaudeBot / anthropic-ai / PerplexityBot / CCBot / Applebot-Extended → fail; missing robots.txt → warn |
| 2 | `llms.txt` published | Crawlability | 8 | Found with content → pass; missing → fail |
| 3 | XML sitemap present | Crawlability | 4 | `/sitemap.xml` found → pass; missing → warn |
| 4 | Pages fetchable without JavaScript | Crawlability | 6 | Server-rendered HTML content present → pass |
| 5 | Title & meta description | Structure | 6 | Both present and sufficient length → pass; partial → warn |
| 6 | JSON-LD structured data | Structure | 10 | JSON-LD blocks found → pass (bonus for FAQPage); none → fail |
| 7 | FAQ / question-structured content | Structure | 8 | FAQPage `mainEntity` or question headings → pass; partial → warn |
| 8 | Clear heading hierarchy | Structure | 6 | Exactly one H1, enough H2s → pass; partial → warn |
| 9 | Content depth | Authority | 8 | Crawled word count thresholds → pass / warn / fail |
| 10 | Comparison / alternatives content | Authority | 8 | Comparison signals found across pages → pass; partial → warn |
| 11 | Direct-answer formatting (lists & tables) | Authority | 10 | Enough list/table signals → pass; partial → warn |
| 12 | Freshness signals | Discoverability | 8 | Recent dates / content markers → pass; partial → warn |
| 13 | Open Graph / social meta tags | Discoverability | 4 | OG title/description/image → pass; partial → warn |
| 14 | Canonical URL declared | Discoverability | 4 | `<link rel="canonical">` → pass; missing → warn |

**Score formula:** `score = round(100 × Σ(pass=1, warn=0.5, fail=0 × weight) / 100)`.

If the site cannot be fetched at all, the audit returns score `0` with a single `site_reachable` failed check (weight 100).

### Crawler details

- User agent `CiteLoopBot/1.0`; fetches home page with 10s timeout, parses with **cheerio**.
- Extracts title, meta description, canonical, Open Graph tags, heading counts, JSON-LD `@type`s, FAQPage entities, list/table counts, dates, internal links.
- Ranks up to **4 priority internal links** (hints: `about`, `product`, `pricing`, `faq`, `compare`, `blog`, etc.) and crawls up to **5 pages** total.
- Also probes `/robots.txt` (parses groups; flags `Disallow: /` for AI bots), `/llms.txt`, and `/sitemap.xml` in parallel.
- Crawled pages are stored in PostgreSQL/PGlite (`site_pages`) and reused by Fix Studio so content retrieval does not require re-crawling.

---

## Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | **Next.js 16.5.3** (App Router, React 19.3.1, Turbopack), **TypeScript 5.9**, **Tailwind CSS v4.3.3**, `lucide-react`, **Recharts 3.11** | Server landing page + client dashboard/workspace; dark "instrument panel" UI |
| Backend | **Next.js Route Handlers** (Node runtime) | Validated JSON APIs, streaming-free low-latency endpoints |
| Persistence | **Vercel Blob** (`@vercel/blob`, private workspace documents) in serverless production; **PostgreSQL** via `pg` (`DATABASE_URL`) or **embedded PGlite** locally | Repo layer switches backend automatically; Postgres uses JSONB columns for scan reports |
| AI | **Google Gemini API** (`gemini-3.5-flash-lite`, fallback `gemini-3.1-flash-lite`) using **structured JSON outputs** (`responseSchema`) | Live mode when `GEMINI_API_KEY` is set; deterministic demo engine otherwise |
| Retrieval | **Custom BM25** implementation over chunked crawled pages (k1 = 1.5, b = 0.75, title boost, stopword removal) | No vector DB needed; chunks of 180 words with 30-word overlap, top-6 retrieved per fix |
| Crawling | **cheerio** + native `fetch` | robots.txt / llms.txt / sitemap parsing |
| Charts | **Recharts** + custom SVG score ring / share-of-bars | |
| Package manager | **pnpm 12** (Node 24 tested) | |
| Deployment | **Vercel** (Next.js zero-config) + **Vercel Blob** | See [Deployment](#live-deployment-vercel) |

---

## Architecture

```mermaid
flowchart LR
  U[User browser] -->|Landing form / dashboard| N[Next.js 16 App Router]
  N -->|Route handlers /api| SESS[Anonymous session cookie]
  N --> API[API routes]
  API --> DB[(Vercel Blob / PostgreSQL / PGlite)]
  API --> CR[crawler.ts cheerio + fetch]
  API --> AI[ai.ts Gemini structured outputs / demo engine]
  API --> RAG[retrieve.ts BM25 chunks]
  CR -->|robots.txt, llms.txt, sitemap, 5 pages| API
  RAG -->|top-6 excerpts| AI
  AI -->|JSON analysis, fix drafts| API
```

### Scan pipeline (`POST /api/projects/:id/scans`)

1. `crawlAndAudit(website)` — crawls the site and computes the 14-check audit (returns `pages` + `audit`).
2. Uses the project's tracked prompts, or asks the AI to suggest prompts if none exist (capped at 7 per scan).
3. Calls `analyzePrompt()` for each prompt in batches of 3 (`Promise.allSettled`; a failed prompt does not abort the scan unless all fail).
4. `buildVisibility()` extracts brand mentions (normalized key + hostname matching), competitor hits, leaderboard, mention rate, share of voice, average position, sentiment score and gap prompts.
5. Saves crawled pages (`site_pages`) and the scan JSONB (`scans`), returns `{ scan, meta }`.

### Fix pipeline (`POST /api/projects/:id/fixes`)

1. Requires an existing scan (latest or a supplied `scanId`).
2. Loads saved `site_pages` (or crawls + saves if missing).
3. Builds a retrieval query from: missing prompts, weak prompts (rank > 3), competitors, audit issue titles + fixes, brand, category.
4. Chunks pages (180 words, 30 overlap) → BM25 top-6 excerpts.
5. Calls `generateFix({ kind, project, scan, chunks })` with a strict brand brief + grounding context → saves draft in `fixes`.

### Data model

```text
projects(id, session_id, name, brand, website, category, competitors JSONB, prompts JSONB, created_at)
scans(id, project_id → projects ON DELETE CASCADE, visibility JSONB, audit JSONB, created_at)
fixes(id, project_id → projects ON DELETE CASCADE, scan_id, kind, title, content, created_at)
site_pages(project_id → projects ON DELETE CASCADE, url, title, text, crawled_at, PK(project_id, url))
```

---

## AI implementation details

### Mode switching

- `GEMINI_API_KEY` set → **Live mode** (`aiMode() === "live"`), engine label is `GEMINI_MODEL` (default `gemini-3.5-flash-lite`).
- No key → **Demo mode**: a deterministic local engine (`demoAnalyzePrompt`, `demoFix`, templated `suggestPrompts`) with the same interfaces so every feature, chart and draft flow works offline. The UI clearly labels demo mode, and generated demo drafts are marked as such.

### 1. Prompt suggestion (`suggestPrompts`)

- System instruction makes the model simulate real buyer questions to AI answer engines and avoid over-using the brand name.
- `responseSchema`: `{ prompts: string[] }`; returns up to 8 prompts; user can edit/add/remove up to 10.

### 2. Answer sampling & mention extraction (`analyzePrompt`)

- The model is asked to act as an **independent buying-advice assistant** and answer in 80–150 words, mentioning brands only if it genuinely would recommend them.
- Structured output schema:

```json
{
  "answer": "string",
  "mentions": [{ "brand": "string", "position": 1, "sentiment": "positive|neutral|negative", "snippet": "string" }],
  "citations": [{ "title": "string", "url": "string" }]
}
```

- Output is sanitized server-side: mentions sorted by position, non-http citations dropped, max 4 citations, sentiment restricted to the enum.
- Brand matching uses a normalized alphanumeric key (e.g. "Acme-Protein" = "Acme Protein") plus website hostname matching; competitors are matched the same way.
- **Methodology note:** CiteLoop samples the configured Gemini model as a stand-in answer engine via the Gemini API. It does not scrape ChatGPT/Perplexity/Google AI Overviews. This keeps the prototype fully API-based, reproducible and free of ToS-violating scraping; plugging multiple answer engines behind the same `analyzePrompt` interface is a future extension.

### 3. Retrieval-augmented Fix Studio (`generateFix`)

- **Chunking:** 180-word windows with 30-word overlap, capped at 60 chunks.
- **BM25 scoring:** tokenization (lowercase, alphanumeric, stopword list including "best/top/vs/how/what"), term frequency saturation `k1=1.5`, length normalization `b=0.75`, title terms double-weighted; top-6 chunks by score.
- The prompt receives a **brand brief** (metric snapshot, missing/weak prompts, competitors recommended instead, audit issues) plus the **retrieved site excerpts** and a per-deliverable instruction. System prompt explicitly forbids inventing statistics, pricing, awards or customer names not present in the context.
- Structured output: `{ title: string, content: string }` for all 5 deliverable kinds.
- Drafts are tied to the scan and stored in the DB; the API response includes grounding metadata (`pagesUsed`, `mode`, `engine`).

### 4. Reliability

- Native `fetch` to `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with `x-goog-api-key` header.
- Model fallback chain: configured model → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` (404 falls through to the next model).
- One retry with 1.8s backoff on 429/5xx; 45s timeout per request.
- Thought parts (`thought: true`) from Gemini 2.5 are filtered out; accidental code fences are stripped.
- Prompt analyses run in batches of 3 to respect rate limits; routes set `maxDuration = 60`.

### Demo engine (no key)

- Deterministic FNV-1a hashing of `prompt + brand` picks whether/where the brand appears in a simulated ranked answer (~1 in N+1 prompts omits the brand), producing realistic mention rates, gaps, leaderboards and sentiment.
- Demo drafts are complete templates for all 5 formats (including valid FAQPage JSON-LD) using the retrieved site text, with explicit "(Demo answer generated locally…)" notes in simulated answers.

---

## Project structure

```text
citeloop/
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                     # Landing page (hero, how it works, features, why now)
│  │  ├─ layout.tsx                   # Geist fonts, metadata
│  │  ├─ globals.css                  # Tailwind v4 theme + custom component classes
│  │  ├─ app/page.tsx                 # Workspace dashboard (client)
│  │  ├─ app/projects/[id]/page.tsx   # Suspense-wrapped project workspace
│  │  └─ api/
│  │     ├─ status/route.ts           # GET mode + engine
│  │     ├─ projects/route.ts         # GET list · POST create
│  │     ├─ projects/[id]/route.ts    # GET bundle · PATCH · DELETE
│  │     ├─ projects/[id]/prompts/route.ts  # POST AI-suggest prompts
│  │     ├─ projects/[id]/scans/route.ts    # POST run visibility scan + audit
│  │     ├─ projects/[id]/fixes/route.ts    # POST generate RAG fix draft
│  │     └─ fixes/[id]/route.ts       # DELETE draft (session-scoped)
│  ├─ components/
│  │  ├─ LandingForm.tsx              # Hero audit form
│  │  ├─ ProjectWorkspace.tsx         # Workspace: KPIs, prompts, tabs, autoscan
│  │  ├─ Charts.tsx                   # TrendChart, TrendLegend, ShareOfVoiceBars, ScoreRing
│  │  ├─ AuditPanel.tsx               # Audit score + checks + issues
│  │  ├─ FixStudio.tsx                # Fix generator + draft library
│  │  └─ Logo.tsx
│  └─ lib/
│     ├─ types.ts                     # Shared TS types + FIX_KINDS metadata
│     ├─ db.ts                        # pg Pool or PGlite adapter + schema
│     ├─ blobRepo.ts                  # Vercel Blob workspace backend for serverless production
│     ├─ repo.ts                      # SQL queries / row mapping
│     ├─ session.ts                   # Anonymous workspace cookie
│     ├─ ai.ts                        # Gemini client + prompts/schemas + demo engine
│     ├─ crawler.ts                   # Site crawler + 14-check audit
│     ├─ retrieve.ts                  # Chunking + BM25
│     ├─ scan.ts                      # Scan orchestration + visibility math
│     ├─ url.ts / format.ts           # Normalization & display helpers
├─ docs/
│  ├─ VIDEO_SCRIPT.md                 # 7–9 minute demo video script
│  └─ screenshots/                    # README screenshots
├─ .env.example
├─ LICENSE
└─ README.md
```

---

## API reference

All endpoints return JSON. The workspace is scoped by an httpOnly cookie `citeloop_sid` (UUID, 180 days); there is no login.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/status` | `{ mode, engine }` |
| `GET` | `/api/projects` | List session projects with latest scan metrics |
| `POST` | `/api/projects` | Create project `{ brand, website?, category?, competitors?, prompts? }`; suggests prompts if omitted |
| `GET` | `/api/projects/:id` | Bundle `{ project, scans, fixes, meta }` |
| `PATCH` | `/api/projects/:id` | Update brand/website/category/competitors/prompts |
| `DELETE` | `/api/projects/:id` | Delete project (cascades scans, fixes, site pages) |
| `POST` | `/api/projects/:id/prompts` | Suggest prompts with AI (does not persist) |
| `POST` | `/api/projects/:id/scans` | Run crawl + audit + prompt sampling; persists scan |
| `POST` | `/api/projects/:id/fixes` | Generate draft `{ kind, scanId? }`; kinds: `action_plan`, `faq`, `comparison`, `schema`, `llmstxt` |
| `DELETE` | `/api/fixes/:id` | Delete draft (session-scoped) |

---

## Installation & local development

### Prerequisites

- Node.js **20+** (developed and tested on **v24.16**)
- **pnpm** (`corepack enable` or `npm i -g pnpm`)

### Steps

```bash
git clone https://github.com/<your-username>/citeloop.git
cd citeloop
pnpm install

# Optional: enable live Gemini AI + Postgres
cp .env.example .env.local
#   GEMINI_API_KEY=...   (https://aistudio.google.com/apikey)
#   DATABASE_URL=...     (optional; otherwise embedded PGlite is used)

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). With no API key, the app runs in **demo mode** so the whole pipeline is testable offline.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | No (enables live AI) | Google AI Studio API key for Gemini. Without it → deterministic demo engine. |
| `GEMINI_MODEL` | No | Model override; default `gemini-3.5-flash-lite`, falls back to `gemini-3.1-flash-lite`. |
| `BLOB_STORE_ID` (+ OIDC) | Auto-injected on Vercel | Connects the `citeloop-data` private Vercel Blob store; when present, workspaces persist to Blob (no database setup needed). `BLOB_READ_WRITE_TOKEN` also works. |
| `DATABASE_URL` | Alternative | PostgreSQL connection string used when Blob credentials are absent (Neon / Supabase / local Postgres). If unset locally → embedded PGlite in `.data/pg`. |

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start Next.js dev server (Turbopack) |
| `pnpm build` | Production build + type check |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |

### Database

- **Local default:** PGlite (WASM Postgres) persists to `.data/pg` — zero setup, survives restarts. If `DATABASE_URL` is set, `pg` is used instead.
- **Vercel production:** a private **Vercel Blob** store (`citeloop-data`) is connected to the project (`BLOB_STORE_ID` + OIDC auth). Each project's workspace (project, scans, fixes, crawled pages) is stored as a private JSON document under `workspaces/`, so data persists across serverless instances with zero database setup.
- **PostgreSQL option:** setting `DATABASE_URL` (Neon, Supabase, Vercel Postgres, RDS) is also supported; schema is auto-created (`CREATE TABLE IF NOT EXISTS`) on first query; SSL is enabled automatically for non-local hosts.

---

## Live deployment (Vercel)

1. Push this repo to GitHub (public).
2. In **Vercel → Add New → Project**, import the repo (framework preset: Next.js; no build config changes needed).
3. Connect a **Vercel Blob** store (`citeloop-data`, private) to the project so `BLOB_STORE_ID` is injected automatically — no external database needed. (PostgreSQL via `DATABASE_URL` still works as an alternative.)
4. Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.5-flash-lite`) in the same place.
5. Deploy. Workspaces persist to Blob on first request.
6. **Personal developer domain (assignment requirement 20 marks):** buy/connect your domain (e.g. `yourname.dev`, `.tech`, `.in`), add it in Vercel → Domains, configure DNS (A `76.76.21.21` or CNAME `cname.vercel-dns.com` as Vercel instructs), and make your personal domain either redirect to the live CiteLoop deployment or host a portfolio page that links prominently to the live app and repo. Update the **Links** table at the top of this README with all URLs.

> **Note on AI mode in production:** add `GEMINI_API_KEY` in Vercel so scans show **"Live AI · gemini-3.5-flash-lite"** and use real model generations. Without a key the app still works but labels itself **Demo mode**.

### Pre-submission checklist (Assignment 8)

- [x] `GEMINI_API_KEY` set on Vercel → live mode verified
- [x] Vercel Blob store connected → data persists across serverless instances
- [ ] Live URL added to Google Form
- [ ] Public GitHub repo pushed with README, LICENSE, screenshots
- [ ] Personal developer domain purchased and linked to the deployment
- [ ] 5–10 min YouTube video recorded (script: [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md)) and linked in README
- [ ] Submit form: https://forms.gle/vg8gNRuenMmEtS1C7

---

## Verification performed

Tested locally against the production build (`pnpm build && pnpm start`) and on the live Vercel deployment:

- **Lint + type check + build:** `pnpm lint` reports zero problems; `pnpm build` passes on Next.js 16.5.3 (Turbopack, cacheComponents/partial prefetching).
- **API flow (demo mode):** create project → auto-suggested prompts → scan (crawl + 14-check audit + 5 prompt analyses) → generate all five fix kinds (FAQPage JSON-LD validated as parseable JSON) → delete draft → suggest prompts → PATCH prompts → delete project → 404 after delete.
- **Session isolation:** another session gets `404` for project access and `"Draft not found"` for draft deletion.
- **Error handling:** missing brand → 400; invalid kind → 400; fix without scan → 400.
- **Crawler:** tested on `example.com` (score 17/100) and `linear.app` (5 pages crawled, 5,464 words, JSON-LD `WebPage`/`SoftwareApplication`, llms.txt/robots.txt/sitemap detected, score 92/100).
- **Browser UI (Playwright/Chromium, 1440×1000 and 390×844):** landing form → autoscan → workspace KPIs/charts → prompt add/remove/suggest → Fix Studio generate/preview/copy/delete → Site Audit tab → second scan produces 2-scan trend + history selector → dashboard listing → mobile layout. **Zero console or page errors.**
- **Production deployment (https://citeloop-ten.vercel.app):** `/api/status` returns `{"mode":"live","engine":"gemini-3.5-flash-lite"}`. Full flow verified on Vercel: create project → fetch workspace → live scan (7 prompts, 100% mention rate, 30% share of voice, 82/100 audit) → live FAQ draft grounded in 3 `linear.app` pages → dashboard listing — data persists across serverless instances via the connected private Vercel Blob store. Playwright run against the deployed URL verified landing, dashboard, workspace, Fix Studio UI draft generation (`llms.txt`), and Site Audit tab with zero console/page errors.
- **Live AI mode (verified with Gemini):** with `GEMINI_API_KEY` set, `/api/status` reports `{"mode":"live","engine":"gemini-3.5-flash-lite"}`. End-to-end live run on `linear.app`: AI prompt suggestions (7 prompts), visibility scan (5 prompts, mention rate 100%, share of voice 31%, avg position #1.0, real competitor mentions and cited sources), and Fix Studio drafts (Answer-ready FAQ, `llms.txt`, FAQPage JSON-LD) grounded in retrieved `linear.app` excerpts. Browser UI verified in live mode with zero console/page errors; README screenshots show live mode.

---

## Demo video

See [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md) for a timecoded 7–9 minute script covering: problem, Curium research & funding, why now, product walkthrough + live demo, AI architecture & stack, future scope.

**Video link:** _add YouTube URL here after recording_

---

## Future scope

- **Multi-engine sampling:** query multiple answer engines/APIs (Gemini, OpenAI, Perplexity, Google AI Overviews where licensed) and show per-engine visibility breakdowns.
- **Scheduled monitoring & alerts:** weekly re-scans, email/Slack alerts when mention rate or a key prompt regresses.
- **Prompt discovery from real demand:** import queries from Search Console / People Also Ask and cluster them into buyer-intent prompts.
- **Publishing integrations:** one-click publish FAQ/comparison pages and JSON-LD to Webflow, WordPress, Shopify, Framer or a GitHub PR.
- **Attribution:** track AI referral traffic (server log / analytics integration) and correlate visibility changes with conversions.
- **Stronger RAG:** hybrid BM25 + embeddings, re-ranking, claim-level citation checks and human approval before publishing.
- **Team workspaces & billing:** Clerk/Auth.js login, agency multi-client dashboards, usage-based subscriptions (Stripe).
- **Competitor benchmarking across time:** share-of-voice shifts, competitor content-change detection.
- **Deeper audit:** JavaScript-rendered crawling (Playwright), more schema types (Product, Organization, Review, HowTo), Core Web Vitals and brand-entity checks.
- **Localization:** multi-language and multi-region prompt sets for global brands.

---

## License & attribution

- **Code:** MIT License © 2026 Kavya Srivastava — see [`LICENSE`](LICENSE).
- **Inspiration:** Curium's reported mission (see sources above). Not affiliated with Curium.
- **Open-source concepts:** projects listed in [Open-source references & licenses](#open-source-references--licenses); no code copied.
- **Built for:** Assignment 8 — AI-Powered Startup Replication Challenge, December 2026.
