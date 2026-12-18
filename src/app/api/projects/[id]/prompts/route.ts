import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode, suggestPrompts } from "@/lib/ai";
import { getProject } from "@/lib/repo";
import { getOrCreateSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export const maxDuration = 60;

export async function POST(_request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const project = await getProject(id, sessionId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const prompts = await suggestPrompts({
      brand: project.brand,
      category: project.category,
      competitors: project.competitors,
    });
    return NextResponse.json({ prompts, meta: { mode: aiMode(), engine: aiEngineLabel() } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to suggest prompts" },
      { status: 502 },
    );
  }
}
