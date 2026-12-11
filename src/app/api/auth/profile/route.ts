import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { LANGUAGES, TARGET_EXAMS, type LanguageCode, type TargetExam } from "@/lib/schemas/content";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  target_exam: z.enum(TARGET_EXAMS).optional(),
  preferred_lang: z.enum(LANGUAGES).optional(),
});

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ user: null, profile: null });
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ user: null, profile: null });
  }

  const admin = getSupabaseAdminClient();
  const db = admin ?? supabase;

  let { data: profile } = await db
    .from("users")
    .select("*")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (!profile && admin) {
    const meta = userData.user.user_metadata ?? {};
    const targetExam = TARGET_EXAMS.includes(meta.target_exam as TargetExam)
      ? (meta.target_exam as TargetExam)
      : "CGL";
    const preferredLang = LANGUAGES.includes(meta.preferred_lang as LanguageCode)
      ? (meta.preferred_lang as LanguageCode)
      : "EN";

    const { data: created } = await admin
      .from("users")
      .upsert(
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
        { onConflict: "id" }
      )
      .select("*")
      .single();
    profile = created;
  }

  return NextResponse.json({ user: userData.user, profile });
}

export async function PATCH(request: Request) {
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

  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile payload." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("users")
    .update(parsed.data)
    .eq("id", userData.user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}
