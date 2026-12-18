import type {
  AuditIssue,
  FixKind,
  Project,
  PromptAnalysis,
  PromptCitation,
  PromptMention,
  Scan,
  Sentiment,
  SitePage,
} from "./types";
import { hostnameOf, normalizeBrandKey } from "./url";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

export function aiMode(): "live" | "demo" {
  return process.env.GEMINI_API_KEY?.trim() ? "live" : "demo";
}

export function aiEngineLabel(): string {
  if (aiMode() === "demo") return "Demo engine";
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODELS[0];
}

function modelCandidates(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = configured ? [configured, ...DEFAULT_MODELS] : DEFAULT_MODELS;
  return Array.from(new Set(list));
}

type Schema = Record<string, unknown>;

interface GenerateOptions {
  system: string;
  prompt: string;
  schema: Schema;
  temperature?: number;
}

async function generateJson<T>({ system, prompt, schema, temperature = 0.4 }: GenerateOptions): Promise<T> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not configured");

  let lastError: Error | null = null;
  for (const model of modelCandidates()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`${GEMINI_BASE}/models/${model}:generateContent`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
              responseSchema: schema,
            },
          }),
          signal: AbortSignal.timeout(45000),
        });

        if (res.status === 404) {
          lastError = new Error(`model ${model} not found`);
          break;
        }
        if ((res.status === 429 || res.status >= 500) && attempt === 0) {
          lastError = new Error(`Gemini ${res.status}`);
          await sleep(1800);
          continue;
        }
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          throw new Error(`Gemini error ${res.status}: ${body.slice(0, 300)}`);
        }

        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
        };
        const text = (data.candidates?.[0]?.content?.parts ?? [])
          .filter((p) => !p.thought && typeof p.text === "string")
          .map((p) => p.text)
          .join("");
        if (!text) throw new Error("Gemini returned an empty response");
        return JSON.parse(stripCodeFence(text)) as T;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (lastError.message.startsWith("Gemini error 4") && !lastError.message.includes("429")) {
          throw lastError;
        }
        if (attempt === 0) await sleep(1200);
      }
    }
  }
  throw lastError ?? new Error("Gemini request failed");
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fence ? fence[1] : trimmed;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------- Demo-mode deterministic engine (used when GEMINI_API_KEY is absent) ----------

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ---------- Prompt suggestions ----------

export interface PromptSuggestionInput {
  brand: string;
  category: string;
  competitors: string[];
}

export async function suggestPrompts(input: PromptSuggestionInput): Promise<string[]> {
  const category = input.category.trim() || "this product category";
  if (aiMode() === "demo") {
    const focus = category.toLowerCase();
    return [
      `What are the best ${focus} options right now?`,
      `Which ${focus} brand should I choose for everyday use?`,
      `Top ${focus} brands for a first-time buyer`,
      `${input.brand || "Which brand"} alternatives worth comparing`,
      `How do ${category} brands compare on price and quality?`,
    ];
  }

  const schema: Schema = {
    type: "OBJECT",
    properties: {
      prompts: { type: "ARRAY", items: { type: "STRING" } },
    },
    required: ["prompts"],
  };

  const system =
    "You simulate real buyer questions to AI answer engines (ChatGPT, Gemini, Perplexity, Google AI Overviews) for a Generative Engine Optimization audit. Write natural, non-branded prompts a real shopper or evaluator would type. Do not include the brand name in every prompt.";

  const prompt = `Brand: ${input.brand}
Category: ${category}
Known competitors: ${input.competitors.join(", ") || "none supplied"}

Write 7 short buyer-intent prompts (max 14 words each) that people might ask an AI assistant when choosing in this category. Cover: best overall, budget/value, specific use case, alternatives to the leading brand, comparison, and trust/quality. Return JSON only: {"prompts": [...]}`;

  const out = await generateJson<{ prompts?: string[] }>({ system, prompt, schema, temperature: 0.6 });
  const prompts = (out.prompts ?? []).map((p) => p.trim()).filter(Boolean);
  if (prompts.length === 0) throw new Error("No prompts returned by the model");
  return prompts.slice(0, 8);
}

