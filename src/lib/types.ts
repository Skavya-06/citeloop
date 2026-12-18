export type Sentiment = "positive" | "neutral" | "negative";

export interface PromptMention {
  brand: string;
  position: number;
  sentiment: Sentiment;
  snippet: string;
}

export interface PromptCitation {
  title: string;
  url: string;
}

export interface PromptAnalysis {
  prompt: string;
  answer: string;
  mentions: PromptMention[];
  citations: PromptCitation[];
}

export type LeaderboardSplit = "brand" | "competitor";

export interface PromptResult extends PromptAnalysis {
  brandMentioned: boolean;
  brandPosition: number | null;
  brandSentiment: Sentiment | null;
  competitorMentions: string[];
}

export interface LeaderboardRow {
  name: string;
  kind: LeaderboardSplit;
  mentions: number;
  share: number;
  avgPosition: number | null;
}

export interface VisibilityReport {
  engine: string;
  mode: "live" | "demo";
  promptsRun: number;
  mentionRate: number;
  shareOfVoice: number;
  avgPosition: number | null;
  sentimentScore: number;
  leaderboard: LeaderboardRow[];
  results: PromptResult[];
  gaps: string[];
}

export interface AuditCheck {
  id: string;
  category: "crawlability" | "structure" | "authority" | "discoverability";
  title: string;
  status: "pass" | "warn" | "fail";
  weight: number;
  detail: string;
  fix: string;
}

export interface AuditIssue {
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  fix: string;
}

export interface AuditSignals {
  robotsTxt: boolean;
  llmsTxt: boolean;
  sitemap: boolean;
  aiBotsBlocked: string[];
  jsonLdTypes: string[];
  wordCount: number;
  faqSignals: number;
  listOrTableSignals: number;
  pageTitles: string[];
}

export interface SiteAudit {
  url: string;
  score: number;
  pagesCrawled: number;
  checks: AuditCheck[];
  issues: AuditIssue[];
  signals: AuditSignals;
}

export interface SitePage {
  url: string;
  title: string;
  text: string;
}

export interface Project {
  id: string;
  name: string;
  brand: string;
  website: string;
  category: string;
  competitors: string[];
  prompts: string[];
  createdAt: string;
}

export interface Scan {
  id: string;
  projectId: string;
  visibility: VisibilityReport;
  audit: SiteAudit;
  createdAt: string;
}

export type FixKind = "action_plan" | "faq" | "comparison" | "schema" | "llmstxt";

export interface FixDraft {
  id: string;
  projectId: string;
  scanId: string | null;
  kind: FixKind;
  title: string;
  content: string;
  createdAt: string;
}

export interface ProjectBundle {
  project: Project;
  scans: Scan[];
  fixes: FixDraft[];
}

export const FIX_KINDS: { kind: FixKind; label: string; description: string; filename: string; mime: string }[] = [
  {
    kind: "action_plan",
    label: "30-day action plan",
    description: "Prioritised fixes targeting the prompts where you are missing or outranked.",
    filename: "action-plan.md",
    mime: "text/markdown",
  },
  {
    kind: "faq",
    label: "Answer-ready FAQ",
    description: "Q&A blocks phrased the way buyers ask AI assistants, grounded in your site.",
    filename: "faq.md",
    mime: "text/markdown",
  },
  {
    kind: "comparison",
    label: "Comparison page",
    description: "An honest you-vs-competitors page AI engines love to cite.",
    filename: "comparison.md",
    mime: "text/markdown",
  },
  {
    kind: "schema",
    label: "FAQ JSON-LD schema",
    description: "Structured data markup ready to paste into your site head.",
    filename: "faq-schema.json",
    mime: "application/json",
  },
  {
    kind: "llmstxt",
    label: "llms.txt file",
    description: "The emerging llms.txt convention so AI crawlers understand your site.",
    filename: "llms.txt",
    mime: "text/plain",
  },
];
