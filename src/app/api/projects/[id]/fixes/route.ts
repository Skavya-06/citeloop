import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode, generateFix } from "@/lib/ai";
import { crawlAndAudit } from "@/lib/crawler";
import {
  getProject,
  getScan,
  getSitePages,
  insertFix,
  listScans,
  saveSitePages,
} from "@/lib/repo";
import { chunkPages, retrieveChunks } from "@/lib/retrieve";
import { getOrCreateSession } from "@/lib/session";
import { FIX_KINDS, type FixKind } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export const maxDuration = 60;

const VALID_KINDS = new Set(FIX_KINDS.map((k) => k.kind));

export async function POST(request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    const kind = String(body.kind ?? "") as FixKind;
    if (!VALID_KINDS.has(kind)) {
      return NextResponse.json({ error: "Unknown fix kind." }, { status: 400 });
    }

    const project = await getProject(id, sessionId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const scans = await listScans(project.id);
    if (scans.length === 0) {
      return NextResponse.json({ error: "Run a visibility scan before generating fixes." }, { status: 400 });
    }

    const scanId = typeof body.scanId === "string" ? body.scanId : null;
    const scan = scanId ? await getScan(scanId, project.id) : scans[0];
    if (!scan) return NextResponse.json({ error: "Scan not found." }, { status: 404 });

    let pages = await getSitePages(project.id);
    if (pages.length === 0 && project.website) {
      const crawl = await crawlAndAudit(project.website);
      pages = crawl.pages;
      if (pages.length > 0) await saveSitePages(project.id, pages);
    }

    const visibility = scan.visibility;
    const missing = visibility.results.filter((r) => !r.brandMentioned).map((r) => r.prompt);
    const weak = visibility.results.filter((r) => r.brandMentioned && (r.brandPosition ?? 99) > 3).map((r) => r.prompt);
    const query = [
      ...missing,
      ...weak,
      ...project.competitors,
      ...scan.audit.issues.map((i) => `${i.title} ${i.fix}`),
      project.brand,
      project.category,
    ]
      .filter(Boolean)
      .join(" ");

    const chunks = chunkPages(pages);
    const retrieved = retrieveChunks(query, chunks, 6);

    const result = await generateFix({ kind, project, scan, chunks: retrieved });
    const fix = await insertFix({
      projectId: project.id,
      scanId: scan.id,
      kind,
      title: result.title,
      content: result.content,
    });

    return NextResponse.json({
      fix,
      grounding: {
        pagesUsed: Array.from(
          new Map(retrieved.map((c) => [c.url, { title: c.title, url: c.url }])).values(),
        ),
        mode: aiMode(),
        engine: aiEngineLabel(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Fix generation failed" },
      { status: 502 },
    );
  }
}
