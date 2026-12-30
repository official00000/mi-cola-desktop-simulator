import { useRef, useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowRight, RotateCw, Home, ExternalLink, Globe, Search, X,
  BookOpen, Layers, Loader2, Shield, Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type ViewMode = 'iframe' | 'reader';

interface Tab {
  id: number;
  url: string;
  input: string;
  title: string;
  mode: ViewMode;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

interface SearchResponse {
  results: SearchResult[];
  overview: string | null;
  overviewSource: string;
  source: string;
}

let nextId = 1;

const HOME_URL = 'https://www.bing.com';

const PROXY_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/web-proxy`;

async function proxyGet<T>(params: Record<string, string>): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY;
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${PROXY_URL}?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

// Sites known to refuse embedding start best in Reader mode.
const EMBED_SHY = ['google.', 'youtube.', 'facebook.', 'instagram.', 'twitter.', 'x.com', 'github.', 'amazon.', 'netflix.', 'reddit.'];

function isSearchQuery(q: string): boolean {
  const t = q.trim();
  if (/^https?:\/\//i.test(t)) return false;
  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(t)) return false;
  return true;
}

function normalize(q: string): string {
  const t = q.trim();
  if (!t) return HOME_URL;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(t)) return `https://${t}`;
  return `https://www.bing.com/search?q=${encodeURIComponent(t)}`;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

export function BrowserApp({ offline }: { offline: boolean }) {
  const [tabs, setTabs] = useState<Tab[]>([{ id: nextId++, url: HOME_URL, input: '', title: 'New tab', mode: 'iframe' }]);
  const [activeId, setActiveId] = useState(tabs[0].id);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [overview, setOverview] = useState<{ text: string; source: string } | null>(null);
  const [source, setSource] = useState('google');
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  const [reader, setReader] = useState<{ title: string; text: string } | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerErr, setReaderErr] = useState<string | null>(null);
  const [frameBlocked, setFrameBlocked] = useState(false);
  const active = tabs.find((t) => t.id === activeId)!;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const isHome = active.url === HOME_URL;
  const embedShy = EMBED_SHY.some((d) => active.url.includes(d)) && !isHome;

  const patch = (id: number, p: Partial<Tab>) =>
    setTabs((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const doSearch = async (q: string) => {
    setSearching(true);
    setSearchErr(null);
    setResults(null);
    setReader(null);
    setFrameBlocked(false);
    try {
      const data = await proxyGet<SearchResponse>({ mode: 'search', q });
      setResults(data.results ?? []);
      setOverview(
        data.overview
          ? { text: data.overview, source: data.overviewSource || 'top results' }
          : null
      );
      setSource(data.source);
      if (!data.results?.length) setSearchErr('No results found. Try different words.');
    } catch {
      setSearchErr('Search is unavailable right now. Check your connection and try again.');
    } finally {
      setSearching(false);
    }
  };

  const loadReader = async (target: string) => {
    setReaderLoading(true);
    setReaderErr(null);
    setReader(null);
    setFrameBlocked(false);
    try {
      const data = await proxyGet<{ title: string; text: string }>({ mode: 'reader', url: target });
      setReader({ title: data.title, text: data.text });
    } catch (e) {
      setReaderErr(e instanceof Error ? e.message : 'Could not load this page.');
    } finally {
      setReaderLoading(false);
    }
  };

  const navigate = (id: number, raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setResults(null);
    setReader(null);
    setReaderErr(null);
    setSearchErr(null);
    setOverview(null);
    if (isSearchQuery(q)) {
      patch(id, { url: `search:${q}`, input: q, title: `${q} — search`, mode: 'iframe' });
      doSearch(q);
      return;
    }
    const url = normalize(q);
    const shy = EMBED_SHY.some((d) => url.includes(d));
    patch(id, { url, input: url, title: hostOf(url), mode: shy ? 'reader' : 'iframe' });
    if (shy) loadReader(url);
    else {
      setFrameBlocked(false);
      setLoading(true);
    }
  };

  const openResult = (url: string) => {
    const shy = EMBED_SHY.some((d) => url.includes(d));
    patch(active.id, { url, input: url, title: hostOf(url), mode: shy ? 'reader' : 'iframe' });
    if (shy) loadReader(url);
    else {
      setResults(null);
      setFrameBlocked(false);
      setLoading(true);
    }
  };

  const switchMode = (mode: ViewMode) => {
    patch(active.id, { mode });
    if (mode === 'reader' && !reader && !readerLoading) loadReader(active.url);
  };

  const newTab = () => {
    const t = { id: nextId++, url: HOME_URL, input: '', title: 'New tab', mode: 'iframe' as ViewMode };
    setTabs((ts) => [...ts, t]);
    setActiveId(t.id);
    setResults(null);
    setReader(null);
    setSearchErr(null);
  };

  const closeTab = (id: number) => {
    setTabs((ts) => {
      const rest = ts.filter((t) => t.id !== id);
      if (rest.length === 0) return ts;
      if (id === activeId) setActiveId(rest[rest.length - 1].id);
      return rest;
    });
  };

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setLoading(false);
      setFrameBlocked(true);
    }, 10000);
    return () => clearTimeout(t);
  }, [loading, active.url]);

  useEffect(() => {
    resultsRef.current?.scrollTo({ top: 0 });
  }, [results]);

  if (offline) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <Globe size={30} className="text-neutral-400" />
        <p className="max-w-xs text-sm text-neutral-300">
          The browser needs an internet connection. Searches and websites will load once you are back online.
        </p>
      </div>
    );
  }

  const showSearchPage = active.url.startsWith('search:');
  const searchQuery = active.url.replace(/^search:/, '');

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="flex items-center gap-1 border-b border-white/10 bg-black/30 px-2 pt-1">
        {tabs.map((t) => (
          <div
            key={t.id}
            onClick={() => {
              setActiveId(t.id);
              setResults(null);
              setReader(null);
              setReaderErr(null);
              setSearchErr(null);
            }}
            className={`flex max-w-40 flex-1 cursor-pointer items-center gap-1.5 rounded-t-lg px-3 py-1.5 text-xs ${
              t.id === activeId ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:bg-white/5'
            }`}
          >
            <Globe size={11} className="shrink-0" />
            <span className="flex-1 truncate">{t.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(t.id);
              }}
              className="rounded p-0.5 hover:bg-white/20"
            >
              <X size={10} />
            </button>
          </div>
        ))}
        <button onClick={newTab} className="rounded px-2 py-1 text-neutral-400 hover:bg-white/10 hover:text-white" title="New tab">
          +
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1 border-b border-white/10 bg-black/20 px-2 py-1.5">
        <button onClick={() => frameRef.current?.contentWindow?.history.back()} className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white">
          <ArrowLeft size={14} />
        </button>
        <button onClick={() => frameRef.current?.contentWindow?.history.forward()} className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white">
          <ArrowRight size={14} />
        </button>
        <button
          onClick={() => {
            if (showSearchPage && active.input) doSearch(active.input.replace(/^search:/, ''));
            else if (active.mode === 'reader') loadReader(active.url);
            else {
              frameRef.current?.contentWindow?.location.reload();
              setLoading(true);
            }
          }}
          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
        >
          <RotateCw size={13} />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(active.id, active.input);
          }}
          className="flex flex-1 items-center gap-2 rounded-full bg-white/10 px-3"
        >
          <Search size={12} className="text-neutral-400" />
          <input
            value={active.input}
            onChange={(e) => patch(active.id, { input: e.target.value })}
            onFocus={(e) => e.target.select()}
            placeholder="Search the web or type a URL"
            className="w-full bg-transparent py-1 text-xs text-white outline-none placeholder:text-neutral-500"
          />
          {active.input && (
            <button type="button" onClick={() => patch(active.id, { input: '' })}>
              <X size={11} className="text-neutral-500 hover:text-white" />
            </button>
          )}
        </form>
        {!isHome && !showSearchPage && (
          <div className="flex items-center rounded-full border border-white/15 p-0.5">
            <button
              onClick={() => switchMode('iframe')}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${active.mode === 'iframe' ? 'bg-white/20 text-white' : 'text-neutral-400 hover:text-white'}`}
              title="Full page view (works when the site allows embedding)"
            >
              <Layers size={10} /> Live
            </button>
            <button
              onClick={() => switchMode('reader')}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${active.mode === 'reader' ? 'bg-white/20 text-white' : 'text-neutral-400 hover:text-white'}`}
              title="Clean text view (works on almost every site)"
            >
              <BookOpen size={10} /> Reader
            </button>
          </div>
        )}
        <a
          href={showSearchPage ? `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}` : active.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-neutral-300 hover:bg-white/10 hover:text-white"
          title="Open in a real browser tab"
        >
          <ExternalLink size={11} /> New tab
        </a>
      </div>

      {loading && (
        <div className="h-0.5 w-full overflow-hidden bg-white/10">
          <div className="h-full w-1/3 animate-[slide_1.2s_ease-in-out_infinite] bg-sky-400" />
        </div>
      )}

      <div className="relative flex-1 overflow-hidden bg-white text-neutral-900">
        {/* Bing results page (native, always works) */}
        {showSearchPage && (
          <div ref={resultsRef} className="h-full overflow-y-auto">
            <div className="mx-auto max-w-2xl px-4 py-4">
              <p className="mb-3 text-xs text-neutral-500">
                {results?.length ?? 0} results for “{searchQuery}” · via{' '}
                {source === 'google' ? 'Google' : source === 'duckduckgo' ? 'DuckDuckGo' : source === 'wikipedia' ? 'Wikipedia' : 'Bing'}
              </p>
              {searching && (
                <div className="flex items-center gap-2 py-8 text-sm text-neutral-500">
                  <Loader2 size={16} className="animate-spin" /> Searching…
                </div>
              )}
              {searchErr && <p className="py-8 text-sm text-red-500">{searchErr}</p>}
              {overview && results && results.length > 0 && (
                <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    <Sparkles size={11} /> Overview
                  </p>
                  <p className="text-sm leading-relaxed text-neutral-800">{overview.text}</p>
                  <p className="mt-2 text-[10px] text-neutral-500">
                    Summary from {overview.source} — not AI-generated.
                  </p>
                </div>
              )}
              {results && results.length > 0 && (
                <div className="space-y-5">
                  {results.map((r) => (
                    <div key={r.url}>
                      <button onClick={() => openResult(r.url)} className="group text-left">
                        <p className="text-[11px] text-neutral-500">{hostOf(r.url)}</p>
                        <p className="text-base text-blue-700 group-hover:underline">{r.title}</p>
                      </button>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{r.snippet}</p>
                    </div>
                  ))}
                </div>
              )}
              {results && results.length === 0 && !searchErr && (
                <div className="flex flex-col items-start gap-2 py-8">
                  <p className="text-sm text-neutral-600">
                    All search engines came back empty for this query — they may be rate-limiting the shared server
                    right now.
                  </p>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    <ExternalLink size={12} /> Search on Google in a new tab
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Reader mode (server-fetched clean text) */}
        {active.mode === 'reader' && !showSearchPage && (
          <div className="h-full overflow-y-auto bg-neutral-50">
            <div className="mx-auto max-w-2xl px-5 py-6">
              {readerLoading && (
                <div className="flex items-center gap-2 py-10 text-sm text-neutral-500">
                  <Loader2 size={16} className="animate-spin" /> Loading page text…
                </div>
              )}
              {readerErr && (
                <div className="flex flex-col items-start gap-3 py-10">
                  <Shield size={24} className="text-amber-500" />
                  <p className="text-sm text-neutral-700">{readerErr}</p>
                  <a
                    href={active.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <ExternalLink size={12} /> Try in a new tab
                  </a>
                </div>
              )}
              {reader && (
                <article>
                  <p className="mb-1 text-[11px] uppercase tracking-wide text-neutral-400">{hostOf(active.url)}</p>
                  <h1 className="mb-4 text-xl font-semibold leading-snug">{reader.title || hostOf(active.url)}</h1>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-neutral-800">{reader.text}</pre>
                </article>
              )}
            </div>
          </div>
        )}

        {/* Live iframe view */}
        {active.mode === 'iframe' && !showSearchPage && (
          <>
            <iframe
              key={`${active.id}-${active.url}`}
              ref={frameRef}
              src={active.url}
              title={active.title}
              className="h-full w-full border-0"
              onLoad={() => setLoading(false)}
            />
            {frameBlocked && (
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-amber-400/95 px-3 py-2 text-[11px] text-amber-950">
                <Shield size={13} className="shrink-0" />
                This site blocks live embedding. Switch to <strong>Reader</strong> above for the page text, or use New tab.
                <button onClick={() => switchMode('reader')} className="ml-auto rounded bg-amber-950/90 px-2 py-0.5 text-amber-50">
                  Open Reader
                </button>
              </div>
            )}
          </>
        )}

        {isHome && (
          <div className="flex h-full flex-col items-center justify-center gap-5 bg-white">
            <p className="text-3xl font-semibold tracking-tight text-neutral-800">
              <span className="text-blue-600">G</span><span className="text-red-500">o</span>
              <span className="text-yellow-500">o</span><span className="text-blue-600">g</span>
              <span className="text-green-600">l</span><span className="text-red-500">e</span>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const el = document.getElementById('home-search') as HTMLInputElement | null;
                if (el?.value.trim()) navigate(active.id, el.value);
              }}
              className="flex w-80 items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-blue-400"
            >
              <Search size={15} className="text-neutral-400" />
              <input id="home-search" placeholder="Search the web" className="w-full bg-transparent text-sm outline-none" autoFocus />
            </form>
            <p className="text-[11px] text-neutral-400">Results load right here — no embedding problems.</p>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between bg-black/20 px-3 py-1">
        <p className="text-[10px] text-neutral-500">
          Searches run on Google and render natively. Reader mode shows any site as clean text.
        </p>
        <button
          onClick={() => navigate(active.id, HOME_URL)}
          className="flex items-center gap-1 text-[10px] text-neutral-500 hover:text-white"
        >
          <Home size={10} /> Home
        </button>
      </div>
    </div>
  );
}
