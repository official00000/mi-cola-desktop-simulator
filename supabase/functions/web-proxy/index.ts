const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  if (h === "[::1]" || h === "::1") return true;
  return false;
}

function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.port && u.port !== "80" && u.port !== "443") return null;
    if (isBlockedHost(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function isJunkUrl(u: string): boolean {
  if (/google\.[a-z.]+\/(search|url|imgres|advanced_search|settings|preferences|intl|maps)/i.test(u)) return true;
  if (/accounts\.google\.com|support\.google\.com|policies\.google\.com|schemas\./i.test(u)) return true;
  if (/bing\.com\/(search|ck)/i.test(u)) return true;
  if (/duckduckgo\.com\/(y\.js|l)/i.test(u)) return true;
  if (/microsofttranslator\.com|bing\.com\/videos/i.test(u)) return true;
  return false;
}

function parseBingResults(html: string): SearchResult[] {
  const out: SearchResult[] = [];
  const blocks = html.split('<li class="b_algo"').slice(1);
  for (const block of blocks.slice(0, 15)) {
    const urlMatch = block.match(/<a[^>]+href="(https?:\/\/[^"]+)"/);
    if (!urlMatch) continue;
    const url = decodeEntities(urlMatch[1]);
    const titleMatch = block.match(/<h2>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/);
    const title = titleMatch ? stripTags(titleMatch[1]) : url;
    const snippetMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/);
    const snippet = snippetMatch ? stripTags(snippetMatch[1]).slice(0, 300) : "";
    if (/^https?:\/\//i.test(url) && !isJunkUrl(url)) {
      out.push({ title: title || url, url, snippet });
    }
  }
  return out;
}

function unwrapGoogleUrl(u: string): string {
  if (u.startsWith("/url?")) {
    try {
      const inner = new URL(`https://www.google.com${u}`);
      const q = inner.searchParams.get("q") ?? inner.searchParams.get("url") ?? "";
      if (/^https?:\/\//i.test(q)) return q;
    } catch {
      /* fall through */
    }
  }
  return u;
}

function parseGoogleResults(html: string): SearchResult[] {
  const out: SearchResult[] = [];
  const seen = new Set<string>();
  const re = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const href = unwrapGoogleUrl(decodeEntities(m[1]));
    if (!/^https?:\/\//i.test(href)) continue;
    if (isJunkUrl(href)) continue;
    const text = stripTags(m[2]);
    if (!text || text.length < 8) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    out.push({ title: text.slice(0, 200), url: href, snippet: "" });
    if (out.length >= 15) break;
  }
  return out;
}

function parseGoogleSnippets(html: string): string[] {
  const snippets: string[] = [];
  const re = /<div class="[^"]*(?:BNeawe|VwiC3b)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[1]);
    if (text && text.length > 25) snippets.push(text.slice(0, 300));
  }
  return snippets;
}

