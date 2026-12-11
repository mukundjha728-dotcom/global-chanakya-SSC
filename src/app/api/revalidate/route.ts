import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

export async function POST(request: Request) {
  const env = getServerEnv();
  const authHeader = request.headers.get("authorization");
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;

  if (!expected || authHeader !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidatePath("/");
  revalidatePath("/current-affairs");
  revalidatePath("/daily-quiz");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
