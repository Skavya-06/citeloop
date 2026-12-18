import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  FileCheck2,
  Gauge,
  Layers,
  LineChart,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { LandingForm } from "@/components/LandingForm";
import { Logo } from "@/components/Logo";

const STEPS = [
  {
    icon: Radar,
    title: "Visibility Scan",
    text: "AI suggests the buyer prompts people ask assistants in your category, then samples live answers and measures your mention rate, share of voice, rank and sentiment vs competitors.",
  },
  {
    icon: Gauge,
    title: "GEO Readiness Audit",
    text: "We crawl your site like an AI crawler would: robots.txt access for GPTBot/ClaudeBot/PerplexityBot, llms.txt, JSON-LD schema, FAQ structure, comparison content and more — scored 0–100.",
  },
  {
    icon: Sparkles,
    title: "Fix Studio (RAG)",
    text: "Retrieval over your own pages turns each gap into publish-ready assets: answer-ready FAQs, comparison pages, FAQ JSON-LD, llms.txt and a prioritised 30-day GEO action plan.",
  },
];

const FEATURES = [
  {
    icon: Target,
    title: "Share-of-voice leaderboard",
    text: "See who AI assistants recommend instead of you on every tracked prompt.",
  },
  {
    icon: Bot,
    title: "Per-prompt answer analysis",
    text: "Inspect each AI answer, the brands it names, their positions, sentiment and cited sources.",
  },
  {
    icon: ShieldCheck,
    title: "AI-citability score",
    text: "14 weighted checks across crawlability, structure, authority and discoverability.",
  },
  {
    icon: FileCheck2,
    title: "Grounded fix drafts",
    text: "BM25 retrieval over your crawled pages keeps generated fixes factual — no invented claims.",
  },
  {
    icon: LineChart,
    title: "Closed-loop tracking",
    text: "Re-run scans after publishing and watch mention rate and readiness move over time.",
  },
  {
    icon: Layers,
    title: "Modern, open stack",
    text: "Next.js App Router, PostgreSQL, Gemini structured outputs, Recharts. Deploy on Vercel in minutes.",
  },
];

