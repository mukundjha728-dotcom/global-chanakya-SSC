import { getServerEnv } from "@/lib/env";

export interface WebSearchSnippet {
  title: string;
  url: string;
  snippet: string;
  sourceName: string;
  publishedAt?: string;
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Web Source";
  }
}

/**
 * Searches the web using the configured SEARCH_PROVIDER (Tavily, Serper.dev, or Brave Search).
 * Returns normalized snippets for RAG grounding and daily ingestion.
 */
export async function searchWeb(
  query: string,
  maxResults = 6
): Promise<WebSearchSnippet[]> {
  const env = getServerEnv();
  if (!env.SEARCH_API_KEY) {
    return [];
  }

  const provider = env.SEARCH_PROVIDER;

  if (provider === "tavily") {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: env.SEARCH_API_KEY,
        query,
        search_depth: "basic",
        max_results: maxResults,
        include_answer: false,
      }),
    });
    if (!res.ok) {
      throw new Error(`Tavily search error (${res.status})`);
    }
    const data = (await res.json()) as {
      results?: Array<{
        title?: string;
        url?: string;
        content?: string;
        published_date?: string;
      }>;
    };
    return (data.results ?? [])
      .filter((r) => r.title && r.url && r.content)
      .map((r) => ({
        title: r.title!,
        url: r.url!,
        snippet: r.content!,
        sourceName: extractDomain(r.url!),
        publishedAt: r.published_date,
      }));
  }

  if (provider === "serper") {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": env.SEARCH_API_KEY,
      },
      body: JSON.stringify({
        q: query,
        gl: "in",
        num: maxResults,
      }),
    });
    if (!res.ok) {
      throw new Error(`Serper search error (${res.status})`);
    }
    const data = (await res.json()) as {
      organic?: Array<{
        title?: string;
        link?: string;
        snippet?: string;
        date?: string;
      }>;
    };
    return (data.organic ?? [])
      .filter((r) => r.title && r.link && r.snippet)
      .map((r) => ({
        title: r.title!,
        url: r.link!,
        snippet: r.snippet!,
        sourceName: extractDomain(r.link!),
        publishedAt: r.date,
      }));
  }

  // Brave Search API
  const braveUrl = new URL("https://api.search.brave.com/res/v1/web/search");
  braveUrl.searchParams.set("q", query);
  braveUrl.searchParams.set("count", String(maxResults));
  braveUrl.searchParams.set("country", "IN");

  const res = await fetch(braveUrl.toString(), {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": env.SEARCH_API_KEY,
    },
  });
  if (!res.ok) {
    throw new Error(`Brave search error (${res.status})`);
  }
  const data = (await res.json()) as {
    web?: {
      results?: Array<{
        title?: string;
        url?: string;
        description?: string;
        age?: string;
      }>;
    };
  };
  return (data.web?.results ?? [])
    .filter((r) => r.title && r.url && r.description)
    .map((r) => ({
      title: r.title!,
      url: r.url!,
      snippet: r.description!,
      sourceName: extractDomain(r.url!),
      publishedAt: r.age,
    }));
}
