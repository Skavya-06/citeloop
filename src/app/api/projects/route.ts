import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode, suggestPrompts } from "@/lib/ai";
import { createProject, listProjectsWithLatest } from "@/lib/repo";
import { getOrCreateSession } from "@/lib/session";
import { cleanList, normalizeWebsite } from "@/lib/url";

export async function GET() {
  try {
    const sessionId = await getOrCreateSession();
    const items = await listProjectsWithLatest(sessionId);
    return NextResponse.json({
      items,
      meta: { mode: aiMode(), engine: aiEngineLabel() },
    });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const sessionId = await getOrCreateSession();
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    const brand = String(body.brand ?? "").trim().slice(0, 80);
    if (!brand) {
      return NextResponse.json({ error: "Brand name is required." }, { status: 400 });
    }
    const website = normalizeWebsite(String(body.website ?? ""));
    const category = String(body.category ?? "").trim().slice(0, 80);
    const competitors = cleanList(body.competitors, 8);
    let prompts = cleanList(body.prompts, 10);

    if (prompts.length === 0) {
      try {
        prompts = await suggestPrompts({ brand, category, competitors });
      } catch {
        const focus = category || "this category";
        prompts = [
          `What are the best ${focus} options right now?`,
          `Which ${focus} brand is best for everyday use?`,
          `Top ${focus} brands worth considering`,
          `${brand} alternatives and competitors`,
        ];
      }
    }

    const project = await createProject({
      sessionId,
      brand,
      website,
      category,
      competitors,
      prompts,
    });
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unexpected server error";
}
