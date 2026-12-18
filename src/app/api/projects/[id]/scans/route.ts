import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode, suggestPrompts } from "@/lib/ai";
import { getProject, insertScan, saveSitePages, updateProject } from "@/lib/repo";
import { runFullScan } from "@/lib/scan";
import { getOrCreateSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export const maxDuration = 60;

export async function POST(_request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    let project = await getProject(id, sessionId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    if (project.prompts.length === 0) {
      try {
        const prompts = await suggestPrompts({
          brand: project.brand,
          category: project.category,
          competitors: project.competitors,
        });
        project = (await updateProject(id, sessionId, { prompts })) ?? project;
      } catch {
        return NextResponse.json(
          { error: "This project has no tracked prompts and the AI failed to suggest some. Add at least one prompt and retry." },
          { status: 400 },
        );
      }
    }

    const mode = aiMode();
    const engine = aiEngineLabel();
    const { visibility, audit, pages } = await runFullScan(project, engine, mode);
    await saveSitePages(project.id, pages);
    const scan = await insertScan(project.id, visibility, audit);
    return NextResponse.json({ scan, meta: { mode, engine } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scan failed" },
      { status: 502 },
    );
  }
}
