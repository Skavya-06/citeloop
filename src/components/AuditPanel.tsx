"use client";

import { AlertTriangle, CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { ScoreRing } from "./Charts";
import type { AuditCheck, SiteAudit } from "@/lib/types";

const CATEGORY_LABELS: Record<AuditCheck["category"], string> = {
  crawlability: "Crawlability",
  structure: "Structure & semantics",
  authority: "Authority & answerability",
  discoverability: "Discoverability & freshness",
};

const CATEGORY_ORDER: AuditCheck["category"][] = ["crawlability", "structure", "authority", "discoverability"];

function StatusIcon({ status }: { status: AuditCheck["status"] }) {
  if (status === "pass") return <CheckCircle2 size={17} className="text-accent shrink-0 mt-0.5" />;
  if (status === "warn") return <CircleAlert size={17} className="text-warn shrink-0 mt-0.5" />;
  return <XCircle size={17} className="text-danger shrink-0 mt-0.5" />;
}

export function AuditPanel({ audit }: { audit: SiteAudit }) {
  const passed = audit.checks.filter((c) => c.status === "pass").length;
  const warnings = audit.checks.filter((c) => c.status === "warn").length;
  const failed = audit.checks.filter((c) => c.status === "fail").length;
  const signals = audit.signals;

  return (
    <div className="space-y-5 fade-up">
      <div className="card p-6 flex flex-col md:flex-row items-center md:items-start gap-6">
        <ScoreRing score={audit.score} />
        <div className="flex-1 text-center md:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">GEO readiness</p>
          <h3 className="text-xl font-bold mt-1">AI-citability score for {audit.url || "your site"}</h3>
          <p className="text-sm text-muted mt-1.5">
            {passed} passed · {warnings} warnings · {failed} failed across {audit.checks.length} weighted checks ({audit.pagesCrawled}{" "}
            page{audit.pagesCrawled === 1 ? "" : "s"} crawled).
          </p>
          <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
            <span className={`chip ${signals.llmsTxt ? "chip-accent" : "chip-danger"}`}>
              llms.txt {signals.llmsTxt ? "found" : "missing"}
            </span>
            <span className={`chip ${signals.robotsTxt ? "chip-accent" : "chip-warn"}`}>
              robots.txt {signals.robotsTxt ? "found" : "missing"}
            </span>
            <span className={`chip ${signals.aiBotsBlocked.length === 0 ? "chip-accent" : "chip-danger"}`}>
              {signals.aiBotsBlocked.length === 0
                ? "AI crawlers allowed"
                : `Blocked: ${signals.aiBotsBlocked.slice(0, 3).join(", ")}`}
            </span>
            <span className={`chip ${signals.jsonLdTypes.length ? "chip-accent" : "chip-danger"}`}>
              JSON-LD: {signals.jsonLdTypes.length ? `${signals.jsonLdTypes.length} type(s)` : "none"}
            </span>
            <span className={`chip ${signals.sitemap ? "chip-accent" : "chip-warn"}`}>
              sitemap {signals.sitemap ? "found" : "missing"}
            </span>
            <span className="chip">{signals.wordCount.toLocaleString()} words crawled</span>
          </div>
        </div>
      </div>

      {audit.issues.length > 0 && (
        <div className="card p-6">
          <h3 className="font-semibold flex items-center gap-2">
            <AlertTriangle size={16} className="text-warn" /> Priority issues ({audit.issues.length})
          </h3>
          <div className="mt-4 space-y-3">
            {audit.issues.map((issue, i) => (
              <div key={i} className="card-tight p-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`chip shrink-0 ${
                      issue.severity === "high" ? "chip-danger" : issue.severity === "medium" ? "chip-warn" : ""
                    }`}
                  >
                    {issue.severity}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-sm">{issue.title}</p>
                    <p className="text-xs text-muted mt-1">{issue.detail}</p>
                    <p className="text-xs text-ink/80 mt-2">
                      <span className="text-accent font-semibold">Fix: </span>
                      {issue.fix}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {CATEGORY_ORDER.map((cat) => {
        const checks = audit.checks.filter((c) => c.category === cat);
        if (checks.length === 0) return null;
        return (
          <div key={cat} className="card p-6">
            <h3 className="font-semibold">{CATEGORY_LABELS[cat]}</h3>
            <div className="mt-4 space-y-3.5">
              {checks.map((c) => (
                <div key={c.id} className="flex items-start gap-3">
                  <StatusIcon status={c.status} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium">{c.title}</p>
                      <span className="mono text-[10px] text-muted shrink-0">weight {c.weight}</span>
                    </div>
                    <p className="text-xs text-muted mt-0.5">{c.detail}</p>
                    {c.status !== "pass" && (
                      <p className="text-xs text-ink/75 mt-1.5">
                        <span className="text-accent font-semibold">Fix: </span>
                        {c.fix}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
