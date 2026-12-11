import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** DPDP Act 2023 (Section 11): Right to access personal data stored by the platform. */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase auth is not configured." },
      { status: 503 }
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  const db = admin ?? supabase;
  const userId = userData.user.id;

  const [profileRes, attemptsRes, logsRes] = await Promise.all([
    db.from("users").select("*").eq("id", userId).maybeSingle(),
    db
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false }),
    db
      .from("ask_chanakya_logs")
      .select("id, query_text, response_text, used_web_search, is_bookmarked, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    platform: "GlobalChhanakya",
    complianceNotice: "Exported under India Digital Personal Data Protection (DPDP) Act, 2023",
    profile: profileRes.data ?? null,
    quizAttempts: attemptsRes.data ?? [],
    askChanakyaHistory: logsRes.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="globalchhanakya-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
