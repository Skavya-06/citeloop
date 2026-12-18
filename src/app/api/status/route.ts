import { connection, NextResponse } from "next/server";
import { aiEngineLabel, aiMode } from "@/lib/ai";

export async function GET() {
  await connection();
  return NextResponse.json({ mode: aiMode(), engine: aiEngineLabel() });
}
