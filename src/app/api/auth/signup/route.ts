import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { LANGUAGES, TARGET_EXAMS } from "@/lib/schemas/content";

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(100),
  targetExam: z.enum(TARGET_EXAMS).default("CGL"),
  preferredLang: z.enum(LANGUAGES).default("EN"),
  consentAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the DPDP Privacy Notice & Terms to create an account.",
    }),
  }),
});

export async function POST(request: Request) {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase Service Role is not configured." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid sign-up details." },
      { status: 400 }
    );
  }

  const { name, email, password, targetExam, preferredLang } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const consentTimestamp = new Date().toISOString();

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name,
        target_exam: targetExam,
        preferred_lang: preferredLang,
        dpdp_consent_at: consentTimestamp,
      },
    });

  if (createError) {
    const msg = createError.message.toLowerCase();
    if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please switch to Sign In.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: createError.message }, { status: 400 });
  }

  if (created.user) {
    const { error: profileErr } = await admin.from("users").upsert(
      {
        id: created.user.id,
        email: normalizedEmail,
        name,
        target_exam: targetExam,
        preferred_lang: preferredLang,
      },
      { onConflict: "id" }
    );
    if (profileErr) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, userId: created.user?.id });
}
