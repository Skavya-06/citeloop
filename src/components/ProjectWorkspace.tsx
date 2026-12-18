"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ExternalLink,
  History,
  Loader2,
  Radar,
  TrendingDown,
  TrendingUp,
  Wand2,
  X,
} from "lucide-react";
import { AuditPanel } from "./AuditPanel";
import { ShareOfVoiceBars, TrendChart, TrendLegend, type TrendPoint } from "./Charts";
import { FixStudio } from "./FixStudio";
import { Logo } from "./Logo";
import { pct, shortDate, timeAgo } from "@/lib/format";
import { normalizeBrandKey } from "@/lib/url";
import type { FixDraft, FixKind, Project, Scan } from "@/lib/types";

interface Bundle {
  project: Project;
  scans: Scan[];
  fixes: FixDraft[];
  meta: { mode: "live" | "demo"; engine: string };
}

type Tab = "overview" | "studio" | "audit";

const SCAN_STEPS = [
  "Crawling your site like an AI bot (robots.txt, llms.txt, schema)…",
  "Sampling buyer prompts with the AI engine…",
  "Measuring share of voice against competitors…",
  "Scoring AI-readiness and storing your scan…",
];

const EMPTY_SCANS: Scan[] = [];

export function ProjectWorkspace({ id }: { id: string }) {
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanStep, setScanStep] = useState(0);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [newPrompt, setNewPrompt] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [savingPrompts, setSavingPrompts] = useState(false);
  const [generatingFix, setGeneratingFix] = useState<FixKind | null>(null);
  const [fixError, setFixError] = useState<string | null>(null);
  const [openFixId, setOpenFixId] = useState<string | null>(null);
  const autoRan = useRef(false);

  const runScan = useCallback(async () => {
    setScanning(true);
    setScanStep(0);
    setScanError(null);
    setFixError(null);
    setTab("overview");
    try {
      const res = await fetch(`/api/projects/${id}/scans`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scan failed");
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              scans: [data.scan as Scan, ...prev.scans],
              meta: data.meta ?? prev.meta,
            }
          : prev,
      );
      setSelectedScanId((data.scan as Scan).id);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${id}`, { cache: "no-store" });
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load project");
        if (cancelled) return;
        setBundle(data as Bundle);
        if (!autoRan.current) {
          const url = new URL(window.location.href);
          if (url.searchParams.get("autoscan") === "1" && (data as Bundle).scans.length === 0) {
            autoRan.current = true;
            url.searchParams.delete("autoscan");
            window.history.replaceState({}, "", url.toString());
            void runScan();
          }
        }
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load project");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, runScan]);

  useEffect(() => {
    if (!scanning) return;
    const timer = setInterval(() => setScanStep((s) => (s + 1) % SCAN_STEPS.length), 3400);
    return () => clearInterval(timer);
  }, [scanning]);

  const scans = bundle?.scans ?? EMPTY_SCANS;
  const selectedScan = useMemo(
    () => scans.find((s) => s.id === selectedScanId) ?? scans[0] ?? null,
    [scans, selectedScanId],
  );
  const selectedIdx = selectedScan ? scans.findIndex((s) => s.id === selectedScan.id) : -1;
  const prevScan = selectedIdx >= 0 ? (scans[selectedIdx + 1] ?? null) : null;

  const trend: TrendPoint[] = useMemo(
    () =>
      [...scans]
        .reverse()
        .map((s, i) => ({
          label: `Scan ${i + 1}`,
          mention: Math.round(s.visibility.mentionRate * 100),
          voice: Math.round(s.visibility.shareOfVoice * 100),
          readiness: s.audit.score,
        })),
    [scans],
  );

  async function persistPrompts(prompts: string[]): Promise<boolean> {
    setSavingPrompts(true);
    setScanError(null);
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompts }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save prompts");
      setBundle((prev) => (prev ? { ...prev, project: data.project as Project } : prev));
      return true;
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to save prompts");
      return false;
    } finally {
      setSavingPrompts(false);
    }
  }

  async function addPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!bundle) return;
    const value = newPrompt.trim();
    if (!value) return;
    const existing = bundle.project.prompts;
    if (existing.some((p) => p.toLowerCase() === value.toLowerCase())) {
      setNewPrompt("");
      return;
    }
    if (existing.length >= 10) {
      setScanError("You can track up to 10 prompts per project.");
      return;
    }
    const ok = await persistPrompts([...existing, value]);
    if (ok) setNewPrompt("");
  }

  async function removePrompt(index: number) {
    if (!bundle) return;
    const next = bundle.project.prompts.filter((_, i) => i !== index);
    await persistPrompts(next);
  }

  async function suggestAiPrompts() {
    if (!bundle) return;
    setSuggesting(true);
    setScanError(null);
    try {
      const res = await fetch(`/api/projects/${id}/prompts`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to suggest prompts");
      const incoming = (data.prompts as string[]).map((p) => p.trim()).filter(Boolean);
      const merged: string[] = [...bundle.project.prompts];
      for (const p of incoming) {
        if (!merged.some((m) => m.toLowerCase() === p.toLowerCase())) merged.push(p);
      }
      await persistPrompts(merged.slice(0, 10));
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to suggest prompts");
    } finally {
      setSuggesting(false);
    }
  }

  async function generateFix(kind: FixKind) {
    setGeneratingFix(kind);
    setFixError(null);
    try {
      const res = await fetch(`/api/projects/${id}/fixes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, scanId: selectedScan?.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fix generation failed");
      setBundle((prev) => (prev ? { ...prev, fixes: [data.fix as FixDraft, ...prev.fixes] } : prev));
      setOpenFixId((data.fix as FixDraft).id);
    } catch (err) {
      setFixError(err instanceof Error ? err.message : "Fix generation failed");
    } finally {
      setGeneratingFix(null);
    }
  }

  async function deleteFix(fixId: string) {
    try {
      const res = await fetch(`/api/fixes/${fixId}`, { method: "DELETE" });
      if (res.ok) {
        setBundle((prev) => (prev ? { ...prev, fixes: prev.fixes.filter((f) => f.id !== fixId) } : prev));
        setOpenFixId((cur) => (cur === fixId ? null : cur));
      }
    } catch {
      // silent; keep draft
    }
  }

  if (notFound) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-24 text-center">
        <p className="text-5xl font-bold text-muted">404</p>
        <p className="text-lg font-semibold mt-3">Project not found</p>
        <p className="text-sm text-muted mt-1">It may have been deleted, or it belongs to another browser session.</p>
        <Link href="/app" className="btn btn-primary mt-6">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-24 text-center">
        <AlertTriangle className="text-warn" size={26} />
        <p className="font-semibold mt-3">Could not load this project</p>
        <p className="text-sm text-muted mt-1">{loadError}</p>
        <Link href="/app" className="btn btn-ghost mt-6">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 gap-2 text-muted text-sm">
        <Loader2 size={16} className="spin" /> Loading workspace…
      </div>
    );
  }

  const { project, meta, fixes } = bundle;

  return (
    <div className="flex-1 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-background/75 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/app" className="btn btn-ghost btn-sm" aria-label="Back to dashboard">
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Logo compact />
          </div>
          <div className="flex items-center gap-2.5">
            <span className={`chip hidden sm:inline-flex ${meta.mode === "live" ? "chip-accent" : "chip-warn"}`}>
              {meta.mode === "live" ? `Live AI · ${meta.engine}` : "Demo mode · add GEMINI_API_KEY"}
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => void runScan()} disabled={scanning}>
              {scanning ? (
                <>
                  <Loader2 size={14} className="spin" /> Scanning…
                </>
              ) : (
                <>
                  <Radar size={14} /> Run scan
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Project</p>
            <h1 className="text-3xl font-bold tracking-tight mt-1">{project.brand}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
              {project.website && (
                <a
                  href={project.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan hover:underline inline-flex items-center gap-1"
                >
                  {project.website.replace(/^https?:\/\//, "")} <ExternalLink size={12} />
                </a>
              )}
              {project.category && <span>{project.category}</span>}
              {project.competitors.length > 0 && (
                <span className="inline-flex flex-wrap gap-1.5">
                  {project.competitors.map((c) => (
                    <span key={c} className="chip chip-violet">
                      vs {c}
                    </span>
                  ))}
                </span>
              )}
            </div>
          </div>
          <div className="text-xs text-muted lg:text-right shrink-0">
            <p>{project.prompts.length} tracked prompt{project.prompts.length === 1 ? "" : "s"}</p>
            <p className="mt-0.5">{scans.length} scan{scans.length === 1 ? "" : "s"}</p>
          </div>
        </div>

        {scanError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-[color:#fecdd3]">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{scanError}</span>
          </div>
        )}

        {scanning && (
          <div className="card mt-5 p-5 border-accent/30">
            <div className="flex items-center gap-3">
              <Loader2 className="spin text-accent shrink-0" size={18} />
              <div>
                <p className="font-semibold text-sm">{SCAN_STEPS[scanStep]}</p>
                <p className="text-xs text-muted mt-0.5">
                  Sampling buyer prompts, crawling your site and scoring readiness — usually 15–40 seconds.
                </p>
              </div>
            </div>
            <div className="mt-3.5 flex gap-1.5">
              {SCAN_STEPS.map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors ${i <= scanStep ? "bg-accent" : "bg-white/10"}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Prompts manager */}
        <div className="card p-5 mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-sm">
                Tracked buyer prompts <span className="text-muted font-normal">({project.prompts.length}/10)</span>
              </h2>
              <p className="text-xs text-muted mt-0.5">
                The exact questions we sample from the AI assistant. Edit them or let AI suggest more.
              </p>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => void suggestAiPrompts()}
              disabled={suggesting || scanning || savingPrompts}
            >
              {suggesting ? (
                <>
                  <Loader2 size={13} className="spin" /> Suggesting…
                </>
              ) : (
                <>
                  <Wand2 size={13} /> Suggest with AI
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            {project.prompts.map((p, i) => (
              <div
                key={`${p}-${i}`}
                className="flex items-center gap-2.5 text-sm bg-white/[0.02] border border-line rounded-lg px-3 py-2"
              >
                <span className="mono text-[10px] text-muted w-4 shrink-0">{i + 1}</span>
                <span className="flex-1 min-w-0">{p}</span>
                <button
                  onClick={() => void removePrompt(i)}
                  disabled={scanning || savingPrompts || project.prompts.length <= 1}
                  className="text-muted hover:text-danger disabled:opacity-30 transition-colors shrink-0"
                  aria-label={`Remove prompt ${i + 1}`}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addPrompt} className="mt-3 flex gap-2">
            <input
              className="input"
              placeholder="Add a buyer prompt, e.g. best protein powder in India for beginners"
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              maxLength={160}
              disabled={scanning}
            />
            <button
              type="submit"
              className="btn btn-ghost"
              disabled={!newPrompt.trim() || scanning || savingPrompts || project.prompts.length >= 10}
            >
              Add
            </button>
          </form>
        </div>

        {/* Tabs + scan selector */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 p-1 rounded-xl border border-line bg-white/[0.02]">
            <button className={`tab ${tab === "overview" ? "tab-active" : ""}`} onClick={() => setTab("overview")}>
              Overview
            </button>
            <button className={`tab ${tab === "studio" ? "tab-active" : ""}`} onClick={() => setTab("studio")}>
              Fix Studio{fixes.length > 0 ? ` (${fixes.length})` : ""}
            </button>
            <button className={`tab ${tab === "audit" ? "tab-active" : ""}`} onClick={() => setTab("audit")}>
              Site Audit
            </button>
          </div>

          {scans.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <History size={13} />
              <select
                value={selectedScan?.id ?? ""}
                onChange={(e) => setSelectedScanId(e.target.value)}
                className="bg-surface border border-line rounded-lg px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
                aria-label="Select scan"
              >
                {scans.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    Scan {scans.length - i} · {shortDate(s.createdAt)} · {s.audit.score}/100
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-5">
          {tab === "overview" && (
            <OverviewTab
              project={project}
              scan={selectedScan}
              prevScan={prevScan}
              trend={trend}
              engine={meta.engine}
              mode={meta.mode}
              scanning={scanning}
              onRunScan={() => void runScan()}
            />
          )}
          {tab === "studio" && (
            <FixStudio
              scan={selectedScan}
              fixes={fixes}
              generating={generatingFix}
              error={fixError}
              openFixId={openFixId}
              onOpenFix={setOpenFixId}
              onGenerate={(kind) => void generateFix(kind)}
              onDelete={(fixId) => void deleteFix(fixId)}
            />
          )}
          {tab === "audit" && (
            <>
              {selectedScan ? (
                <AuditPanel audit={selectedScan.audit} />
              ) : (
                <EmptyScan
                  project={project}
                  engine={meta.engine}
                  scanning={scanning}
                  onRunScan={() => void runScan()}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function EmptyScan({
  project,
  engine,
  scanning,
  onRunScan,
}: {
  project: Project;
  engine: string;
  scanning: boolean;
  onRunScan: () => void;
}) {
  return (
    <div className="card p-10 text-center fade-up">
      <Radar className="mx-auto text-accent" size={26} />
      <h2 className="text-xl font-bold mt-3">Run your first visibility scan</h2>
      <p className="text-sm text-muted mt-1.5 max-w-lg mx-auto">
        We crawl {project.website ? project.website.replace(/^https?:\/\//, "") : "your site"}, sample{" "}
        {project.prompts.length || "AI-suggested"} buyer prompt{project.prompts.length === 1 ? "" : "s"} with {engine}, measure
        share of voice against your competitors and score your GEO readiness.
      </p>
      <button className="btn btn-primary mt-5" onClick={onRunScan} disabled={scanning}>
        {scanning ? (
          <>
            <Loader2 size={15} className="spin" /> Scanning…
          </>
        ) : (
          <>
            <Radar size={15} /> Run visibility scan
          </>
        )}
      </button>
    </div>
  );
}

function OverviewTab({
  project,
  scan,
  prevScan,
  trend,
  engine,
  mode,
  scanning,
  onRunScan,
}: {
  project: Project;
  scan: Scan | null;
  prevScan: Scan | null;
  trend: TrendPoint[];
  engine: string;
  mode: "live" | "demo";
  scanning: boolean;
  onRunScan: () => void;
}) {
  if (!scan) {
    return <EmptyScan project={project} engine={engine} scanning={scanning} onRunScan={onRunScan} />;
  }

  const v = scan.visibility;
  const prev = prevScan?.visibility ?? null;
  const brandKey = normalizeBrandKey(project.brand);

  const isBrand = (name: string) => {
    const key = normalizeBrandKey(name);
    return key === brandKey || (brandKey.length >= 4 && key.includes(brandKey));
  };

  return (
    <div className="space-y-5 fade-up">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Kpi
          label="Mention rate"
          value={pct(v.mentionRate)}
          sub={`of ${v.promptsRun} sampled prompt${v.promptsRun === 1 ? "" : "s"}`}
          delta={prev ? (v.mentionRate - prev.mentionRate) * 100 : null}
          suffix=" pts"
        />
        <Kpi
          label="Share of voice"
          value={pct(v.shareOfVoice)}
          sub="of tracked brand mentions"
          delta={prev ? (v.shareOfVoice - prev.shareOfVoice) * 100 : null}
          suffix=" pts"
        />
        <Kpi
          label="Avg. position"
          value={v.avgPosition != null ? `#${v.avgPosition.toFixed(1)}` : "—"}
          sub={v.avgPosition != null ? "when you appear in answers" : "not mentioned yet"}
          delta={prev && prev.avgPosition != null && v.avgPosition != null ? v.avgPosition - prev.avgPosition : null}
          suffix=""
          goodWhenUp={false}
        />
        <Kpi
          label="Site readiness"
          value={`${scan.audit.score}`}
          sub="AI-citability / 100"
          delta={prevScan ? scan.audit.score - prevScan.audit.score : null}
          suffix=" pts"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Share of voice</h3>
              <p className="text-xs text-muted mt-0.5">Who AI answers recommend on your tracked prompts</p>
            </div>
            <span className="chip">{v.results.length} answers</span>
          </div>
          <div className="mt-5">
            <ShareOfVoiceBars rows={v.leaderboard} />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Visibility trend</h3>
              <p className="text-xs text-muted mt-0.5">
                {trend.length > 1 ? "Movement across your scans (0–100 scale)" : "Run another scan after publishing fixes to see movement"}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <TrendChart data={trend} />
            <div className="mt-3">
              <TrendLegend />
            </div>
          </div>
        </div>
      </div>

      {/* Prompt results */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Prompt-by-prompt answers</h3>
            <p className="text-xs text-muted mt-0.5">
              Sampled with {mode === "live" ? engine : "the local demo engine"} on {timeAgo(scan.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="chip chip-accent">{v.results.filter((r) => r.brandMentioned).length} mentioned</span>
            <span className="chip chip-danger">{v.gaps.length} missed</span>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {v.results.map((r, idx) => (
            <div key={`${r.prompt}-${idx}`} className="card-tight p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-medium flex-1 min-w-[200px]">
                  <span className="mono text-[10px] text-muted mr-2">P{idx + 1}</span>
                  &ldquo;{r.prompt}&rdquo;
                </p>
                {r.brandMentioned ? (
                  <span className="chip chip-accent shrink-0">
                    <Check size={11} /> Mentioned #{r.brandPosition} · {r.brandSentiment}
                  </span>
                ) : (
                  <span className="chip chip-danger shrink-0">
                    <X size={11} /> Not mentioned
                  </span>
                )}
              </div>

              <p className="text-xs text-muted mt-2.5 leading-relaxed whitespace-pre-line">{r.answer}</p>

              {r.mentions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.mentions.map((m, i) => (
                    <span
                      key={`${m.brand}-${i}`}
                      className={`chip ${isBrand(m.brand) ? "chip-accent" : "chip-violet"}`}
                      title={m.snippet}
                    >
                      #{m.position} {m.brand}
                    </span>
                  ))}
                </div>
              )}

              {r.citations.length > 0 && (
                <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
                  <span className="uppercase tracking-wider text-[10px]">Sources cited</span>
                  {r.citations.map((c, i) => (
                    <a
                      key={`${c.url}-${i}`}
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-cyan transition-colors max-w-[280px]"
                    >
                      <ExternalLink size={10} className="shrink-0" />
                      <span className="truncate">{c.title || c.url}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  delta,
  suffix,
  goodWhenUp = true,
}: {
  label: string;
  value: string;
  sub: string;
  delta: number | null;
  suffix: string;
  goodWhenUp?: boolean;
}) {
  const showDelta = delta != null && Math.abs(delta) >= 0.05;
  const good = showDelta ? (delta! > 0) === goodWhenUp : true;
  const DeltaIcon = showDelta && delta! > 0 ? (goodWhenUp ? TrendingUp : ArrowUpRight) : good ? TrendingDown : ArrowDownRight;

  return (
    <div className="card p-4.5 px-5 py-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{label}</p>
      <div className="mt-1.5 flex items-end justify-between gap-2">
        <p className="text-2xl sm:text-[28px] font-bold leading-none">{value}</p>
        {showDelta && (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold mono ${
              good ? "text-accent" : "text-danger"
            }`}
          >
            <DeltaIcon size={12} />
            {delta! > 0 ? "+" : ""}
            {Math.abs(delta!) % 1 === 0 ? Math.abs(delta!) : Math.abs(delta!).toFixed(1)}
            {suffix}
          </span>
        )}
      </div>
      <p className="text-[11px] text-muted mt-2">{sub}</p>
    </div>
  );
}