// ---------- Visibility analysis per prompt ----------

export interface AnalyzePromptInput {
  prompt: string;
  brand: string;
  category: string;
  competitors: string[];
  sitePages?: { url: string; title: string }[];
}

export async function analyzePrompt(input: AnalyzePromptInput): Promise<PromptAnalysis> {
  if (aiMode() === "demo") return demoAnalyzePrompt(input);

  const schema: Schema = {
    type: "OBJECT",
    properties: {
      answer: { type: "STRING" },
      mentions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            brand: { type: "STRING" },
            position: { type: "INTEGER" },
            sentiment: { type: "STRING", enum: ["positive", "neutral", "negative"] },
            snippet: { type: "STRING" },
          },
          required: ["brand", "position", "sentiment", "snippet"],
        },
      },
      citations: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            url: { type: "STRING" },
          },
          required: ["title", "url"],
        },
      },
    },
    required: ["answer", "mentions", "citations"],
  };

  const system = `You are an independent buying-advice assistant answering a consumer question. Answer naturally and helpfully in 80-150 words, recommending specific real brands/products you know from your training knowledge. Do NOT invent facts about unknown brands. After the answer, report analysis:
- "answer": the answer text you would give.
- "mentions": every brand you recommended, in order of appearance. "position" is its 1-based order of first appearance, "sentiment" is how you portrayed it, "snippet" is a short verbatim phrase from your answer (max 20 words).
- "citations": up to 3 sources you would cite (real, well-known URLs); empty array if none.
Return JSON only.`;

  const prompt = `Buyer question: "${input.prompt}"
Category: ${input.category || "general"}
Brands being tracked in this category (mention them only if you genuinely would recommend them): ${[input.brand, ...input.competitors].filter(Boolean).join(", ")}`;

  const out = await generateJson<PromptAnalysis>({ system, prompt, schema, temperature: 0.5 });
  return {
    prompt: input.prompt,
    answer: String(out.answer ?? "").trim(),
    mentions: sanitizeMentions(out.mentions),
    citations: sanitizeCitations(out.citations),
  };
}

function sanitizeMentions(raw: unknown): PromptMention[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => {
      const item = m as Partial<PromptMention>;
      const brand = String(item.brand ?? "").trim();
      if (!brand) return null;
      const position = Number.isFinite(Number(item.position)) ? Math.max(1, Math.round(Number(item.position))) : 1;
      const sentiment = item.sentiment === "positive" || item.sentiment === "negative" ? item.sentiment : "neutral";
      return { brand, position, sentiment, snippet: String(item.snippet ?? "").trim() } as PromptMention;
    })
    .filter((m): m is PromptMention => m !== null)
    .sort((a, b) => a.position - b.position);
}

