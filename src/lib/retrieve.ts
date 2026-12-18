import type { SitePage } from "./types";

export interface Chunk {
  url: string;
  title: string;
  text: string;
}

const STOPWORDS = new Set(
  "a an and are as at be by for from has have how i in is it its of on or our should that the their there they this to was what when where which who why will with you your about best top vs".split(
    " ",
  ),
);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function chunkPages(pages: SitePage[], maxWords = 180, overlap = 30): Chunk[] {
  const chunks: Chunk[] = [];
  for (const page of pages) {
    const words = page.text.replace(/\s+/g, " ").trim().split(" ");
    if (words.length === 0) continue;
    let start = 0;
    while (start < words.length) {
      const slice = words.slice(start, start + maxWords).join(" ");
      chunks.push({ url: page.url, title: page.title, text: slice });
      if (start + maxWords >= words.length) break;
      start += maxWords - overlap;
    }
    if (chunks.length >= 60) break;
  }
  return chunks;
}

export function retrieveChunks(query: string, chunks: Chunk[], k = 5): Chunk[] {
  const queryTerms = Array.from(new Set(tokenize(query)));
  if (queryTerms.length === 0 || chunks.length === 0) return chunks.slice(0, k);

  const docs = chunks.map((c) => ({
    chunk: c,
    tokens: tokenize(`${c.title} ${c.title} ${c.text}`),
  }));
  const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / docs.length || 1;
  const df = new Map<string, number>();
  for (const d of docs) {
    const seen = new Set(d.tokens);
    for (const term of queryTerms) {
      if (seen.has(term)) df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;
  const scored = docs.map((d) => {
    const tfMap = new Map<string, number>();
    for (const t of d.tokens) tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    let score = 0;
    for (const term of queryTerms) {
      const tf = tfMap.get(term) ?? 0;
      if (tf === 0) continue;
      const dfVal = df.get(term) ?? 0;
      const idf = Math.log(1 + (docs.length - dfVal + 0.5) / (dfVal + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.tokens.length) / avgLen)));
    }
    return { chunk: d.chunk, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((s) => s.chunk);
}
