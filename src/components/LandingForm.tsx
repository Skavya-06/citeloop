"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

export function LandingForm() {
  const router = useRouter();
  const [brand, setBrand] = useState("");
  const [website, setWebsite] = useState("");
  const [category, setCategory] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!brand.trim()) {
      setError("Enter your brand name to start the audit.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: brand.trim(),
          website: website.trim(),
          category: category.trim(),
          competitors: competitors
            .split(/[\n,]/)
            .map((c) => c.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start the audit");
      router.push(`/app/projects/${data.project.id}?autoscan=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 sm:p-6 text-left shadow-2xl shadow-black/40">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-semibold text-ink">Start a free AI visibility audit</p>
          <p className="text-xs text-muted mt-0.5">Takes ~30 seconds. No signup needed.</p>
        </div>
        <span className="chip chip-accent">Free · no signup</span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3.5">
        <div>
          <label className="label" htmlFor="brand">
            Brand name *
          </label>
          <input
            id="brand"
            className="input"
            placeholder="e.g. mokobara"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            maxLength={80}
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor="website">
            Website
          </label>
          <input
            id="website"
            className="input"
            placeholder="mokobara.com"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor="category">
            Category
          </label>
          <input
            id="category"
            className="input"
            placeholder="premium luggage"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={80}
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor="competitors">
            Competitors (comma separated)
          </label>
          <input
            id="competitors"
            className="input"
            placeholder="samsonite, american tourister, nasher miles"
            value={competitors}
            onChange={(e) => setCompetitors(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-[color:var(--danger)]">{error}</p>}

      <button type="submit" className="btn btn-primary w-full mt-5" disabled={loading}>
        {loading ? (
          <>
            <Loader2 size={16} className="spin" /> Preparing your prompts…
          </>
        ) : (
          <>
            Run my AI visibility audit <ArrowRight size={16} />
          </>
        )}
      </button>
      <p className="text-[11px] text-muted mt-3">
        We sample how AI assistants answer real buying questions in your category, audit your site&apos;s AI-readiness, and
        unlock fix drafts grounded in your pages.
      </p>
    </form>
  );
}
