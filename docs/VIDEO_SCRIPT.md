# CiteLoop — Demo Video Script (5–10 minutes)

**Target length:** 7–9 minutes
**Format:** Screen recording (1440p or 1080p) + voice-over, optional webcam bubble
**Upload:** YouTube (public or unlisted) → paste link into README **Demo video** section and the submission form

## Before you hit record

- [ ] Have the deployed app open (`https://<your-deployment>.vercel.app`) with `GEMINI_API_KEY` configured so the header shows **Live AI · gemini-3.5-flash-lite**.
- [ ] Prepare a real website to scan (a friend's business, your own project, or a small brand site with good content). Avoid `example.com` — it scores 17/100 and its placeholder text makes fix drafts look awkward.
- [ ] Have a second browser tab ready on the `Why now` section of the landing page and one on the GitHub repo.
- [ ] Check microphone levels, close notification-heavy apps, hide personal tabs/bookmarks.
- [ ] Optional slides (4–5): Title, Problem, Curium research, Architecture, Future scope.

## Storyboard & timing

### 0:00 – 0:35 · Hook + introduction

**On screen:** Landing page hero.

**Say:**
> "When was the last time you googled 'best X for Y'? Odds are you asked ChatGPT or Gemini instead. Those answers mention three or four brands — and if your brand isn't one of them, you lose customers you never even see. I'm Kavya, and this is CiteLoop — a self-serve Generative Engine Optimization platform I built for Assignment 8."

### 0:35 – 1:45 · Problem statement

**On screen:** A slide or the landing page hero copy.

**Cover:**
- Buyers ask AI assistants for recommendations; answers synthesize a handful of brands.
- Traditional SEO dashboards don't tell you whether AI names you.
- Existing tools are fragmented: visibility trackers report gaps, checklists list generic fixes, content tools write in isolation. Nobody closes the loop from *gap → content → re-measure*.
- Target users: SMBs/startups in considered-purchase categories, agencies, indie builders.

### 1:45 – 3:00 · Startup research: Curium

**On screen:** Landing **Why now** section + sources (Dealroom / AI Funding Tracker), or 2 slides.

**Cover:**
- Startup chosen: **Curium** — emerged from stealth **9 December 2026** with a **$9M seed** led by **General Catalyst** and **Nexus Venture Partners**, with **Vicus Ventures**; San Francisco HQ, much of the team in Bengaluru; CEO Ameet Deshpande.
- Product: gets brands recommended in AI answers (ChatGPT, Google AI, Claude) by finding gaps and creating content to fix them — GEO.
- **Why now:** VC money entering the category; **915+ GEO repos** on GitHub with **858 created in 2026**; buyer behavior shifting to AI answers; workflow is naturally AI-native.
- Open-source ecosystem studied: `geo-optimizer-skill` (MIT), `elmo` (MIT), `GEOInflow` (MIT), `limelit-co/open` (Apache-2.0), `GEO-optim/GEO` (Apache-2.0), `AutoGEO` (MIT) — concepts as benchmarks only.
- **Originality:** CiteLoop is an independent, self-serve interpretation built from scratch — not affiliated with or copied from Curium. Point to the original UI/design and the closed-loop product design.

### 3:00 – 3:45 · Product overview & architecture

**On screen:** Architecture slide or GitHub README mermaid diagram.

**Cover:**
- **Next.js 16** App Router + Route Handlers, React 19, Tailwind v4, Recharts.
- **PostgreSQL** (`pg`) in production, embedded **PGlite** locally for zero-setup dev.
- **Gemini API structured outputs** for prompt suggestions, answer analysis and fix drafts; **BM25 retrieval** over crawled pages for grounding; **cheerio** crawler.
- Anonymous session workspace via httpOnly cookie; deploy on **Vercel**.

### 3:45 – 6:30 · Live demo

**On screen:** Drive the deployed app. Actions below.

1. **Landing → New audit (0:15):**
   - Type a brand, website, category, competitors. Mention "No signup — instant workspace."
   - Submit; workspace opens and the progress banner shows the four scan stages.
2. **Overview (1:00):**
   - KPI cards: mention rate, share of voice, average position, site readiness.
   - Share-of-voice leaderboard and trend chart.
   - Scroll through prompt answers: mention chips (`#2 Brand`), sentiment, competitor positions, citations; point out a "Not mentioned" gap prompt.
   - Show the **tracked prompts** manager: add one prompt or click **Suggest with AI**; explain max 10 prompts.
3. **Fix Studio (0:45):**
   - Switch to the tab. Point out five deliverable types.
   - Click **Generate** on *Answer-ready FAQ*; wait for the draft; click **Preview**; scroll the Markdown; hit **Copy** / **Download**.
   - Generate *FAQ JSON-LD schema* and note it uses the scanned gaps; mention drafts are grounded in BM25-retrieved excerpts from the brand's own site.
   - Briefly note the draft was stored in the workspace database.
4. **Site Audit (0:35):**
   - Switch to **Site Audit**. Show the score ring, passed/warn/fail counts, signal chips (`llms.txt`, robots, AI crawlers allowed, JSON-LD, sitemap, words).
   - Read one priority issue with its concrete fix; scroll the four categories.
5. **Re-scan + dashboard (0:15):**
   - Click **Run scan** again; show scan history selector and trend line with two points.
   - Navigate to **Dashboard** and show the project card with latest metrics.

_Tip: if a live scan takes 20–40 seconds, cut the waiting portion in editing; keep the progress banner in for 2–3 seconds._

### 6:30 – 7:15 · AI implementation deep-dive

**On screen:** `src/lib/ai.ts` and `src/lib/retrieve.ts` in the repo (or a slide).

**Cover:**
- **Prompt suggestion:** Gemini structured output returning a string array; no brand-name stuffing.
- **Answer sampling:** model acts as an independent buying-advice assistant; strict `responseSchema` for `{ answer, mentions[{brand, position, sentiment, snippet}], citations[{title,url}] }`; server-side sanitization; brand matching via normalized keys + hostname.
- **Why this is meaningful AI (not a gimmick):** the LLM both *simulates the answer-engine surface being measured* and *generates grounded fixes*, while deterministic code computes all metrics and audits.
- **RAG:** 180-word chunks with 30-word overlap → BM25 (k1 1.5, b 0.75, title boost) → top-6 excerpts injected into the fix prompt with strict grounding instructions.
- **Reliability:** model fallbacks, retry/backoff on 429/5xx, smoke-tested API; deterministic demo engine when no key is configured.
- **Methodology honesty:** CiteLoop samples Gemini as the answer engine through its official API; it does not scrape ChatGPT/Perplexity. Multi-engine support is on the roadmap.

### 7:15 – 8:00 · Future scope + close

**On screen:** Future scope list from README or a slide.

**Cover:**
- Multi-engine sampling & per-engine visibility; scheduled monitoring/alerts; Search Console prompt import; one-click publishing to CMS; AI referral attribution; hybrid BM25 + embeddings; auth/teams/billing; JS-rendered crawling; localization.
- **Links call-to-action:** live deployment URL, GitHub repo, personal developer domain, README with funding sources and screenshots.
- Thank the viewer; mention it's built for Assignment 8.

## YouTube metadata

**Title:** `CiteLoop — Get recommended by AI assistants | AI-Powered Startup Replication Challenge`

**Description:**
```
CiteLoop is a self-serve Generative Engine Optimization (GEO) platform inspired by Curium's $9M seed (Dec 2026).
Live app: <deployment URL>
Code: <GitHub repo URL>
Portfolio: <personal domain>
Built with Next.js 16, PostgreSQL/PGlite, Gemini structured outputs and BM25 RAG.
Assignment 8 — AI-Powered Startup Replication Challenge.
Timestamps:
0:00 Intro
0:35 Problem
1:45 Startup research: Curium
3:00 Architecture & stack
3:45 Live demo
6:30 AI implementation
7:15 Future scope
```

**Thumbnail idea:** dark CiteLoop UI screenshot with score ring + share-of-voice bars and bold text: **"Get recommended by AI"**.

## Assignment rubric self-check

- [x] **Problem statement & startup research (20):** covered at 0:35–3:00 with funding details, investors, dates, sources, OSS ecosystem.
- [x] **Originality (10):** independent product, original UI, explicit "not a copy" disclaimer.
- [x] **UI/UX + backend + DB + functionality (10):** full live demo of scan, audit, fix studio, dashboard, persistence.
- [x] **Meaningful AI integration (10):** structured outputs + answer sampling + BM25 RAG explained at 6:30.
- [x] **GitHub/docs/code quality (10):** repo walkthrough + README.
- [x] **Live deployment (10):** demo runs on the Vercel deployment.
- [x] **YouTube (10):** 5–10 minutes, covers all required segments.
- [x] **Personal portfolio domain (20):** mentioned in CTA; ensure the domain links to the deployment.
