export function normalizeWebsite(input: string): string {
  let value = (input || "").trim();
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) {
    value = `https://${value}`;
  }
  try {
    const u = new URL(value);
    return u.origin + (u.pathname === "/" ? "" : u.pathname.replace(/\/$/, ""));
  } catch {
    return "";
  }
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

export function normalizeBrandKey(name: string): string {
  return (name || "")
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/[^a-z0-9]/g, "");
}

export function cleanList(input: unknown, limit = 12): string[] {
  if (Array.isArray(input)) {
    return dedupe(input.map((v) => String(v ?? "").trim()).filter(Boolean)).slice(0, limit);
  }
  if (typeof input === "string") {
    return dedupe(
      input
        .split(/[\n,]/)
        .map((v) => v.trim())
        .filter(Boolean),
    ).slice(0, limit);
  }
  return [];
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
