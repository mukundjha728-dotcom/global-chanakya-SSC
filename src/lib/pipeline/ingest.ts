import Parser from "rss-parser";
import { searchWeb, type WebSearchSnippet } from "@/lib/search/web-search";

export interface RawNewsCandidate {
  title: string;
  url: string;
  summary: string;
  sourceName: string;
  publishedAt?: string;
}

export interface RssFeedConfig {
  name: string;
  url: string;
}

/**
 * Default official/major Indian RSS feeds from PRD Section 5.1.
 * Can be overridden via RSS_FEED_URLS env (comma-separated URLs).
 * Note: Verify feed availability in your deployment network environment.
 */
export const DEFAULT_RSS_FEEDS: RssFeedConfig[] = [
  { name: "PIB India", url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3" },
  { name: "RBI Press Releases", url: "https://www.rbi.org.in/pressreleases_rss.xml" },
  { name: "The Hindu National", url: "https://www.thehindu.com/news/national/feeder/default.rss" },
  { name: "The Hindu Economy", url: "https://www.thehindu.com/business/Economy/feeder/default.rss" },
  { name: "Indian Express India", url: "https://indianexpress.com/section/india/feed/" },
];

const DAILY_SEARCH_QUERIES = [
  "India current affairs PIB government schemes appointments today",
  "RBI banking economy updates awards sports defence India latest",
];

export async function ingestFromRss(
  feeds: RssFeedConfig[] = DEFAULT_RSS_FEEDS
): Promise<{ items: RawNewsCandidate[]; feedErrors: string[] }> {
  const parser = new Parser({ timeout: 8000 });
  const items: RawNewsCandidate[] = [];
  const feedErrors: string[] = [];

  const envFeeds = process.env.RSS_FEED_URLS
    ?.split(",")
    .map((u) => u.trim())
    .filter(Boolean)
    .map((url, idx) => ({ name: `Custom RSS ${idx + 1}`, url }));

  const activeFeeds = envFeeds && envFeeds.length > 0 ? envFeeds : feeds;

  const results = await Promise.allSettled(
    activeFeeds.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return (parsed.items ?? []).slice(0, 12).map((entry) => ({
        title: (entry.title ?? "").trim(),
        url: (entry.link ?? "").trim(),
        summary: (entry.contentSnippet || entry.content || entry.title || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 600),
        sourceName: feed.name,
        publishedAt: entry.isoDate || entry.pubDate,
      }));
    })
  );

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      items.push(...res.value.filter((i) => i.title && i.url));
    } else {
      feedErrors.push(`${activeFeeds[idx]?.name}: ${String(res.reason)}`);
    }
  });

  return { items, feedErrors };
}

export async function ingestFromWebSearch(): Promise<{
  items: RawNewsCandidate[];
  searchErrors: string[];
}> {
  const items: RawNewsCandidate[] = [];
  const searchErrors: string[] = [];

  const results = await Promise.allSettled(
    DAILY_SEARCH_QUERIES.map((q) => searchWeb(q, 6))
  );

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      res.value.forEach((snippet: WebSearchSnippet) => {
        items.push({
          title: snippet.title,
          url: snippet.url,
          summary: snippet.snippet.slice(0, 600),
          sourceName: snippet.sourceName,
          publishedAt: snippet.publishedAt,
        });
      });
    } else {
      searchErrors.push(`Query ${idx + 1}: ${String(res.reason)}`);
    }
  });

  return { items, searchErrors };
}

export async function ingestDailySources(): Promise<{
  candidates: RawNewsCandidate[];
  warnings: string[];
}> {
  const [rssRes, searchRes] = await Promise.all([
    ingestFromRss(),
    ingestFromWebSearch(),
  ]);

  return {
    candidates: [...rssRes.items, ...searchRes.items],
    warnings: [...rssRes.feedErrors, ...searchRes.searchErrors],
  };
}
