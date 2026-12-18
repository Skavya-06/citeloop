"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Loader2, Plus, Trash2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import type { Project } from "@/lib/types";
import { pct, shortDate } from "@/lib/format";

interface Item {
  project: Project;
  latest: {
    mentionRate: number;
    shareOfVoice: number;
    readinessScore: number;
    promptsRun: number;
    createdAt: string;
  } | null;
  scanCount: number;
}

export default function DashboardPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [meta, setMeta] = useState<{ mode: "live" | "demo"; engine: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/projects", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load projects");
        if (cancelled) return;
        setItems(data.items);
        setMeta(data.meta);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load projects");
        setItems([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onDelete(id: string) {
    if (!confirm("Delete this project and all of its scans and drafts?")) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) setItems((prev) => (prev ?? []).filter((i) => i.project.id !== id));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-background/70 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="hidden sm:inline text-xs text-muted border-l border-line pl-4">Workspace</span>
          </div>
          <div className="flex items-center gap-2.5">
            {meta && (
              <span className={`chip ${meta.mode === "live" ? "chip-accent" : "chip-warn"}`}>
                {meta.mode === "live" ? `Live AI · ${meta.engine}` : "Demo mode"}
              </span>
            )}
            <Link href="/" className="btn btn-primary btn-sm">
              <Plus size={15} /> New audit
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Your projects</h1>
            <p className="text-sm text-muted mt-1">
              Every project keeps its tracked prompts, scan history and Fix Studio drafts.
            </p>
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-[color:var(--danger)]">{error}</p>}

        {items === null && (
          <div className="mt-10 flex items-center gap-2 text-muted text-sm">
            <Loader2 size={16} className="spin" /> Loading projects…
          </div>
        )}

        {items !== null && items.length === 0 && (
          <div className="card mt-8 p-10 text-center">
            <p className="text-lg font-semibold">No projects yet</p>
            <p className="text-sm text-muted mt-1 max-w-md mx-auto">
              Start with a brand name and website. CiteLoop will suggest buyer prompts, scan AI answers and audit your site.
            </p>
            <Link href="/" className="btn btn-primary mt-5">
              Run your first audit <ArrowUpRight size={15} />
            </Link>
          </div>
        )}

        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(items ?? []).map(({ project, latest, scanCount }) => (
            <div key={project.id} className="card p-5 flex flex-col group fade-up">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/app/projects/${project.id}`}
                    className="font-semibold text-lg truncate block hover:text-accent transition-colors"
                  >
                    {project.brand}
                  </Link>
                  <p className="text-xs text-muted truncate mt-0.5">
                    {project.website ? project.website.replace(/^https?:\/\//, "") : "No website"}
                  </p>
                </div>
                <button
                  className="btn btn-danger btn-sm opacity-70 hover:opacity-100"
                  onClick={() => void onDelete(project.id)}
                  disabled={deleting === project.id}
                  aria-label={`Delete ${project.brand}`}
                >
                  {deleting === project.id ? <Loader2 size={13} className="spin" /> : <Trash2 size={13} />}
                </button>
              </div>

              {project.category && <span className="chip mt-3 self-start">{project.category}</span>}

              {latest ? (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Metric label="Mention" value={pct(latest.mentionRate)} />
                  <Metric label="Voice" value={pct(latest.shareOfVoice)} />
                  <Metric label="Ready" value={`${latest.readinessScore}`} />
                </div>
              ) : (
                <div className="mt-4 card-tight p-3 text-xs text-muted">No scan yet — open the project to run one.</div>
              )}

              <div className="mt-4 pt-4 border-t border-line flex items-center justify-between text-xs text-muted">
                <span>
                  {scanCount} scan{scanCount === 1 ? "" : "s"}
                  {latest ? ` · last ${shortDate(latest.createdAt)}` : ""}
                </span>
                <Link
                  href={`/app/projects/${project.id}`}
                  className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
                >
                  Open <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-tight px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <p className="text-sm font-bold mt-0.5">{value}</p>
    </div>
  );
}