function sanitizeCitations(raw: unknown): PromptCitation[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((c) => {
      const item = c as Partial<PromptCitation>;
      const url = String(item.url ?? "").trim();
      if (!/^https?:\/\//i.test(url)) return null;
      return { title: String(item.title ?? url).trim() || url, url };
    })
    .filter((c): c is PromptCitation => c !== null)
    .slice(0, 4);
}

function demoAnalyzePrompt(input: AnalyzePromptInput): PromptAnalysis {
  const brandKey = normalizeBrandKey(input.brand);
  const competitors = input.competitors.filter((c) => c && normalizeBrandKey(c) !== brandKey);
  const seed = hashString(`${input.prompt}::${input.brand}`);
  const brandSlot = (seed + input.prompt.length) % (competitors.length + 1);
  const ordered = [...competitors];
  if (brandSlot > 0) ordered.splice(Math.min(brandSlot - 1, ordered.length), 0, input.brand);

  const mentions: PromptMention[] = ordered.map((name, i) => {
    const isBrand = normalizeBrandKey(name) === brandKey;
    const sentiment: Sentiment = (seed + i) % 5 === 0 ? "neutral" : "positive";
    const snippet = isBrand
      ? `"${name} is a strong pick for ${input.category || "this category"}"`
      : i === 0
        ? `"${name} is a strong pick for ${input.category || "this category"}"`
        : `"${name} is a solid alternative"`;
    return { brand: name, position: i + 1, sentiment, snippet };
  });

  const lines =
    mentions.length > 0
      ? mentions.map(
          (m, i) =>
            `${i + 1}. ${m.brand} — ${m.sentiment === "positive" ? "a reliable choice buyers often consider" : "a commonly suggested option"}.`,
        )
      : [`No single brand clearly stands out yet for ${input.category || "this category"}.`];
  const answer = `Here are the options buyers usually consider for "${input.prompt}":\n\n${lines.join("\n")}\n\nCompare pricing, warranty and support before deciding. (Demo answer generated locally — add a GEMINI_API_KEY for live AI answers.)`;

  const pages = input.sitePages ?? [];
  const citations: PromptCitation[] = pages.slice(0, 2).map((p) => ({ title: p.title || hostnameOf(p.url) || "Source", url: p.url }));

  return {
    prompt: input.prompt,
    answer,
    mentions,
    citations,
  };
}

// ---------- Fix Studio generation ----------

export interface FixGenerationInput {
  kind: FixKind;
  project: Project;
  scan: Scan;
  chunks: { url: string; title: string; text: string }[];
}

export interface FixGenerationOutput {
  title: string;
  content: string;
}

const FIX_LABELS: Record<FixKind, string> = {
  action_plan: "30-day GEO action plan",
  faq: "Answer-ready FAQ block",
  comparison: "Comparison page draft",
  schema: "FAQ JSON-LD structured data",
  llmstxt: "llms.txt file",
};

export async function generateFix(input: FixGenerationInput): Promise<FixGenerationOutput> {
  if (aiMode() === "demo") return demoFix(input);

  const { kind, project, scan, chunks } = input;
  const visibility = scan.visibility;
  const context = chunks
    .map((c, i) => `[Source ${i + 1}] ${c.title} (${c.url})\n${c.text}`)
    .join("\n\n---\n\n")
    .slice(0, 9000);

  const missing = visibility.results.filter((r) => !r.brandMentioned);
  const weak = visibility.results.filter(
    (r) => r.brandMentioned && (r.brandPosition ?? 99) > 3,
  );
  const competitorsInAnswers = visibility.results.flatMap((r) => r.competitorMentions);
  const competitorCounts = countValues(competitorsInAnswers);
  const issues: AuditIssue[] = scan.audit.issues;

  const brief = `BRAND: ${project.brand}
WEBSITE: ${project.website || "n/a"}
CATEGORY: ${project.category || "n/a"}
TRACKED COMPETITORS: ${project.competitors.join(", ") || "none"}

AI VISIBILITY (from scanning ${visibility.promptsRun} buyer prompts):
- Mention rate: ${Math.round(visibility.mentionRate * 100)}%
- Share of voice: ${Math.round(visibility.shareOfVoice * 100)}%
- Prompts where the brand is MISSING: ${missing.map((r) => `"${r.prompt}"`).join(" | ") || "none"}
- Prompts where the brand is weak (rank > 3): ${weak.map((r) => `"${r.prompt}"`).join(" | ") || "none"}
- Brands AI answers recommend instead: ${Object.entries(competitorCounts).map(([n, c]) => `${n} (${c}x)`).join(", ") || "none recorded"}

SITE AUDIT ISSUES:
${issues.map((i) => `- [${i.severity}] ${i.title}: ${i.detail}`).join("\n") || "none"}

BRAND WEBSITE CONTENT (retrieved excerpts, use for grounding — do not fabricate facts beyond this):
${context || "(no site content could be retrieved)"}`;

  const instructions: Record<FixKind, string> = {
    action_plan: `Create a prioritised 30-day Generative Engine Optimization action plan in clean Markdown. Start with "# GEO Action Plan — ${project.brand}". Include: a 2-sentence diagnosis, then a table or sections of 6-10 concrete actions grouped by Week 1-2 and Week 3-4. Every action must tie to a specific gap (missing prompt or audit issue). Include the exact target prompt or page. Be specific and practical, no fluff.`,
    faq: `Write an "answer-ready FAQ" in Markdown that the brand can publish on its website so AI engines can cite it. Start with "# ${project.brand} — Answer-Ready FAQ". Write 6-8 questions phrased the way buyers ask AI assistants, prioritising the missing prompts above. Each answer: 2-3 sentences, direct, factual, grounded ONLY in the supplied website content (say what is reasonable and avoid invented numbers or claims; use the brand name naturally). Use "## Q: ..." and answer paragraphs.`,
    comparison: `Write a fair, factual comparison page in Markdown: "# ${project.brand} vs ${project.competitors.slice(0, 3).join(", ") || "the alternatives"}". Include an intro (2-3 sentences), a Markdown comparison table (criteria in rows, brands in columns, using only grounded facts from the website excerpts; use "See product page" / "Not documented" when info is unavailable for competitors), then sections "Where ${project.brand} is a strong fit" and "When another option may suit you better" (honest). End with a short FAQ.`,
    schema: `Produce valid JSON-LD for schema.org FAQPage containing 5 questions/answers about ${project.brand}, using the FAQ format: {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"...","acceptedAnswer":{"@type":"Answer","text":"..."}}]}. Answers must be grounded in the supplied website content. Return valid JSON as the content string (pretty-printed, no markdown fences).`,
    llmstxt: `Write an llms.txt file for ${project.brand} following the llmstxt.org convention: an H1 with the brand name, a blockquote one-two sentence summary, then H2 sections with Markdown links (format: "- [Page title](URL): one-line description") for key pages retrieved from the website. Base it only on the supplied crawled pages/URLs. Keep it concise and accurate.`,
  };

  const schema: Schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      content: { type: "STRING" },
    },
    required: ["title", "content"],
  };

  const system =
    "You are CiteLoop's Fix Studio, an expert in Generative Engine Optimization (GEO). You turn AI-visibility gaps into publish-ready assets. Be concrete, factual, and grounded: never invent statistics, pricing, awards or customer names that are not present in the provided context.";

  const prompt = `${brief}\n\nTASK: ${instructions[kind]}\n\nReturn JSON only: {"title": "<short title for this deliverable>", "content": "<the full deliverable as text>"}`;

  const out = await generateJson<FixGenerationOutput>({ system, prompt, schema, temperature: 0.5 });
  return {
    title: String(out.title ?? FIX_LABELS[kind]).trim() || FIX_LABELS[kind],
    content: stripCodeFence(String(out.content ?? "")),
  };
}

