"use client";

import { useState } from "react";
import {
  Braces,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  GitCompareArrows,
  ListChecks,
  Loader2,
  MessageSquareText,
  Sparkles,
  Trash2,
} from "lucide-react";
import { FIX_KINDS, type FixDraft, type FixKind, type Scan } from "@/lib/types";
import { timeAgo } from "@/lib/format";

const KIND_ICONS: Record<FixKind, typeof ListChecks> = {
  action_plan: ListChecks,
  faq: MessageSquareText,
  comparison: GitCompareArrows,
  schema: Braces,
  llmstxt: FileText,
};

interface Props {
  scan: Scan | null;
  fixes: FixDraft[];
  generating: FixKind | null;
  error: string | null;
  openFixId: string | null;
  onOpenFix: (id: string | null) => void;
  onGenerate: (kind: FixKind) => void;
  onDelete: (id: string) => void;
}

export function FixStudio({ scan, fixes, generating, error, openFixId, onOpenFix, onGenerate, onDelete }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyFix(fix: FixDraft) {
    try {
      await navigator.clipboard.writeText(fix.content);
      setCopiedId(fix.id);
      setTimeout(() => setCopiedId((cur) => (cur === fix.id ? null : cur)), 1600);
    } catch {
      // clipboard may be unavailable
    }
  }

  function downloadFix(fix: FixDraft) {
    const meta = FIX_KINDS.find((k) => k.kind === fix.kind);
    const blob = new Blob([fix.content], { type: meta?.mime ?? "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fix.kind}-${fix.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${meta?.kind === "schema" ? "json" : meta?.kind === "llmstxt" ? "txt" : "md"}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!scan) {
    return (
      <div className="card p-10 text-center fade-up">
        <Sparkles className="mx-auto text-accent" size={24} />
        <p className="font-semibold mt-3">Run a visibility scan first</p>
        <p className="text-sm text-muted mt-1 max-w-md mx-auto">
          Fix Studio uses your latest scan gaps and your crawled site content to write grounded, publish-ready assets.
        </p>
      </div>
    );
  }

  const meta = FIX_KINDS.find((k) => k.kind === generating);

  return (
    <div className="space-y-5 fade-up">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Fix Studio · retrieval-augmented</p>
            <h3 className="text-xl font-bold mt-1">Turn AI-answer gaps into publish-ready assets</h3>
            <p className="text-sm text-muted mt-1 max-w-2xl">
              Each draft is generated from your latest scan (missing prompts, competitors cited instead of you, audit issues)
              plus the most relevant excerpts retrieved from your own crawled pages — so claims stay grounded.
            </p>
          </div>
          {meta && (
            <span className="chip chip-accent">
              <Loader2 size={12} className="spin" /> Writing {meta.label.toLowerCase()}…
            </span>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-[color:var(--danger)]">{error}</p>}

        <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FIX_KINDS.map(({ kind, label, description }) => {
            const Icon = KIND_ICONS[kind];
            const busy = generating === kind;
            return (
              <div key={kind} className="card-tight p-4 flex flex-col">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/12 border border-accent/25 text-accent">
                    <Icon size={15} />
                  </span>
                  <p className="font-semibold text-sm">{label}</p>
                </div>
                <p className="text-xs text-muted mt-2 leading-relaxed flex-1">{description}</p>
                <button
                  className="btn btn-ghost btn-sm mt-3 self-start"
                  onClick={() => onGenerate(kind)}
                  disabled={generating !== null}
                >
                  {busy ? (
                    <>
                      <Loader2 size={13} className="spin" /> Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} /> Generate
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">Generated drafts ({fixes.length})</h3>
          <span className="text-xs text-muted">Stored in your workspace</span>
        </div>

        {fixes.length === 0 ? (
          <p className="text-sm text-muted mt-4">
            No drafts yet. Pick a deliverable above and hit Generate — the first draft usually takes 5–15 seconds.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {fixes.map((fix) => {
              const Icon = KIND_ICONS[fix.kind] ?? Sparkles;
              const kindMeta = FIX_KINDS.find((k) => k.kind === fix.kind);
              const open = openFixId === fix.id;
              return (
                <div key={fix.id} className="card-tight overflow-hidden">
                  <div className="p-4 flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 border border-line text-accent shrink-0">
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{fix.title}</p>
                      <p className="text-[11px] text-muted mt-0.5">
                        {kindMeta?.label ?? fix.kind} · {timeAgo(fix.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button className="btn btn-ghost btn-sm" onClick={() => onOpenFix(open ? null : fix.id)}>
                        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        {open ? "Hide" : "Preview"}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => void copyFix(fix)} aria-label="Copy draft">
                        {copiedId === fix.id ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
                        {copiedId === fix.id ? "Copied" : "Copy"}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => downloadFix(fix)} aria-label="Download draft">
                        <Download size={13} /> Download
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(fix.id)}
                        aria-label="Delete draft"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  {open && (
                    <div className="px-4 pb-4">
                      <pre className="doc-preview scroll-thin">{fix.content}</pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
