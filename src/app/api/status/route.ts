import { NextResponse } from "next/server";
import { aiEngineLabel, aiMode } from "@/lib/ai";

export async function GET() {
  return NextResponse.json({ mode: aiMode(), engine: aiEngineLabel() });
}