function parseDuckDuckGoResults(html: string): SearchResult[] {
  const out: SearchResult[] = [];
  const seen = new Set<string>();
  const blocks = html.split(/class="[^"]*result[^"]*"/).slice(1);
  for (const block of blocks.slice(0, 15)) {
    const urlMatch = block.match(/<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"/);
    if (!urlMatch) continue;
    let url = decodeEntities(urlMatch[1]);
    // DDG wraps links through /l/?uddg=<encoded>
    if (url.includes("duckduckgo.com/l/")) {
      try {
        const inner = new URL(url.startsWith("http") ? url : `https://duckduckgo.com${url}`);
        const real = inner.searchParams.get("uddg");
        if (real) url = real;
      } catch {
        /* keep original */
      }
    }
    if (!/^https?:\/\//i.test(url) || seen.has(url) || isJunkUrl(url)) continue;
    const titleMatch = block.match(/result__a[^>]*>([\s\S]*?)<\/a>/);
    const title = titleMatch ? stripTags(titleMatch[1]) : url;
    const snippetMatch = block.match(/result__snippet[^>]*>([\s\S]*?)<\/a>/);
    const snippet = snippetMatch ? stripTags(snippetMatch[1]).slice(0, 300) : "";
    seen.add(url);
    out.push({ title: title || url, url, snippet });
  }
  return out;
}

async function fetchWikipediaOverview(q: string): Promise<{ text: string; title: string } | null> {
  try {
    const s = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json&origin=*`
    );
    if (!s.ok) return null;
    const sj = await s.json();
    const first = sj?.query?.search?.[0];
    if (!first?.title) return null;
    const r = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(first.title)}`,
      { headers: { Accept: "application/json" } }
    );
    if (!r.ok) return null;
    const rj = await r.json();
    const text = typeof rj?.extract === "string" ? rj.extract : "";
    if (text.length < 60) return null;
    return { text: text.slice(0, 600), title: rj?.title ?? first.title };
  } catch {
    return null;
  }
}

// Last-resort result list built from Wikipedia search hits — never empty,
// never bot-blocked, and genuinely relevant links for most queries.
async function fetchWikipediaResults(q: string): Promise<SearchResult[]> {
  try {
    const s = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=8&format=json&origin=*`
    );
    if (!s.ok) return [];
    const sj = await s.json();
    const hits = (sj?.query?.search ?? []) as { title: string; snippet: string }[];
    return hits.map((h) => ({
      title: h.title,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
      snippet: stripTags(h.snippet).slice(0, 300),
    }));
  } catch {
    return [];
  }
}

// 4) Wikipedia search (bot-proof final fallback)

function extractReadable(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).trim().slice(0, 200) : "";
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<(nav|footer|header|aside)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|section|article|h[1-6]|li|tr|br)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");
  const text = decodeEntities(body.replace(/<[^>]*>/g, ""))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join("\n");
  return { title, text: text.slice(0, 60000) };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode");
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (mode === "search") {
      const q = url.searchParams.get("q") ?? "";
      if (!q.trim() || q.length > 200) {
        return new Response(JSON.stringify({ error: "Invalid query" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const headers = {
        "User-Agent": UA,
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: "CONSENT=YES+cb; SOCS=CAI",
      };

      let results: SearchResult[] = [];
      let source = "google";

      // 1) Google (basic-HTML variant)
      try {
        const g = await fetch(
          `https://www.google.com/search?q=${encodeURIComponent(q)}&num=20&gbv=1&hl=en&gl=us&pws=0`,
          { headers, redirect: "follow" }
        );
        if (g.ok) {
          const html = await g.text();
          // A consent wall or CAPTCHA page contains no result anchors; only
          // accept Google when it actually produced links.
          const titles = parseGoogleResults(html);
          const snippets = parseGoogleSnippets(html);
          if (titles.length >= 3) {
            results = titles.map((r, i) => ({ ...r, snippet: snippets[i] ?? "" }));
          }
        }
      } catch {
        /* fall through */
      }

      // 2) DuckDuckGo HTML endpoint (very scrape-friendly)
      if (results.length < 3) {
        try {
          const d = await fetch(
            `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
            { headers, redirect: "follow" }
          );
          if (d.ok) {
            const ddg = parseDuckDuckGoResults(await d.text());
            if (ddg.length >= 3) {
              results = ddg;
              source = "duckduckgo";
            }
          }
        } catch {
          /* fall through */
        }
      }

      // 3) Bing
      if (results.length < 3) {
        try {
          const b = await fetch(
            `https://www.bing.com/search?q=${encodeURIComponent(q)}&count=15`,
            { headers, redirect: "follow" }
          );
          if (b.ok) {
            const bing = parseBingResults(await b.text());
            if (bing.length > 0) {
              results = bing;
              source = "bing";
            }
          }
        } catch {
          /* fall through */
        }
      }

      // 4) Wikipedia search (bot-proof final fallback)
      if (results.length < 3) {
        const wiki = await fetchWikipediaResults(q);
        if (wiki.length > 0) {
          results = wiki;
          source = "wikipedia";
        }
      }

      // Overview: prefer a real knowledge-base summary, fall back to top snippets.
      let overview: string | null = null;
      let overviewSource = "";
      const wiki = await fetchWikipediaOverview(q);
      if (wiki) {
        overview = wiki.text;
        overviewSource = "Wikipedia";
      } else {
        const sentences: string[] = [];
        for (const r of results.slice(0, 4)) {
          const first = r.snippet.split(/(?<=[.!?])\s/)[0] ?? r.snippet;
          if (first.length > 30) sentences.push(first);
        }
        if (sentences.length > 0) {
          overview = sentences.slice(0, 3).join(" ");
          overviewSource = "top results";
        }
      }

      return new Response(
        JSON.stringify({ results, overview, overviewSource, source }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (mode === "reader") {
      const target = safeUrl(url.searchParams.get("url") ?? "");
      if (!target) {
        return new Response(JSON.stringify({ error: "Invalid URL" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const res = await fetch(target.toString(), {
        headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml" },
        redirect: "follow",
      });
      if (!res.ok) throw new Error(`fetch failed (${res.status})`);
      const ctype = res.headers.get("content-type") ?? "";
      if (!ctype.includes("text/html") && !ctype.includes("xhtml")) {
        return new Response(
          JSON.stringify({ error: "This link is not a web page.", kind: ctype }),
          { status: 415, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const html = (await res.text()).slice(0, 1_500_000);
      const { title, text } = extractReadable(html);
      return new Response(JSON.stringify({ title, text, url: target.toString() }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown mode" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (_err) {
    return new Response(
      JSON.stringify({ error: "Could not reach that site right now." }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
