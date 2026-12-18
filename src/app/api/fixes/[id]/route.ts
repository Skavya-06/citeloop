import { NextResponse } from "next/server";
import { deleteFix } from "@/lib/repo";
import { getOrCreateSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const sessionId = await getOrCreateSession();
    const { id } = await params;
    const ok = await deleteFix(id, sessionId);
    if (!ok) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete draft" }, { status: 500 });
  }
}
