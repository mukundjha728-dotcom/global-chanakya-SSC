import type { RawNewsCandidate } from "@/lib/pipeline/ingest";

export interface ExistingArticleRef {
  headline_en: string;
  source_url: string;
}

export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    // Remove common tracking query parameters
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(
      (param) => parsed.searchParams.delete(param)
    );
    return parsed.toString().replace(/\/$/, "").toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

export function normalizeHeadlineTokens(headline: string): Set<string> {
  const stopWords = new Set([
    "the",
    "a",
    "an",
    "in",
    "on",
    "at",
    "for",
    "to",
    "of",
    "and",
    "with",
    "by",
    "from",
    "india",
  ]);
  const tokens = headline
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !stopWords.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((token) => {
    if (b.has(token)) intersection++;
  });
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Drops items already published in the last 3 days (by normalized URL or >=0.65 headline similarity)
 * and deduplicates within the incoming batch itself.
 */
export function deduplicateCandidates(
  candidates: RawNewsCandidate[],
  recentArticles: ExistingArticleRef[]
): RawNewsCandidate[] {
  const seenUrls = new Set<string>(
    recentArticles.map((a) => normalizeUrl(a.source_url))
  );
  const seenHeadlines: Set<string>[] = recentArticles.map((a) =>
    normalizeHeadlineTokens(a.headline_en)
  );

  const unique: RawNewsCandidate[] = [];

  for (const item of candidates) {
    const normUrl = normalizeUrl(item.url);
    if (!normUrl || seenUrls.has(normUrl)) continue;

    const tokens = normalizeHeadlineTokens(item.title);
    const isSimilar = seenHeadlines.some(
      (prevTokens) => jaccardSimilarity(tokens, prevTokens) >= 0.65
    );
    if (isSimilar) continue;

    seenUrls.add(normUrl);
    seenHeadlines.push(tokens);
    unique.push(item);
  }

  return unique;
}