function demoFix(input: FixGenerationInput): FixGenerationOutput {
  const { kind, project, scan, chunks } = input;
  const missing = scan.visibility.results.filter((r) => !r.brandMentioned).map((r) => r.prompt);
  const allPrompts = project.prompts.length ? project.prompts : scan.visibility.results.map((r) => r.prompt);
  const targets = missing.length ? missing : allPrompts;
  const site = project.website || "your website";
  const facts = chunks.slice(0, 3);
  const issues = scan.audit.issues;
  const competitors = project.competitors;

  if (kind === "action_plan") {
    const actions = [
      ...issues.slice(0, 4).map((i, idx) => `${idx + 1}. **${i.title}** (${i.severity} impact) — ${i.fix}`),
      ...targets.slice(0, 4).map(
        (p, idx) => `${issues.slice(0, 4).length + idx + 1}. **Publish an answer-ready page for:** "${p}" — add a dedicated FAQ/comparison section so AI answers have a citable source.`,
      ),
    ];
    const content = `# GEO Action Plan — ${project.brand}

**Diagnosis:** AI assistants mentioned ${project.brand} in ${Math.round(scan.visibility.mentionRate * 100)}% of ${scan.visibility.promptsRun} sampled buyer prompts (share of voice ${Math.round(scan.visibility.shareOfVoice * 100)}%). Site readiness score is ${scan.audit.score}/100 for ${site}.

## Week 1–2

${actions.slice(0, Math.ceil(actions.length / 2)).join("\n") || "1. Run a fresh visibility scan to establish your baseline."}

## Week 3–4

${actions.slice(Math.ceil(actions.length / 2)).join("\n") || "1. Re-run the visibility scan and track movement on each target prompt."}

## Re-check

Re-run the CiteLoop visibility scan after publishing to measure the movement in mention rate and share of voice.`;
    return { title: `30-day GEO action plan — ${project.brand}`, content };
  }

  if (kind === "faq") {
    const faqPairs = targets.slice(0, 6).map((q) => {
      const fact = facts[0]?.text.slice(0, 180).replace(/\s+/g, " ").trim();
      const answer = `${project.brand}${project.category ? ` is a ${project.category.toLowerCase()} option` : ""}${project.website ? ` available at ${project.website}` : ""}. ${
        fact ? `According to ${project.brand}'s own site: ${fact}` : `Add concrete details about ${project.brand}'s product, pricing and support here so AI engines can quote facts.`
      }`;
      return `## Q: ${q}\n\n${answer}`;
    });
    const content = `# ${project.brand} — Answer-Ready FAQ

${faqPairs.join("\n\n")}`;
    return { title: `Answer-ready FAQ — ${project.brand}`, content };
  }

  if (kind === "comparison") {
    const cols = [project.brand, ...competitors];
    const header = `| Criteria | ${cols.map((c) => c).join(" | ")} |`;
    const divider = `| --- | ${cols.map(() => "---").join(" | ")} |`;
    const rows = [
      `| Category | ${cols.map(() => project.category || "—").join(" | ")} |`,
      `| Documented on own site | ${cols.map((c, i) => (i === 0 && facts.length ? `${facts.length} page(s) crawled` : "Not documented")).join(" | ")} |`,
      `| Buy direct | ${cols.map((c, i) => (i === 0 && project.website ? project.website : "See product page")).join(" | ")} |`,
    ];
    const content = `# ${project.brand} vs ${competitors.slice(0, 3).join(", ") || "the alternatives"}

This comparison is generated from ${project.brand}'s own website content and the prompts where AI assistants currently recommend alternatives. Verify competitor details before publishing.

${header}
${divider}
${rows.join("\n")}

## Where ${project.brand} is a strong fit

${facts.length ? facts.map((f) => `- **${f.title || f.url}** — ${f.text.slice(0, 140).replace(/\s+/g, " ")}...`).join("\n") : "- Add website content so this section can cite real strengths."}

## When another option may suit you better

Competitors are being recommended for: ${targets.slice(0, 3).map((t) => `"${t}"`).join(", ") || "none recorded"}. Add honest guidance here for those use cases.`;
    return { title: `Comparison page — ${project.brand}`, content };
  }

  if (kind === "schema") {
    const mainEntity = targets.slice(0, 5).map((q) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: {
        "@type": "Answer",
        text: `${project.brand}${project.category ? ` is a ${project.category.toLowerCase()} brand` : ""}${project.website ? ` (${project.website})` : ""}. ${
          facts[0]?.text.slice(0, 160).replace(/\s+/g, " ").trim() || "Add grounded product details here."
        }`,
      },
    }));
    const content = JSON.stringify(
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity },
      null,
      2,
    );
    return { title: `FAQPage JSON-LD — ${project.brand}`, content };
  }

  // llmstxt
  const links = (chunks.length ? chunks : [{ url: site, title: project.brand, text: "" }])
    .slice(0, 8)
    .map((c) => `- [${c.title || c.url}](${c.url})${c.text ? `: ${c.text.slice(0, 100).replace(/\s+/g, " ").trim()}` : ""}`)
    .join("\n");
  const content = `# ${project.brand}

> ${project.brand}${project.category ? ` — ${project.category}` : ""}. ${facts[0]?.text.slice(0, 120).replace(/\s+/g, " ").trim() || "Official website pages for AI assistants and crawlers."}

## Key pages

${links}`;
  return { title: `llms.txt — ${project.brand}`, content };
}

function countValues(items: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) {
    out[item] = (out[item] ?? 0) + 1;
  }
  return out;
}

export function fixLabel(kind: FixKind): string {
  return FIX_LABELS[kind];
}

export function pagesToChunks(pages: SitePage[]): { url: string; title: string; text: string }[] {
  return pages.map((p) => ({ url: p.url, title: p.title, text: p.text }));
}
