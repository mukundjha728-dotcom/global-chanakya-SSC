import { z } from "zod";

export const ARTICLE_CATEGORIES = [
  "National",
  "International",
  "Economy & Banking",
  "Appointments",
  "Awards & Honours",
  "Sports",
  "Defence",
  "Science & Tech",
  "Government Schemes",
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export const QUESTION_SUBJECTS = [
  "CA",
  "Polity",
  "History",
  "Geography",
  "Economy",
  "Science",
  "English",
  "Quant",
  "Reasoning",
  "Computer",
] as const;

export type QuestionSubject = (typeof QUESTION_SUBJECTS)[number];

export const TARGET_EXAMS = ["CGL", "CHSL", "MTS", "CPO", "GD"] as const;
export type TargetExam = (typeof TARGET_EXAMS)[number];

export const LANGUAGES = ["EN", "HI"] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

export const ALERT_EVENT_TYPES = [
  "Notification",
  "Admit Card",
  "Exam Date",
  "Result",
] as const;

export const staticGkLinkSchema = z.object({
  topic: z.string().min(2).max(160),
  facts_en: z.array(z.string().min(3).max(300)).min(2).max(6),
  facts_hi: z.array(z.string().min(3).max(300)).min(2).max(6),
});

export const mcqItemSchema = z.object({
  question_en: z.string().min(10).max(500),
  question_hi: z.string().min(10).max(500),
  options_en: z.array(z.string().min(1).max(200)).length(4),
  options_hi: z.array(z.string().min(1).max(200)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation_en: z.string().min(10).max(600),
  explanation_hi: z.string().min(10).max(600),
});

/** Exact Groq JSON output contract from PRD Section 5.2. */
export const dailyArticleItemSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date"),
  category: z.enum(ARTICLE_CATEGORIES),
  slug: z
    .string()
    .min(4)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  headline_en: z.string().min(8).max(220),
  headline_hi: z.string().min(8).max(220),
  exam_bullets_en: z.array(z.string().min(5).max(350)).min(2).max(6),
  exam_bullets_hi: z.array(z.string().min(5).max(350)).min(2).max(6),
  static_gk_link: staticGkLinkSchema,
  mcq: mcqItemSchema,
  source_name: z.string().min(2).max(100),
  source_url: z.string().url(),
});

export type DailyArticleContract = z.infer<typeof dailyArticleItemSchema>;

export const dailyBatchResponseSchema = z.object({
  items: z.array(dailyArticleItemSchema).min(1).max(12),
});

export const askChanakyaRequestSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters.")
    .max(400, "Query must be 400 characters or fewer."),
  language: z.enum(LANGUAGES).default("EN"),
  sessionId: z.string().min(4).max(100).optional(),
  mode: z
    .enum([
      "doubt",
      "trick",
      "hinglish",
      "pyq",
      "mini_quiz",
      "news_analysis",
      "weak_topic",
    ])
    .default("doubt"),
  context: z
    .object({
      articleHeadline: z.string().max(250).optional(),
      articleBullets: z.array(z.string().max(350)).max(6).optional(),
      questionText: z.string().max(500).optional(),
      selectedOption: z.string().max(200).optional(),
      correctOption: z.string().max(200).optional(),
    })
    .optional(),
});

export type AskChanakyaRequest = z.infer<typeof askChanakyaRequestSchema>;

export const quizSubmissionSchema = z.object({
  quizDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quizType: z.enum(["daily_10", "capsule", "topic_practice"]),
  timeTakenSec: z.number().int().min(1).max(7200),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(3),
      })
    )
    .min(1)
    .max(50),
});
