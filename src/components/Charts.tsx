"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeaderboardRow } from "@/lib/types";
import { pct } from "@/lib/format";

export interface TrendPoint {
  label: string;
  mention: number;
  voice: number;
  readiness: number;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) return null;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#8c9ab2", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#8c9ab2", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v}`}
          />
          <Tooltip
            contentStyle={{
              background: "#0b1120",
              border: "1px solid rgba(148,163,184,0.25)",
              borderRadius: 12,
              fontSize: 12,
              color: "#e8eef8",
            }}
            labelStyle={{ color: "#8c9ab2" }}
            formatter={(value: unknown, name: unknown) => [`${Number(value).toFixed(0)}/100`, String(name)]}
          />
          <Line
            type="monotone"
            dataKey="mention"
            name="Mention rate"
            stroke="#c8f752"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#c8f752", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="voice"
            name="Share of voice"
            stroke="#8b5cf6"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3, fill: "#8b5cf6", strokeWidth: 0 }}
          />
          <Line
            type="monotone"
            dataKey="readiness"
            name="Site readiness"
            stroke="#38bdf8"
            strokeWidth={2}
            dot={{ r: 3, fill: "#38bdf8", strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendLegend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <i className="h-2 w-2 rounded-full bg-accent inline-block" /> Mention rate
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="h-2 w-2 rounded-full bg-violet inline-block" /> Share of voice
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="h-2 w-2 rounded-full bg-cyan inline-block" /> Site readiness
      </span>
    </div>
  );
}

export function ShareOfVoiceBars({ rows }: { rows: LeaderboardRow[] }) {
  const maxShare = Math.max(0.0001, ...rows.map((r) => r.share));
  if (rows.length === 0) {
    return <p className="text-sm text-muted">No brands were mentioned in the sampled answers.</p>;
  }
  return (
    <div className="space-y-3.5">
      {rows.map((row) => {
        const width = Math.max(2, Math.round((row.share / maxShare) * 100));
        return (
          <div key={`${row.kind}-${row.name}`}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className={`truncate font-medium ${row.kind === "brand" ? "text-accent" : "text-ink"}`}>
                {row.name}
                {row.kind === "brand" && <span className="ml-1.5 text-[10px] uppercase tracking-wider text-accent/70">you</span>}
              </span>
              <span className="mono text-xs text-muted shrink-0">
                {pct(row.share)} · {row.mentions} mention{row.mentions === 1 ? "" : "s"}
                {row.avgPosition ? ` · avg #${row.avgPosition.toFixed(1)}` : ""}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-white/5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  row.kind === "brand"
                    ? "bg-gradient-to-r from-accent to-lime-300"
                    : "bg-gradient-to-r from-violet/80 to-violet/40"
                }`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreRing({ score, size = 132 }: { score: number; size?: number }) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference * (1 - clamped / 100);
  const color = clamped >= 70 ? "#c8f752" : clamped >= 40 ? "#fbbf24" : "#fb7185";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold leading-none">{clamped}</span>
        <span className="text-[10px] uppercase tracking-widest text-muted mt-1">/ 100</span>
      </div>
    </div>
  );
}
