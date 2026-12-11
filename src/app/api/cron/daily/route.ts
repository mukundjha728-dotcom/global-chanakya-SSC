import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { runDailyContentPipeline } from "@/lib/pipeline/run-daily";

export const maxDuration = 60;

export async function POST(request: Request) {
  const env = getServerEnv();
  const authHeader = request.headers.get("authorization");
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;

  if (!expected || authHeader !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runDailyContentPipeline();
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pipeline failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  // Vercel Cron invokes GET with Authorization: Bearer <CRON_SECRET>
  return POST(request);
}
