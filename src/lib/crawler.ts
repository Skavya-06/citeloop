import * as cheerio from "cheerio";
import type { AuditCheck, AuditIssue, SiteAudit, SitePage } from "./types";
import { normalizeWebsite } from "./url";

const USER_AGENT = "CiteLoopBot/1.0 (GEO audit; +https://github.com/Skavya-06)";
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Google-Extended",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "CCBot",
  "Applebot-Extended",
];

const PRIORITY_HINTS = [
  "about",
  "product",
  "shop",
  "store",
  "pricing",
  "plan",
  "faq",
  "help",
  "compare",
  "feature",
  "solution",
  "company",
  "blog",
  "guide",
  "docs",
];

interface FetchResult {
  ok: boolean;
  status: number;
  text: string;
  contentType: string;
}

async function fetchText(url: string, timeoutMs = 8000): Promise<FetchResult> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.5",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = res.headers.get("content-type") ?? "";
    const text = res.ok ? (await res.text()).slice(0, 400_000) : "";
    return { ok: res.ok, status: res.status, text, contentType };
  } catch {
    return { ok: false, status: 0, text: "", contentType: "" };
  }
}

interface ParsedPage {
  url: string;
  title: string;
  description: string;
  canonical: boolean;
  ogTags: number;
  h1Count: number;
  h2Count: number;
  text: string;
  wordCount: number;
  jsonLdTypes: string[];
  faqQuestions: number;
  listItems: number;
  tables: number;
  hasDate: boolean;
  links: string[];
}

function parseHtml(url: string, html: string): ParsedPage {
  const $ = cheerio.load(html);
  const title = $("title").first().text().trim();
  const description = $('meta[name="description"]').attr("content")?.trim() ?? "";
  const canonical = $('link[rel="canonical"]').length > 0;
  const ogTags = $('meta[property^="og:"]').length;
  const h1Count = $("h1").length;
  const h2Count = $("h2").length;

  const jsonLdTypes: string[] = [];
  let faqQuestions = 0;
  $('script[type="application/ld+json"]').each((_i, el) => {
    const raw = $(el).contents().text();
    try {
      const parsed = JSON.parse(raw);
      const nodes = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.["@graph"])
          ? parsed["@graph"]
          : [parsed];
      for (const node of nodes) {
        const type = node?.["@type"];
        if (typeof type === "string") jsonLdTypes.push(type);
        else if (Array.isArray(type)) jsonLdTypes.push(...type.filter((t) => typeof t === "string"));
        if (type === "FAQPage" && Array.isArray(node?.mainEntity)) {
          faqQuestions += node.mainEntity.length;
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  });

  const listItems = $("li").length;
  const tables = $("table").length;
  const hasDate = $("time").length > 0 || /\b(updated|last modified|published)\b/i.test(html);

  const links: string[] = [];
  $("a[href]").each((_i, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const resolved = new URL(href, url);
      if (resolved.origin === new URL(url).origin) {
        resolved.hash = "";
        links.push(resolved.toString());
      }
    } catch {
      // ignore
    }
  });

  $("script, style, noscript, svg, iframe").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = text ? text.split(/\s+/).length : 0;

  const questionHeadings = $("h1, h2, h3, h4").filter((_i, el) => $(el).text().includes("?")).length;
  void questionHeadings;

  return {
    url,
    title,
    description,
    canonical,
    ogTags,
    h1Count,
    h2Count,
    text,
    wordCount,
    jsonLdTypes,
    faqQuestions,
    listItems,
    tables,
    hasDate,
    links,
  };
}

function parseRobots(robotsTxt: string): { aiBotsBlocked: string[] } {
  const lines = robotsTxt.split(/\r?\n/);
  const groups: { agents: string[]; disallow: string[] }[] = [];
  let current: { agents: string[]; disallow: string[] } | null = null;
  let sawRule = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (!current || sawRule) {
        current = { agents: [], disallow: [] };
        groups.push(current);
        sawRule = false;
      }
      current.agents.push(value);
    } else if (key === "disallow" && current) {
      current.disallow.push(value);
      sawRule = true;
    } else if (key === "allow" && current) {
      sawRule = true;
    }
  }

  const blocked: string[] = [];
  for (const bot of AI_BOTS) {
    const own = groups.filter((g) => g.agents.some((a) => a.toLowerCase() === bot.toLowerCase()));
    const wildcard = groups.filter((g) => g.agents.some((a) => a === "*"));
    const relevant = own.length ? own : wildcard;
    const disallowsAll = relevant.some((g) => g.disallow.some((d) => d === "/"));
    const explicitlyAllowed = own.some((g) => g.agents.length && g.disallow.every((d) => d === ""));
    if (disallowsAll && !explicitlyAllowed) blocked.push(bot);
  }
  return { aiBotsBlocked: blocked };
}

