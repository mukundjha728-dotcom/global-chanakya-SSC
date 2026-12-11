import type {
  ArticleCategory,
  LanguageCode,
  QuestionSubject,
  TargetExam,
} from "@/lib/schemas/content";

export interface DailyArticleRecord {
  id: string;
  publish_date: string;
  slug: string;
  category: ArticleCategory;
  headline_en: string;
  headline_hi: string;
  bullets_json: {
    en: string[];
    hi: string[];
  };
  static_gk_json: {
    topic: string;
    facts_en: string[];
    facts_hi: string[];
  };
  source_name: string;
  source_url: string;
  error_reports_count: number;
  is_published: boolean;
  is_sample?: boolean;
}

export interface QuestionRecord {
  id: string;
  article_id: string | null;
  subject: QuestionSubject;
  topic: string;
  difficulty: "Easy" | "Moderate" | "Hard";
  question_en: string;
  question_hi: string;
  options_json: {
    en: string[];
    hi: string[];
  };
  correct_index: number;
  explanation_en: string;
  explanation_hi: string;
  is_pyq: boolean;
  exam_tag: string | null;
}

export interface ExamAlertRecord {
  id: string;
  exam_name: string;
  title: string;
  event_type: "Notification" | "Admit Card" | "Exam Date" | "Result";
  start_date: string | null;
  last_date: string | null;
  official_link: string;
  is_active: boolean;
  updated_at: string;
}

export interface SubjectCapsule {
  subject: "English" | "Quant" | "Reasoning" | "GA & Computer";
  title_en: string;
  title_hi: string;
  items: Array<{
    prompt_en: string;
    prompt_hi: string;
    answer_en: string;
    answer_hi: string;
    tag: string;
  }>;
}

export interface UserProfileRecord {
  id: string;
  name: string;
  email: string;
  target_exam: TargetExam;
  preferred_lang: LanguageCode;
  current_streak: number;
  longest_streak: number;
  streak_freezes: number;
  xp_points: number;
  daily_ai_queries_used: number;
  last_active_date: string | null;
}

export interface WeakTopicStat {
  subject: QuestionSubject;
  totalAttempted: number;
  correctCount: number;
  accuracyPercent: number;
}
