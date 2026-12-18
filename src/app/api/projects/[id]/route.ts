import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode } from "@/lib/ai";
import {
  deleteProject,
  getProject,
  listFixes,
  listScans,
  updateProject,
} from "@/lib/repo";
import { getOrCreateSession } from "@/lib/session";
import { cleanList, normalizeWebsite } from "@/lib/url";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const project = await getProject(id, sessionId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const [scans, fixes] = await Promise.all([listScans(id), listFixes(id)]);
    return NextResponse.json({
      project,
      scans,
      fixes,
      meta: { mode: aiMode(), engine: aiEngineLabel() },
    });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const patch: {
      brand?: string;
      website?: string;
      category?: string;
      competitors?: string[];
      prompts?: string[];
    } = {};
    if (typeof body.brand === "string") {
      const brand = body.brand.trim().slice(0, 80);
      if (!brand) return NextResponse.json({ error: "Brand name cannot be empty." }, { status: 400 });
      patch.brand = brand;
    }
    if (typeof body.website === "string") patch.website = normalizeWebsite(body.website);
    if (typeof body.category === "string") patch.category = body.category.trim().slice(0, 80);
    if (body.competitors !== undefined) patch.competitors = cleanList(body.competitors, 8);
    if (body.prompts !== undefined) patch.prompts = cleanList(body.prompts, 10);

    const project = await updateProject(id, sessionId, patch);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json({ project });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const ok = await deleteProject(id, sessionId);
    if (!ok) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unexpected server error";
}
