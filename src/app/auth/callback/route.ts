import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { LANGUAGES, TARGET_EXAMS, type LanguageCode, type TargetExam } from "@/lib/schemas/content";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const nextPath = requestUrl.searchParams.get("next") || "/analytics";
  const safeNext = nextPath.startsWith("/") ? nextPath : "/analytics";

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/auth?error=supabase_not_configured", requestUrl.origin)
    );
  }

  let authError: string | null = null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) authError = error.message;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) authError = error.message;
  }

  if (authError) {
    return NextResponse.redirect(
      new URL(`/auth?error=${encodeURIComponent(authError)}`, requestUrl.origin)
    );
  }

  // Ensure profile row exists in public.users
  const { data: userData } = await supabase.auth.getUser();
  const admin = getSupabaseAdminClient();
  if (userData.user && admin) {
    const meta = userData.user.user_metadata ?? {};
    const targetExam = TARGET_EXAMS.includes(meta.target_exam as TargetExam)
      ? (meta.target_exam as TargetExam)
      : "CGL";
    const preferredLang = LANGUAGES.includes(meta.preferred_lang as LanguageCode)
      ? (meta.preferred_lang as LanguageCode)
      : "EN";

    await admin.from("users").upsert(
      {
        id: userData.user.id,
        email: userData.user.email ?? `${userData.user.id}@aspirant.local`,
        name:
          (meta.full_name as string | undefined) ||
          userData.user.email?.split("@")[0] ||
          "SSC Aspirant",
        target_exam: targetExam,
        preferred_lang: preferredLang,
      },
      { onConflict: "id", ignoreDuplicates: true }
    );
  }

  return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
}
