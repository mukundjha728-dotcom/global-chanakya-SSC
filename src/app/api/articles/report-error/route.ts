import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const reportSchema = z.object({
  articleId: z.string().min(1).max(120),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid articleId." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({
      ok: true,
      mode: "local-preview",
      message: "Error report noted locally (connect Supabase to persist reports).",
    });
  }

  const { error } = await admin.rpc("increment_article_error_report", {
    target_article_id: parsed.data.articleId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