export default function Home() {
  return (
    <div className="flex-1 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-background/70 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
          <Logo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-muted">
            <a href="#how" className="hover:text-ink transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#why" className="hover:text-ink transition-colors">
              Why now
            </a>
          </nav>
          <Link href="/app" className="btn btn-ghost btn-sm">
            Dashboard <ArrowUpRight size={14} />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section id="audit" className="relative overflow-hidden scroll-mt-20">
          <div className="absolute inset-0 grid-bg pointer-events-none" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-16 lg:pt-24 lg:pb-24 grid lg:grid-cols-[1.05fr_0.95fr] gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 chip chip-accent mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-accent pulse-soft" />
                Generative Engine Optimization · self-serve
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
                Get <span className="gradient-text">recommended</span>
                <br />
                by AI assistants.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-muted max-w-xl leading-relaxed">
                Buyers now ask ChatGPT, Gemini and Claude <em className="text-ink not-italic">which product to buy</em>. If your
                brand is missing from those answers, you lose revenue you never see. CiteLoop audits your AI visibility,
                scores your site&apos;s AI-readiness, and generates the fixes — in one closed loop.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-3 max-w-lg">
                <div className="card-tight p-3.5">
                  <p className="text-2xl font-bold text-accent">915+</p>
                  <p className="text-[11px] text-muted mt-1 leading-snug">open-source GEO repos as of Nov 2026</p>
                </div>
                <div className="card-tight p-3.5">
                  <p className="text-2xl font-bold text-ink">$9M</p>
                  <p className="text-[11px] text-muted mt-1 leading-snug">seed for Curium (Dec 2026) — the inspiration</p>
                </div>
                <div className="card-tight p-3.5">
                  <p className="text-2xl font-bold text-ink">14</p>
                  <p className="text-[11px] text-muted mt-1 leading-snug">AI-readiness checks in every audit</p>
                </div>
              </div>
            </div>

            <div className="fade-up">
              <LandingForm />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-t border-line bg-black/10">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-accent">How CiteLoop works</p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">
                One loop: track, diagnose, fix, re-check.
              </h2>
              <p className="mt-3 text-muted">
                Existing tools stop at dashboards or static checklists. CiteLoop closes the loop between what AI answers say
                and what you publish on your site.
              </p>
            </div>
            <div className="mt-10 grid md:grid-cols-3 gap-4">
              {STEPS.map((step, i) => (
                <div key={step.title} className="card p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/12 border border-accent/25 text-accent">
                      <step.icon size={19} />
                    </span>
                    <span className="mono text-xs text-muted">0{i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-semibold text-lg">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-accent">Features</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">Everything a GEO workflow needs.</h2>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURES.map((f) => (
                <div key={f.title} className="card p-5">
                  <f.icon size={18} className="text-accent" />
                  <h3 className="mt-3 font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted leading-relaxed">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why now / research */}
        <section id="why" className="border-t border-line bg-black/10">
          <div className="mx-auto max-w-6xl px-5 py-20 grid lg:grid-cols-2 gap-10 items-start">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-accent">Why now</p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">
                A new discovery channel — and a funded race to own it.
              </h2>
              <p className="mt-4 text-muted leading-relaxed">
                On <strong className="text-ink">9 December 2026</strong>, San Francisco–based{" "}
                <strong className="text-ink">Curium</strong> (most of its team in Bengaluru) emerged from stealth with a{" "}
                <strong className="text-ink">$9M seed</strong> led by General Catalyst and Nexus Venture Partners, with Vicus
                Ventures participating. It helps brands get recommended inside answers from ChatGPT, Google AI and Claude.
              </p>
              <p className="mt-3 text-muted leading-relaxed">
                CiteLoop is an independent, original implementation inspired by that market — a self-serve version of the
                same idea, built from scratch for the AI-Powered Startup Replication Challenge. It is not affiliated with or a
                copy of Curium.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href="https://dealroom.co/news/180331-curium-raises-9m-to-get-brands-into-ai-answers/"
                  target="_blank"
                  rel="noreferrer"
                  className="chip hover:border-line2 transition-colors"
                >
                  Dealroom — Curium raises $9M ↗
                </a>
                <a
                  href="https://aifundingtracker.com/curium-funding/"
                  target="_blank"
                  rel="noreferrer"
                  className="chip hover:border-line2 transition-colors"
                >
                  AI Funding Tracker ↗
                </a>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-semibold">Open-source ecosystem we studied</h3>
              <p className="text-sm text-muted mt-1">
                Original code by CiteLoop, informed by the concepts and benchmarks of these open-source projects.
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                {[
                  {
                    name: "elmohq/elmo",
                    meta: "MIT · ~900★",
                    desc: "Self-hosted AEO/GEO visibility tracker: mentions, share of voice, sentiment, citations.",
                    href: "https://github.com/elmohq/elmo",
                  },
                  {
                    name: "Auriti-Labs/geo-optimizer-skill",
                    meta: "MIT · ~1.5k★",
                    desc: "Scores a site 0–100 on AI-answer readiness: crawler access, structured data, discovery.",
                    href: "https://github.com/Auriti-Labs/geo-optimizer-skill",
                  },
                  {
                    name: "yaojingang/GEOInflow",
                    meta: "MIT · ~900★",
                    desc: "Self-hosted AI crawler and AI referral analytics.",
                    href: "https://github.com/yaojingang/GEOInflow",
                  },
                  {
                    name: "GEO-optim/GEO",
                    meta: "Apache-2.0 · ~360★",
                    desc: "Research code for the 2023 GEO paper that named the field.",
                    href: "https://github.com/GEO-optim/GEO",
                  },
                ].map((repo) => (
                  <li key={repo.name} className="card-tight p-3.5">
                    <a href={repo.href} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 group">
                      <span className="mono text-[13px] text-ink group-hover:text-accent transition-colors">{repo.name}</span>
                      <span className="chip shrink-0">{repo.meta}</span>
                    </a>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">{repo.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-4xl px-5 py-20 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Is your brand in the <span className="gradient-text">AI answer</span>?
            </h2>
            <p className="mt-3 text-muted max-w-xl mx-auto">
              Run a visibility scan on your brand in under a minute and get a concrete 30-day plan to start showing up.
            </p>
            <div className="mt-7 flex items-center justify-center gap-3">
              <a href="#audit" className="btn btn-primary">
                Run a free audit <ArrowUpRight size={16} />
              </a>
              <Link href="/app" className="btn btn-ghost">
                Open dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2.5">
            <Logo compact />
            <span>CiteLoop — an original Generative Engine Optimization project.</span>
          </div>
          <span>Assignment 8 · AI-Powered Startup Replication Challenge</span>
        </div>
      </footer>
    </div>
  );
}
