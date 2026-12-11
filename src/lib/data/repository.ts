import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  SAMPLE_ARTICLES,
  SAMPLE_EXAM_ALERTS,
  SAMPLE_QUESTIONS,
  SAMPLE_SUBJECT_CAPSULES,
} from "@/lib/data/seed-data";
import type {
  DailyArticleRecord,
  ExamAlertRecord,
  QuestionRecord,
  SubjectCapsule,
  WeakTopicStat,
} from "@/lib/data/types";
import type { QuestionSubject } from "@/lib/schemas/content";

export async function getDailyArticles(date?: string): Promise<{
  articles: DailyArticleRecord[];
  usingSampleData: boolean;
}> {
  if (!isSupabaseConfigured()) {
    const filtered = date
      ? SAMPLE_ARTICLES.filter((a) => a.publish_date === date)
      : SAMPLE_ARTICLES;
    return {
      articles: filtered.length > 0 ? filtered : SAMPLE_ARTICLES,
      usingSampleData: true,
    };
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return { articles: SAMPLE_ARTICLES, usingSampleData: true };
  }

  let query = supabase
    .from("daily_articles")
    .select("*")
    .eq("is_published", true)
    .order("publish_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (date) {
    query = query.eq("publish_date", date);
  } else {
    query = query.limit(12);
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return { articles: SAMPLE_ARTICLES, usingSampleData: true };
  }

  return {
    articles: data as DailyArticleRecord[],
    usingSampleData: false,
  };
}

export async function getArticleBySlug(
  slug: string
): Promise<DailyArticleRecord | null> {
  if (!isSupabaseConfigured()) {
    return SAMPLE_ARTICLES.find((a) => a.slug === slug) ?? null;
  }
  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("daily_articles")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  return (data as DailyArticleRecord | null) ?? null;
}

export async function getDailyQuizQuestions(): Promise<{
  questions: QuestionRecord[];
  quizDate: string;
  usingSampleData: boolean;
}> {
  const today = new Date().toISOString().slice(0, 10);

  if (!isSupabaseConfigured()) {
    return {
      questions: SAMPLE_QUESTIONS.slice(0, 10),
      quizDate: SAMPLE_ARTICLES[0]?.publish_date ?? today,
      usingSampleData: true,
    };
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      questions: SAMPLE_QUESTIONS.slice(0, 10),
      quizDate: today,
      usingSampleData: true,
    };
  }

  const { data, error } = await supabase
    .from("questions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error || !data || data.length === 0) {
    return {
      questions: SAMPLE_QUESTIONS.slice(0, 10),
      quizDate: today,
      usingSampleData: true,
    };
  }

  return {
    questions: data as QuestionRecord[],
    quizDate: today,
    usingSampleData: false,
  };
}

export async function getPyqQuestions(filters?: {
  subject?: QuestionSubject | "ALL";
  search?: string;
}): Promise<QuestionRecord[]> {
  if (!isSupabaseConfigured()) {
    return filterQuestionsLocal(SAMPLE_QUESTIONS, filters);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return filterQuestionsLocal(SAMPLE_QUESTIONS, filters);

  let query = supabase
    .from("questions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(80);

  if (filters?.subject && filters.subject !== "ALL") {
    query = query.eq("subject", filters.subject);
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return filterQuestionsLocal(SAMPLE_QUESTIONS, filters);
  }

  // Merge DB questions (including newly published CA questions) with starter PYQs without duplicates
  const seen = new Set<string>();
  const combined: QuestionRecord[] = [];
  for (const item of [...(data as QuestionRecord[]), ...SAMPLE_QUESTIONS]) {
    const key = item.question_en.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
  }

  return filterQuestionsLocal(combined, filters);
}

function filterQuestionsLocal(
  items: QuestionRecord[],
  filters?: { subject?: QuestionSubject | "ALL"; search?: string }
): QuestionRecord[] {
  return items.filter((q) => {
    if (filters?.subject && filters.subject !== "ALL" && q.subject !== filters.subject) {
      return false;
    }
    if (filters?.search) {
      const needle = filters.search.toLowerCase();
      return (
        q.question_en.toLowerCase().includes(needle) ||
        q.topic.toLowerCase().includes(needle) ||
        (q.exam_tag ?? "").toLowerCase().includes(needle)
      );
    }
    return true;
  });
}

export function getDailySubjectCapsules(): SubjectCapsule[] {
  return SAMPLE_SUBJECT_CAPSULES;
}

export async function getExamAlerts(): Promise<ExamAlertRecord[]> {
  if (!isSupabaseConfigured()) {
    return SAMPLE_EXAM_ALERTS;
  }
  const supabase = await getSupabaseServerClient();
  if (!supabase) return SAMPLE_EXAM_ALERTS;

  const { data, error } = await supabase
    .from("exam_alerts")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false })
    .limit(30);

  if (error || !data || data.length === 0) {
    return SAMPLE_EXAM_ALERTS;
  }
  return data as ExamAlertRecord[];
}