function pickInternalLinks(page: ParsedPage, baseHost: string): string[] {
  const scored = new Map<string, number>();
  for (const link of page.links) {
    try {
      const u = new URL(link);
      if (u.hostname !== baseHost) continue;
      const path = u.pathname.toLowerCase();
      if (link.replace(/\/$/, "") === page.url.replace(/\/$/, "")) continue;
      if (/\.(png|jpe?g|gif|webp|svg|ico|css|js|pdf|zip|mp4|mp3)$/i.test(path)) continue;
      if (path === "/" || path.length < 2) continue;
      let score = 0;
      for (const hint of PRIORITY_HINTS) {
        if (path.includes(hint)) score += 10;
      }
      if (path.split("/").filter(Boolean).length <= 2) score += 2;
      if (/^(about|product|products|pricing|faq|compare|features)$/i.test(path.slice(1))) score += 6;
      scored.set(link.replace(/#.*$/, ""), Math.max(score, scored.get(link) ?? 0));
    } catch {
      // ignore
    }
  }
  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([url]) => url);
}

export interface CrawlResult {
  pages: SitePage[];
  audit: SiteAudit;
}

export async function crawlAndAudit(websiteInput: string): Promise<CrawlResult> {
  const website = normalizeWebsite(websiteInput);
  if (!website) {
    return { pages: [], audit: emptyAudit("", "No website URL was provided, so the readiness audit could not run.") };
  }

  let origin: string;
  let host: string;
  try {
    const u = new URL(website);
    origin = u.origin;
    host = u.hostname;
  } catch {
    return { pages: [], audit: emptyAudit(website, "The website URL is not valid.") };
  }

  const home = await fetchText(website);
  if (!home.ok || !home.text) {
    return {
      pages: [],
      audit: {
        ...emptyAudit(website, "The website could not be fetched (it may block bots, require JavaScript, or be offline)."),
      },
    };
  }

  const homePage = parseHtml(website, home.text);
  const extraUrls = pickInternalLinks(homePage, host);

  const [robotsRes, llmsRes, sitemapRes, ...extraRes] = await Promise.all([
    fetchText(`${origin}/robots.txt`, 6000),
    fetchText(`${origin}/llms.txt`, 6000),
    fetchText(`${origin}/sitemap.xml`, 6000),
    ...extraUrls.map((u) => fetchText(u, 8000)),
  ]);

  const parsedPages: ParsedPage[] = [homePage];
  extraRes.forEach((res, i) => {
    if (res.ok && res.text && res.contentType.includes("html")) {
      parsedPages.push(parseHtml(extraUrls[i], res.text));
    }
  });

  const robotsTxt = robotsRes.ok && robotsRes.text && !/<html/i.test(robotsRes.text.slice(0, 200));
  const aiBotsBlocked = robotsTxt ? parseRobots(robotsRes.text).aiBotsBlocked : [];
  const llmsTxt =
    llmsRes.ok && llmsRes.text.length > 20 && !/<html/i.test(llmsRes.text.slice(0, 200));
  const sitemap = sitemapRes.ok && /<(urlset|sitemapindex)/i.test(sitemapRes.text);

  const jsonLdTypes = Array.from(new Set(parsedPages.flatMap((p) => p.jsonLdTypes)));
  const totalWords = parsedPages.reduce((sum, p) => sum + p.wordCount, 0);
  const avgWords = Math.round(totalWords / Math.max(1, parsedPages.length));
  const faqSignals =
    parsedPages.reduce((s, p) => s + p.faqQuestions, 0) +
    parsedPages.reduce((s, p) => s + (p.text.match(/\bfaq\b/gi)?.length ?? 0), 0);
  const listOrTableSignals = parsedPages.reduce((s, p) => s + p.listItems + p.tables * 3, 0);
  const allText = parsedPages.map((p) => p.text).join(" ");
  const comparisonSignals =
    (allText.match(/\b(versus|vs\.?|alternatives?|compare|comparison)\b/gi)?.length ?? 0);
  const blogSignals = parsedPages.filter((p) => /\/(blog|news|articles?|guides?|resources?)\b/i.test(p.url)).length;
  const dateSignals = parsedPages.filter((p) => p.hasDate).length + (allText.match(/\b20[2-3]\d\b/g)?.length ?? 0);

  const homeTitleOk = homePage.title.length >= 10;
  const homeDescOk = homePage.description.length >= 40;
  const ogOk = homePage.ogTags >= 2;

  const checks: AuditCheck[] = [
    check({
      id: "robots_ai_access",
      category: "crawlability",
      title: "AI crawlers are allowed in robots.txt",
      weight: 10,
      status: !robotsTxt ? "warn" : aiBotsBlocked.length === 0 ? "pass" : "fail",
      detail: !robotsTxt
        ? "No robots.txt found; bots fall back to default crawling, but explicit rules are safer."
        : aiBotsBlocked.length === 0
          ? "robots.txt does not block major AI crawlers (GPTBot, Google-Extended, ClaudeBot, PerplexityBot…)."
          : `robots.txt disallows: ${aiBotsBlocked.join(", ")}.`,
      fix: "Update robots.txt so GPTBot, OAI-SearchBot, Google-Extended, ClaudeBot, PerplexityBot and CCBot can crawl your key pages.",
    }),
    check({
      id: "llms_txt",
      category: "crawlability",
      title: "llms.txt file published",
      weight: 8,
      status: llmsTxt ? "pass" : "fail",
      detail: llmsTxt
        ? "Found /llms.txt — AI crawlers get a curated map of your key pages."
        : "No /llms.txt found at the site root.",
      fix: "Publish /llms.txt (use Fix Studio → llms.txt) listing your most important pages with one-line descriptions.",
    }),
    check({
      id: "sitemap",
      category: "crawlability",
      title: "XML sitemap present",
      weight: 4,
      status: sitemap ? "pass" : "warn",
      detail: sitemap ? "Found a valid sitemap at /sitemap.xml." : "No /sitemap.xml detected.",
      fix: "Generate and submit /sitemap.xml listing all product, pricing, FAQ and content pages.",
    }),
    check({
      id: "reachable",
      category: "crawlability",
      title: "Pages fetchable without JavaScript",
      weight: 6,
      status: parsedPages.length >= 3 ? "pass" : parsedPages.length >= 1 ? "warn" : "fail",
      detail: `Crawled ${parsedPages.length} page(s) as static HTML. AI crawlers mostly read server-rendered HTML.`,
      fix: "Server-render key content (product, pricing, FAQ) and link it from the homepage so crawlers can reach it.",
    }),
    check({
      id: "title_meta",
      category: "structure",
      title: "Title and meta description optimised",
      weight: 6,
      status: homeTitleOk && homeDescOk ? "pass" : homeTitleOk || homeDescOk ? "warn" : "fail",
      detail: `Title: ${homeTitleOk ? "ok" : "missing/short"}; meta description: ${homeDescOk ? "ok" : "missing/short"}.`,
      fix: "Write a descriptive <title> and a 140-160 character meta description naming your category and key value proposition.",
    }),
    check({
      id: "structured_data",
      category: "structure",
      title: "JSON-LD structured data",
      weight: 10,
      status: jsonLdTypes.length === 0 ? "fail" : jsonLdTypes.length >= 2 ? "pass" : "warn",
      detail: jsonLdTypes.length
        ? `Schema types found: ${jsonLdTypes.slice(0, 8).join(", ")}.`
        : "No JSON-LD blocks found on crawled pages.",
      fix: "Add Organization, Product, and FAQPage JSON-LD (Fix Studio can generate FAQPage markup) and validate with Google's Rich Results Test.",
    }),
    check({
      id: "faq_content",
      category: "structure",
      title: "FAQ / question-structured content",
      weight: 8,
      status: faqSignals >= 3 ? "pass" : faqSignals >= 1 ? "warn" : "fail",
      detail: faqSignals
        ? `Detected ${faqSignals} FAQ signal(s) (FAQPage entries + FAQ mentions).`
        : "No FAQ-style Q&A content detected.",
      fix: "Add an answer-ready FAQ section to key pages: short direct answers to the exact questions buyers ask AI assistants.",
    }),
    check({
      id: "heading_structure",
      category: "structure",
      title: "Clear heading hierarchy",
      weight: 6,
      status: homePage.h1Count === 1 && homePage.h2Count >= 2 ? "pass" : homePage.h1Count >= 1 ? "warn" : "fail",
      detail: `Homepage has ${homePage.h1Count} H1 and ${homePage.h2Count} H2 heading(s).`,
      fix: "Use exactly one descriptive H1 per page and break content into question-style H2s so engines can chunk it.",
    }),
    check({
      id: "content_depth",
      category: "authority",
      title: "Content depth on crawled pages",
      weight: 8,
      status: avgWords >= 350 ? "pass" : avgWords >= 150 ? "warn" : "fail",
      detail: `Average ${avgWords} words across ${parsedPages.length} crawled page(s).`,
      fix: "Expand key pages with detailed, factual explanations (specs, use-cases, comparisons) — thin pages rarely get cited.",
    }),
    check({
      id: "comparison_content",
      category: "authority",
      title: "Comparison / alternatives content",
      weight: 8,
      status: comparisonSignals >= 2 ? "pass" : comparisonSignals >= 1 ? "warn" : "fail",
      detail: `Found ${comparisonSignals} comparison/alternative mention(s) in site copy.`,
      fix: "Publish honest 'X vs Y' and 'alternatives' pages — AI assistants frequently cite them for comparison prompts.",
    }),
    check({
      id: "direct_answer_format",
      category: "authority",
      title: "Direct-answer formatting (lists & tables)",
      weight: 10,
      status: listOrTableSignals >= 8 ? "pass" : listOrTableSignals >= 3 ? "warn" : "fail",
      detail: `Detected ${listOrTableSignals} list item / table signal(s).`,
      fix: "Structure key facts as bullet lists, tables and short Q&A blocks so AI engines can lift clean answers.",
    }),
    check({
      id: "freshness",
      category: "discoverability",
      title: "Freshness signals",
      weight: 8,
      status: dateSignals >= 3 || blogSignals >= 1 ? "pass" : dateSignals >= 1 ? "warn" : "fail",
      detail: `Detected ${dateSignals} date signal(s) and ${blogSignals} blog/content hub page(s).`,
      fix: "Show published/updated dates and maintain a blog or guides hub — fresh content gets re-crawled and cited more.",
    }),
    check({
      id: "social_meta",
      category: "discoverability",
      title: "Open Graph / social meta tags",
      weight: 4,
      status: ogOk ? "pass" : "warn",
      detail: `${homePage.ogTags} Open Graph tag(s) found on the homepage.`,
      fix: "Add og:title, og:description and og:image tags to improve snippet quality across engines.",
    }),
    check({
      id: "canonical",
      category: "discoverability",
      title: "Canonical URL declared",
      weight: 4,
      status: homePage.canonical ? "pass" : "warn",
      detail: homePage.canonical ? "Homepage declares a canonical URL." : "No <link rel=canonical> found on the homepage.",
      fix: "Add <link rel=\"canonical\"> to every page to avoid duplicate-content dilution.",
    }),
  ];

  const score = computeScore(checks);
  const issues = buildIssues(checks);

  const pages: SitePage[] = parsedPages.map((p) => ({
    url: p.url,
    title: p.title || p.url,
    text: p.text.slice(0, 6000),
  }));

  return {
    pages,
    audit: {
      url: website,
      score,
      pagesCrawled: parsedPages.length,
      checks,
      issues,
      signals: {
        robotsTxt: Boolean(robotsTxt),
        llmsTxt,
        sitemap,
        aiBotsBlocked,
        jsonLdTypes: jsonLdTypes.slice(0, 12),
        wordCount: totalWords,
        faqSignals,
        listOrTableSignals,
        pageTitles: parsedPages.map((p) => p.title || p.url),
      },
    },
  };
}

function check(c: AuditCheck): AuditCheck {
  return c;
}

function computeScore(checks: AuditCheck[]): number {
  const totalWeight = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + c.weight * (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);
  return Math.round((earned / Math.max(1, totalWeight)) * 100);
}

function buildIssues(checks: AuditCheck[]): AuditIssue[] {
  return checks
    .filter((c) => c.status !== "pass")
    .map((c) => ({
      severity: (c.status === "fail" ? "high" : "medium") as AuditIssue["severity"],
      title: c.title,
      detail: c.detail,
      fix: c.fix,
    }))
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1));
}

function emptyAudit(url: string, detail: string): SiteAudit {
  const checks: AuditCheck[] = [
    {
      id: "site_reachable",
      category: "crawlability",
      title: "Website reachable",
      status: "fail",
      weight: 100,
      detail,
      fix: "Provide a public website URL that returns server-rendered HTML, then re-run the scan.",
    },
  ];
  return {
    url,
    score: 0,
    pagesCrawled: 0,
    checks,
    issues: buildIssues(checks),
    signals: {
      robotsTxt: false,
      llmsTxt: false,
      sitemap: false,
      aiBotsBlocked: [],
      jsonLdTypes: [],
      wordCount: 0,
      faqSignals: 0,
      listOrTableSignals: 0,
      pageTitles: [],
    },
  };
}
