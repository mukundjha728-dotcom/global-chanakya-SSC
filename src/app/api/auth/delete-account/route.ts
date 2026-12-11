import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * DPDP Act 2023 (Section 6(4) & Section 12): Right to withdraw consent & permanent erasure.
 * Explicitly deletes ask_chanakya_logs (not auto-cascaded by FK), quiz_attempts, users, and auth.users.
 */
export async function DELETE() {
  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      { error: "Supabase credentials are not configured." },
      { status: 503 }
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = userData.user.id;

  // 1. Delete AI chat logs explicitly so no user queries remain orphaned
  const { error: logsErr } = await admin
    .from("ask_chanakya_logs")
    .delete()
    .eq("user_id", userId);
  if (logsErr) {
    return NextResponse.json({ error: logsErr.message }, { status: 500 });
  }

  // 2. Delete quiz attempts
  const { error: attemptsErr } = await admin
    .from("quiz_attempts")
    .delete()
    .eq("user_id", userId);
  if (attemptsErr) {
    return NextResponse.json({ error: attemptsErr.message }, { status: 500 });
  }

  // 3. Delete profile row
  const { error: profileErr } = await admin
    .from("users")
    .delete()
    .eq("id", userId);
  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 });
  }

  // 4. Permanently delete Supabase Auth account
  const { error: authDeleteErr } = await admin.auth.admin.deleteUser(userId);
  if (authDeleteErr) {
    return NextResponse.json({ error: authDeleteErr.message }, { status: 500 });
  }

  await supabase.auth.signOut().catch(() => undefined);

  return NextResponse.json({
    ok: true,
    message: "Your account and all associated personal data have been permanently deleted.",
  });
}