export async function getMonthlyArticlesAndQuestions(
  yearMonth: string
): Promise<{
  articles: DailyArticleRecord[];
  questions: QuestionRecord[];
}> {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    return { articles: [], questions: [] };
  }
  const startDate = `${yearMonth}-01`;
  const [yr, mo] = yearMonth.split("-").map(Number);
  const lastDay = new Date(yr, mo, 0).getDate();
  const endDate = `${yearMonth}-${String(lastDay).padStart(2, "0")}`;

  if (!isSupabaseConfigured()) {
    return {
      articles: SAMPLE_ARTICLES,
      questions: SAMPLE_QUESTIONS,
    };
  }

  const admin = getSupabaseAdminClient();
  const client = admin ?? (await getSupabaseServerClient());
  if (!client) {
    return { articles: SAMPLE_ARTICLES, questions: SAMPLE_QUESTIONS };
  }

  const { data: articles } = await client
    .from("daily_articles")
    .select("*")
    .eq("is_published", true)
    .gte("publish_date", startDate)
    .lte("publish_date", endDate)
    .order("publish_date", { ascending: true });

  const articleIds = (articles ?? []).map((a: { id: string }) => a.id);
  let questions: QuestionRecord[] = [];
  if (articleIds.length > 0) {
    const { data: qData } = await client
      .from("questions")
      .select("*")
      .in("article_id", articleIds);
    questions = (qData ?? []) as QuestionRecord[];
  }

  return {
    articles:
      articles && articles.length > 0
        ? (articles as DailyArticleRecord[])
        : SAMPLE_ARTICLES,
    questions: questions.length > 0 ? questions : SAMPLE_QUESTIONS,
  };
}

export async function getWeeklyLeaderboard(): Promise<
  Array<{
    id: string;
    name: string;
    target_exam: string;
    xp_points: number;
    current_streak: number;
  }>
> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data } = await admin
    .from("users")
    .select("id, name, target_exam, xp_points, current_streak")
    .order("xp_points", { ascending: false })
    .order("current_streak", { ascending: false })
    .limit(20);

  return (data ?? []) as Array<{
    id: string;
    name: string;
    target_exam: string;
    xp_points: number;
    current_streak: number;
  }>;
}

export function computeWeakTopicsFromAttempts(
  attempts: Array<{
    subject_breakdown_json: Record<string, { attempted: number; correct: number }>;
  }>
): WeakTopicStat[] {
  const aggregate = new Map<QuestionSubject, { attempted: number; correct: number }>();

  for (const attempt of attempts) {
    const breakdown = attempt.subject_breakdown_json ?? {};
    for (const [subj, counts] of Object.entries(breakdown)) {
      const key = subj as QuestionSubject;
      const prev = aggregate.get(key) ?? { attempted: 0, correct: 0 };
      aggregate.set(key, {
        attempted: prev.attempted + (counts.attempted ?? 0),
        correct: prev.correct + (counts.correct ?? 0),
      });
    }
  }

  return Array.from(aggregate.entries())
    .map(([subject, stats]) => ({
      subject,
      totalAttempted: stats.attempted,
      correctCount: stats.correct,
      accuracyPercent:
        stats.attempted > 0
          ? Math.round((stats.correct / stats.attempted) * 100)
          : 0,
    }))
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);
}
