import { analyzePrompt, suggestPrompts } from "./ai";
import { crawlAndAudit } from "./crawler";
import type {
  LeaderboardRow,
  Project,
  PromptResult,
  Sentiment,
  SiteAudit,
  SitePage,
  VisibilityReport,
} from "./types";
import { hostnameOf, normalizeBrandKey } from "./url";

const MAX_PROMPTS_PER_SCAN = 7;

function sameBrand(candidate: string, target: string): boolean {
  const a = normalizeBrandKey(candidate);
  const b = normalizeBrandKey(target);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return true;
  return false;
}

function sentimentValue(s: Sentiment | null): number {
  if (s === "positive") return 1;
  if (s === "negative") return -1;
  return 0;
}

function buildVisibility(
  project: Project,
  analyses: Awaited<ReturnType<typeof analyzePrompt>>[],
  engineLabel: string,
  mode: "live" | "demo",
): VisibilityReport {
  const competitorNames = project.competitors.filter(Boolean);
  const brandHostKey = normalizeBrandKey(hostnameOf(project.website));

  const brandMatches = (name: string) => {
    if (sameBrand(name, project.brand)) return true;
    const key = normalizeBrandKey(name);
    return Boolean(brandHostKey.length >= 4 && (key === brandHostKey || brandHostKey.includes(key)));
  };

  const results: PromptResult[] = analyses.map((analysis) => {
    let brandMention: (typeof analysis.mentions)[number] | null = null;
    const competitorHits = new Set<string>();

    for (const mention of analysis.mentions) {
      if (!brandMention && brandMatches(mention.brand)) {
        brandMention = mention;
        continue;
      }
      for (const comp of competitorNames) {
        if (sameBrand(mention.brand, comp)) {
          competitorHits.add(comp);
        }
      }
    }

    return {
      ...analysis,
      brandMentioned: Boolean(brandMention),
      brandPosition: brandMention ? brandMention.position : null,
      brandSentiment: brandMention ? brandMention.sentiment : null,
      competitorMentions: Array.from(competitorHits),
    };
  });

  // Leaderboard: us + tracked competitors.
  const tally = new Map<string, { kind: "brand" | "competitor"; mentions: number; positions: number[] }>();
  tally.set(project.brand, { kind: "brand", mentions: 0, positions: [] });
  for (const comp of competitorNames) {
    if (!tally.has(comp)) tally.set(comp, { kind: "competitor", mentions: 0, positions: [] });
  }

  for (const r of results) {
    if (r.brandMentioned && r.brandPosition != null) {
      const entry = tally.get(project.brand)!;
      entry.mentions += 1;
      entry.positions.push(r.brandPosition);
    }
    for (const comp of r.competitorMentions) {
      const entry = tally.get(comp);
      if (entry) {
        entry.mentions += 1;
        const mention = r.mentions.find((m) => sameBrand(m.brand, comp));
        if (mention) entry.positions.push(mention.position);
      }
    }
  }

  const totalMentions = Array.from(tally.values()).reduce((s, v) => s + v.mentions, 0);
  const brandEntry = tally.get(project.brand)!;

  const leaderboard: LeaderboardRow[] = Array.from(tally.entries())
    .map(([name, v]) => ({
      name,
      kind: v.kind,
      mentions: v.mentions,
      share: totalMentions ? v.mentions / totalMentions : 0,
      avgPosition: v.positions.length ? v.positions.reduce((s, n) => s + n, 0) / v.positions.length : null,
    }))
    .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name));

  const promptsRun = results.length;
  const mentionRate = promptsRun ? brandEntry.mentions / promptsRun : 0;
  const shareOfVoice = totalMentions ? brandEntry.mentions / totalMentions : 0;
  const avgPosition = brandEntry.positions.length
    ? brandEntry.positions.reduce((s, n) => s + n, 0) / brandEntry.positions.length
    : null;
  const brandSentiments = results.filter((r) => r.brandMentioned).map((r) => r.brandSentiment);
  const sentimentScore = brandSentiments.length
    ? brandSentiments.reduce((s, x) => s + sentimentValue(x), 0) / brandSentiments.length
    : 0;
  const gaps = results.filter((r) => !r.brandMentioned).map((r) => r.prompt);

  return {
    engine: engineLabel,
    mode,
    promptsRun,
    mentionRate,
    shareOfVoice,
    avgPosition,
    sentimentScore,
    leaderboard,
    results,
    gaps,
  };
}

export interface ScanOutcome {
  visibility: VisibilityReport;
  audit: SiteAudit;
  pages: SitePage[];
}

export async function runFullScan(
  project: Project,
  engineLabel: string,
  mode: "live" | "demo",
): Promise<ScanOutcome> {
  const { pages, audit } = await crawlAndAudit(project.website);

  let prompts = project.prompts.filter(Boolean);
  if (prompts.length === 0) {
    prompts = await suggestPrompts({
      brand: project.brand,
      category: project.category,
      competitors: project.competitors,
    });
  }
  prompts = prompts.slice(0, MAX_PROMPTS_PER_SCAN);

  const pageRefs = pages.map((p) => ({ url: p.url, title: p.title }));

  // Run prompt analyses with small batches to stay within rate limits.
  const analyses: Awaited<ReturnType<typeof analyzePrompt>>[] = [];
  const errors: string[] = [];
  const BATCH = 3;
  for (let i = 0; i < prompts.length; i += BATCH) {
    const batch = prompts.slice(i, i + BATCH);
    const settled = await Promise.allSettled(
      batch.map((prompt) =>
        analyzePrompt({
          prompt,
          brand: project.brand,
          category: project.category,
          competitors: project.competitors,
          sitePages: pageRefs,
        }),
      ),
    );
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") analyses.push(outcome.value);
      else errors.push(outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason));
    }
  }

  if (analyses.length === 0) {
    throw new Error(errors[0] ?? "The AI engine failed to analyse any prompts");
  }

  const visibility = buildVisibility(project, analyses, engineLabel, mode);
  return { visibility, audit, pages };
}
