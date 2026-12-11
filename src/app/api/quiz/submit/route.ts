import { NextResponse } from "next/server";
import { quizSubmissionSchema } from "@/lib/schemas/content";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SAMPLE_QUESTIONS } from "@/lib/data/seed-data";
import { computeStreakAndXpUpdate } from "@/lib/gamification/streaks";
import { getIstDateString } from "@/lib/pipeline/run-daily";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = quizSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quiz payload." },
      { status: 400 }
    );
  }

  const { quizDate, quizType, timeTakenSec, answers } = parsed.data;
  const questionIds = answers.map((a) => a.questionId);

  // Fetch authoritative answers from DB or local sample fallback
  const admin = getSupabaseAdminClient();
  const questionMap = new Map<
    string,
    { id: string; subject: string; correct_index: number }
  >();

  if (admin) {
    const { data } = await admin
      .from("questions")
      .select("id, subject, correct_index")
      .in("id", questionIds);
    (data ?? []).forEach((q) => {
      questionMap.set(q.id, q as { id: string; subject: string; correct_index: number });
    });
  }

  if (questionMap.size === 0) {
    SAMPLE_QUESTIONS.forEach((q) => {
      questionMap.set(q.id, {
        id: q.id,
        subject: q.subject,
        correct_index: q.correct_index,
      });
    });
  }

  let score = 0;
  const wrongIds: string[] = [];
  const breakdown: Record<string, { attempted: number; correct: number }> = {};

  for (const ans of answers) {
    const q = questionMap.get(ans.questionId);
    if (!q) continue;
    const subj = q.subject;
    if (!breakdown[subj]) breakdown[subj] = { attempted: 0, correct: 0 };
    breakdown[subj].attempted += 1;

    if (ans.selectedIndex === q.correct_index) {
      score += 1;
      breakdown[subj].correct += 1;
    } else {
      wrongIds.push(ans.questionId);
    }
  }

  const totalQuestions = answers.length;
  const accuracy =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const supabase = await getSupabaseServerClient();
  const userData = supabase ? (await supabase.auth.getUser()).data : { user: null };

  if (!userData.user || !admin) {
    return NextResponse.json({
      ok: true,
      savedToProfile: false,
      score,
      totalQuestions,
      accuracy,
      wrongIds,
      subjectBreakdown: breakdown,
    });
  }

  // Ensure public.users profile row exists before inserting quiz_attempts (FK constraint)
  let { data: profile } = await admin
    .from("users")
    .select(
      "current_streak, longest_streak, streak_freezes, xp_points, last_active_date"
    )
    .eq("id", userData.user.id)
    .maybeSingle();

  if (!profile) {
    const { data: createdProfile } = await admin
      .from("users")
      .upsert(
        {
          id: userData.user.id,
          email: userData.user.email ?? `${userData.user.id}@aspirant.local`,
          name:
            (userData.user.user_metadata?.full_name as string | undefined) ||
            userData.user.email?.split("@")[0] ||
            "SSC Aspirant",
        },
        { onConflict: "id" }
      )
      .select(
        "current_streak, longest_streak, streak_freezes, xp_points, last_active_date"
      )
      .single();
    profile = createdProfile;
  }

  // Persist quiz attempt & update user's streak/XP
  await admin.from("quiz_attempts").insert({
    user_id: userData.user.id,
    quiz_date: quizDate,
    quiz_type: quizType,
    score,
    total_questions: totalQuestions,
    time_taken_sec: timeTakenSec,
    subject_breakdown_json: breakdown,
    wrong_question_ids_json: wrongIds,
  });

  const streakResult = computeStreakAndXpUpdate({
    currentStreak: profile?.current_streak ?? 0,
    longestStreak: profile?.longest_streak ?? 0,
    streakFreezes: profile?.streak_freezes ?? 0,
    xpPoints: profile?.xp_points ?? 0,
    lastActiveDate: profile?.last_active_date ?? null,
    todayDate: getIstDateString(),
    score,
    totalQuestions,
  });

  await admin
    .from("users")
    .update({
      current_streak: streakResult.currentStreak,
      longest_streak: streakResult.longestStreak,
      streak_freezes: streakResult.streakFreezes,
      xp_points: streakResult.xpPoints,
      last_active_date: streakResult.lastActiveDate,
    })
    .eq("id", userData.user.id);

  return NextResponse.json({
    ok: true,
    savedToProfile: true,
    score,
    totalQuestions,
    accuracy,
    wrongIds,
    subjectBreakdown: breakdown,
    gamification: streakResult,
  });
}
