// src/lib/crawl4ai/crawl.ts
async function resolveAuthHeaders(
  baseUrl: string,
  forceTokenExchange = false,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const secretOrToken = process.env.CRAWL4AI_API_TOKEN;
  if (!secretOrToken) return headers;

  if (!forceTokenExchange) {
    headers.Authorization = `Bearer ${secretOrToken}`;
    return headers;
  }

  const tokenRes = await fetch(`${baseUrl}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@front-desk-os.local",
      secret_key: secretOrToken,
    }),
  });

  if (tokenRes.ok) {
    const tokenData = await tokenRes.json();
    const jwt = tokenData.access_token || tokenData.token;
    if (jwt) {
      headers.Authorization = `Bearer ${jwt}`;
    }
  }

  return headers;
}

async function crawlBatch(
  urls: string[],
  baseUrl: string,
  headers: Record<string, string>,
): Promise<{
  results: Array<{ url: string; markdown: string }>;
  updatedHeaders: Record<string, string>;
}> {
  let activeHeaders = headers;

  let res = await fetch(`${baseUrl}/crawl`, {
    method: "POST",
    headers: activeHeaders,
    body: JSON.stringify({
      urls,
      priority: 10,
      cache_mode: "bypass",
    }),
  });

  if (res.status === 401 && process.env.CRAWL4AI_API_TOKEN) {
    activeHeaders = await resolveAuthHeaders(baseUrl, true);
    res = await fetch(`${baseUrl}/crawl`, {
      method: "POST",
      headers: activeHeaders,
      body: JSON.stringify({
        urls,
        priority: 10,
        cache_mode: "bypass",
      }),
    });
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Crawl4AI error (${res.status}): ${errText}`);
  }

  let data = await res.json();

  if (data.task_id && !data.results && !data.result) {
    for (let attempt = 0; attempt < 15; attempt++) {
      await new Promise((r) => setTimeout(r, 1500));
      const pollRes = await fetch(`${baseUrl}/task/${data.task_id}`, {
        headers: activeHeaders,
      });
      if (!pollRes.ok) continue;
      const pollData = await pollRes.json();
      if (
        pollData.status === "completed" ||
        pollData.results ||
        pollData.result
      ) {
        data = pollData;
        break;
      }
      if (pollData.status === "failed") {
        throw new Error(`Crawl4AI task failed: ${pollData.error || "unknown"}`);
      }
    }
  }

  const rawItems = Array.isArray(data.results)
    ? data.results
    : data.result
      ? [data.result]
      : [data];

  const results = rawItems.map((item: Record<string, unknown>, idx: number) => {
    const mdObj = item?.markdown as
      | string
      | { raw_markdown?: string; fit_markdown?: string }
      | undefined;

    const markdown =
      typeof mdObj === "string"
        ? mdObj
        : mdObj?.fit_markdown ||
          mdObj?.raw_markdown ||
          (typeof item?.cleaned_html === "string" ? item.cleaned_html : "") ||
          "";

    return {
      url: typeof item?.url === "string" ? item.url : urls[idx] || urls[0],
      markdown,
    };
  });

  return { results, updatedHeaders: activeHeaders };
}

function discoverServiceSubpages(homeUrl: string, markdown: string): string[] {
  const base = new URL(homeUrl);
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const keywordPattern =
    /service|menu|treatment|pricing|rates|package|facial|massage|hair|nail|spa|aesthetic|injectable|wellness|book/i;

  const scored = new Map<string, number>();
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(markdown)) !== null) {
    const anchorText = match[1] || "";
    const rawHref = match[2] || "";
    if (
      !rawHref ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:")
    ) {
      continue;
    }

    try {
      const resolved = new URL(rawHref, base);
      resolved.hash = "";
      if (resolved.origin !== base.origin) continue;
      if (resolved.pathname === base.pathname || resolved.pathname === "/") {
        continue;
      }
      if (/\.(jpg|jpeg|png|webp|svg|pdf|css|js)$/i.test(resolved.pathname)) {
        continue;
      }

      const combined = `${anchorText} ${resolved.pathname}`;
      if (keywordPattern.test(combined)) {
        let score = 1;
        if (/service|menu|treatment|pricing/i.test(resolved.pathname))
          score += 3;
        if (/service|menu|treatment|pricing/i.test(anchorText)) score += 2;
        const normalized = resolved.toString();
        scored.set(normalized, Math.max(scored.get(normalized) || 0, score));
      }
    } catch {
      // Ignore malformed hrefs
    }
  }

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([u]) => u);
}

export async function crawlWebsiteMarkdown(url: string): Promise<string> {
  const baseUrl =
    process.env.CRAWL4AI_BASE_URL || "http://100.126.219.16:11235";

  const initialHeaders = await resolveAuthHeaders(baseUrl, false);
  const { results: homeResults, updatedHeaders } = await crawlBatch(
    [url],
    baseUrl,
    initialHeaders,
  );

  const homeMarkdown = homeResults[0]?.markdown || "";
  if (!homeMarkdown.trim()) {
    throw new Error("No readable content extracted from target URL.");
  }

  const subpages = discoverServiceSubpages(url, homeMarkdown);
  let combinedMarkdown = `=== HOMEPAGE (${url}) ===\n${homeMarkdown.slice(0, 8500)}`;

  if (subpages.length > 0) {
    try {
      const { results: subResults } = await crawlBatch(
        subpages,
        baseUrl,
        updatedHeaders,
      );
      for (const sub of subResults) {
        if (sub.markdown.trim()) {
          combinedMarkdown += `\n\n=== SUBPAGE (${sub.url}) ===\n${sub.markdown.slice(0, 4500)}`;
        }
      }
    } catch (subErr) {
      console.warn("Subpage crawl skipped:", subErr);
    }
  }

  return combinedMarkdown.slice(0, 17500);
}
