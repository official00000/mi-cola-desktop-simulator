import { useEffect, useRef, useState } from 'react';
import { APPS, appById, type AppId } from '../lib/apps';
import { Window } from './Window';
import { StatusBar } from './StatusBar';
import { NotesApp } from './NotesApp';
import { MediaApp } from './MediaApp';
import { DrawingApp } from './DrawingApp';
import { WeatherApp } from './WeatherApp';
import { BrowserApp } from './BrowserApp';
import { GamesApp } from './GamesHub';
import { CalculatorApp } from './CalculatorApp';
import { TerminalApp } from './TerminalApp';
import { SettingsApp } from './SettingsApp';
import { MusicApp } from './MusicApp';
import { TaskManagerApp } from './TaskManagerApp';
import { Bell, X, WifiOff, LayoutGrid, Globe as GlobeIcon, Plus, Trash2, Search, SearchIcon } from 'lucide-react';
import { useOnline } from '../lib/hooks';
import { EVT as EVT_NAME } from '../lib/settings';
import { useSettings, WALLPAPERS, getCustomWallpaper, getShortcuts, saveShortcuts, playSfx, type Shortcut } from '../lib/settings';

interface WinState {
  id: AppId;
  z: number;
}

const FULL_BLEED: AppId[] = ['calculator', 'terminal'];

export function Desktop() {
  const [wins, setWins] = useState<WinState[]>([]);
  const [zTop, setZTop] = useState(10);
  const [showNotif, setShowNotif] = useState(false);
  const [showStart, setShowStart] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const online = useOnline();
  const settings = useSettings();
  const wallpaper = WALLPAPERS.find((w) => w.id === settings.wallpaper) ?? WALLPAPERS[0];
  const isLightTheme = settings.theme === 'light';
  const [customWallpaper, setCustomWallpaper] = useState<string | null>(getCustomWallpaper());
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(() => getShortcuts());
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selIdx, setSelIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const matches = APPS.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase()));
  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;

  useEffect(() => {
    const sync = () => {
      setCustomWallpaper(getCustomWallpaper());
      setShortcuts(getShortcuts());
    };
    window.addEventListener(EVT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const open = (id: AppId) => {
    setWins((w) => (w.some((x) => x.id === id) ? w : [...w, { id, z: zTop + 1 }]));
    setZTop((z) => z + 1);
    setShowStart(false);
    setShowNotif(false);
  };
  const close = (id: AppId) => setWins((w) => w.filter((x) => x.id !== id));
  const focus = (id: AppId) => {
    setZTop((z) => {
      setWins((w) => w.map((x) => (x.id === id ? { ...x, z: z + 1 } : x)));
      return z + 1;
    });
  };

  useEffect(() => {
    const t = setTimeout(() => setShowNotif(true), 900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
        setQuery('');
        setSelIdx(0);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 30);
  }, [searchOpen]);

  return (
    <div className="relative h-screen w-screen select-none overflow-hidden bg-neutral-950 font-sans text-white">
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{ background: wallpaper.css }}
      />
      {settings.wallpaper === 'custom' && customWallpaper && (
        <img
          src={customWallpaper}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
      )}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        }}
      />

      <StatusBar />

      {/* desktop icons */}
      <div className="absolute inset-x-0 top-10 grid w-fit grid-flow-col grid-rows-6 gap-1 p-2 max-sm:grid-rows-4">
        {APPS.map((a) => (
          <button
            key={a.id}
            onDoubleClick={() => open(a.id)}
            onClick={(e) => e.detail === 1 && window.innerWidth < 640 && open(a.id)}
            className="group flex w-20 flex-col items-center gap-1 rounded-lg p-2 hover:bg-white/10 focus:bg-white/15"
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${a.color} shadow-lg transition group-hover:scale-105`}>
              <a.icon size={22} className="text-white drop-shadow" />
            </div>
            <span className="text-[11px] font-medium text-white/90 drop-shadow">{a.name}</span>
          </button>
        ))}
      </div>

      {/* website shortcuts */}
      <div className="absolute bottom-14 left-2 flex w-20 flex-col gap-1">
        {shortcuts.map((s) => (
          <div key={s.id} className="group relative">
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="flex w-20 flex-col items-center gap-1 rounded-lg p-2 hover:bg-white/10"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <GlobeIcon size={22} className="text-white" />
              </div>
              <span className="w-full truncate text-center text-[11px] text-white/90">{s.label}</span>
            </a>
            <button
              onClick={() => {
                const next = shortcuts.filter((x) => x.id !== s.id);
                saveShortcuts(next);
                setShortcuts(next);
              }}
              className="absolute right-0 top-0 hidden rounded bg-black/70 p-0.5 text-neutral-300 group-hover:block hover:text-red-400"
              title="Remove shortcut"
            >
              <Trash2 size={10} />
            </button>
          </div>
        ))}
      </div>

      {/* windows */}
      {wins.map((w) => {
        const app = appById(w.id);
        return (
          <Window
            key={w.id}
            title={app.name}
            icon={<app.icon size={13} />}
            zIndex={w.z}
            onClose={() => close(w.id)}
            onFocus={() => focus(w.id)}
            noPad={FULL_BLEED.includes(w.id)}
          >
            {w.id === 'notes' && <NotesApp offline={online === 'offline'} />}
            {w.id === 'media' && <MediaApp offline={online === 'offline'} />}
            {w.id === 'drawing' && <DrawingApp offline={online === 'offline'} />}
            {w.id === 'weather' && <WeatherApp offline={online === 'offline'} />}
            {w.id === 'browser' && <BrowserApp offline={online === 'offline'} />}
            {w.id === 'games' && <GamesApp />}
            {w.id === 'calculator' && <CalculatorApp />}
            {w.id === 'terminal' && <TerminalApp openApp={open} />}
            {w.id === 'settings' && <SettingsApp offline={online === 'offline'} />}
            {w.id === 'music' && <MusicApp offline={online === 'offline'} />}
            {w.id === 'tasks' && <TaskManagerApp openApps={wins.map((x) => x.id)} onCloseApp={close} />}
          </Window>
        );
      })}

      {/* notification center */}
      {showNotif && (
        <div className="absolute right-3 top-11 z-[10000] w-80 overflow-hidden rounded-xl border border-white/10 bg-neutral-900/95 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-xs text-neutral-400">
            Notifications
            <button onClick={() => setShowNotif(false)} className="rounded p-1 hover:bg-white/10 hover:text-white">
              <X size={13} />
            </button>
          </div>
          {!dismissed && (
            <div className="m-2 rounded-lg bg-gradient-to-br from-sky-500/20 to-blue-600/10 p-3 ring-1 ring-sky-400/30">
              <div className="flex items-start gap-2">
                <Bell size={15} className="mt-0.5 shrink-0 text-sky-300" />
                <div className="text-xs leading-relaxed text-neutral-200">
                  <p className="mb-1 font-semibold text-white">Welcome to this desktop simulator 👋</p>
                  <p className="text-neutral-300">
                    These are the apps it has: Notes, Files, Photos, Google Drive, Draw, Weather, a working Browser, a
                    Games arcade, Calculator, Terminal, Settings, Music, and Task Manager. Double-click any icon on the
                    desktop to open it.
                  </p>
                  <button
                    onClick={() => setDismissed(true)}
                    className="mt-2 rounded bg-white/10 px-2.5 py-1 text-[11px] hover:bg-white/20"
                  >
                    Got it
                  </button>
                </div>
              </div>
            </div>
          )}
          {online === 'offline' && (
            <div className="m-2 flex items-center gap-2 rounded-lg bg-red-500/15 p-3 text-xs text-red-200 ring-1 ring-red-400/30">
              <WifiOff size={14} className="shrink-0" />
              You are offline — cloud apps are limited until you reconnect.
            </div>
          )}
        </div>
      )}

      {/* start menu */}
      {showStart && (
        <div className="absolute bottom-14 left-1/2 z-[10000] w-96 -translate-x-1/2 rounded-2xl border border-white/10 bg-neutral-900/95 p-4 shadow-2xl backdrop-blur-xl">
          <p className="mb-3 text-xs font-medium text-neutral-400">All apps</p>
          <div className="grid grid-cols-4 gap-3">
            {APPS.map((a) => (
              <button key={a.id} onClick={() => open(a.id)} className="flex flex-col items-center gap-1.5 rounded-lg p-2 hover:bg-white/10">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${a.color}`}>
                  <a.icon size={19} className="text-white drop-shadow" />
                </div>
                <span className="text-[11px] text-neutral-300">{a.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* taskbar */}
      <div className="absolute inset-x-0 bottom-0 z-[9998] flex h-12 items-center justify-center gap-2 border-t border-white/10 bg-black/50 px-3 backdrop-blur-xl">
        <button
          onClick={() => {
            setShowStart((s) => !s);
            setShowNotif(false);
          }}
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${showStart ? 'bg-white/20' : 'hover:bg-white/10'}`}
          title="All apps"
        >
          <LayoutGrid size={17} />
        </button>
        <div className="h-6 w-px bg-white/10" />
        {wins.length === 0 && <span className="px-3 text-xs text-neutral-500">Double-click a desktop icon to begin</span>}
        {wins.map((w) => {
          const app = appById(w.id);
          return (
            <button
              key={w.id}
              onClick={() => (w.z === zTop ? close(w.id) : focus(w.id))}
              title={app.name}
              className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs ${
                w.z === zTop ? 'bg-white/20 text-white' : 'bg-white/5 text-neutral-300 hover:bg-white/10'
              }`}
            >
              <app.icon size={14} />
              <span className="hidden sm:inline">{app.name}</span>
            </button>
          );
        })}
        <button
          onClick={() => {
            setSearchOpen(true);
            setQuery('');
            setSelIdx(0);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"
          title="Search apps or the web (Ctrl+K)"
        >
          <Search size={16} />
        </button>
        <button
          onClick={() => setShortcutOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"
          title="Add website shortcut"
        >
          <Plus size={16} />
        </button>
        <button
          onClick={() => {
            setShowNotif((s) => !s);
            setShowStart(false);
          }}
          className="relative ml-auto flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"
          title="Notifications"
        >
          <Bell size={16} />
          {!dismissed && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sky-400" />}
        </button>
      </div>

      {/* app / web search launcher */}
      {searchOpen && (
        <div className="absolute inset-0 z-[10002] bg-black/50" onClick={() => setSearchOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-24 w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center gap-2 border-b border-white/10 px-4">
              <Search size={15} className="shrink-0 text-neutral-400" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelIdx((i) => Math.min(i + 1, matches.length - 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelIdx((i) => Math.max(i - 1, 0));
                  } else if (e.key === 'Enter') {
                    if (matches.length > 0 && selIdx < matches.length) open(matches[selIdx].id);
                    else if (query.trim()) window.open(googleUrl, '_blank');
                    setSearchOpen(false);
                  }
                }}
                placeholder="Search apps, or press Enter to search Google…"
                className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-neutral-500"
              />
              <kbd className="shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-neutral-500">Esc</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {matches.length > 0 && (
                <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Apps</p>
              )}
              {matches.map((a, i) => (
                <button
                  key={a.id}
                  onClick={() => {
                    open(a.id);
                    setSearchOpen(false);
                  }}
                  onMouseEnter={() => setSelIdx(i)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${
                    i === selIdx ? 'bg-white/15' : ''
                  }`}
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${a.color}`}>
                    <a.icon size={16} className="text-white" />
                  </div>
                  <span className="text-sm text-neutral-100">{a.name}</span>
                </button>
              ))}
              {query.trim() && (
                <button
                  onClick={() => {
                    window.open(googleUrl, '_blank');
                    setSearchOpen(false);
                  }}
                  className={`mt-1 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${
                    matches.length === 0 && selIdx === 0 ? 'bg-white/15' : ''
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                    <SearchIcon size={16} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-neutral-100">Search Google for “{query.trim()}”</p>
                    <p className="text-[10px] text-neutral-500">Opens in a new browser tab</p>
                  </div>
                </button>
              )}
              {!query.trim() && matches.length === 0 && (
                <p className="px-2 py-6 text-center text-xs text-neutral-500">Type to search apps or the web.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* add shortcut dialog */}
      {shortcutOpen && (
        <ShortcutDialog
          onClose={() => setShortcutOpen(false)}
          onSave={(s) => {
            const next = [...getShortcuts(), s];
            saveShortcuts(next);
            setShortcuts(next);
            setShortcutOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ShortcutDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (s: Shortcut) => void;
}) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const valid = label.trim() && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(url.trim());

  return (
    <div className="absolute inset-0 z-[10001] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-80 rounded-xl border border-white/10 bg-neutral-900/95 p-4 shadow-2xl"
      >
        <p className="mb-3 text-sm font-semibold text-white">Add website shortcut</p>
        <div className="space-y-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Name (e.g. Wikipedia)"
            className="w-full rounded-lg bg-white/10 px-3 py-2 text-xs text-white outline-none placeholder:text-neutral-500"
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && valid) onSave({ id: String(Date.now()), label: label.trim(), url: normalizeShortcutUrl(url) });
            }}
            placeholder="Address (e.g. wikipedia.org)"
            className="w-full rounded-lg bg-white/10 px-3 py-2 text-xs text-white outline-none placeholder:text-neutral-500"
          />
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-neutral-400 hover:bg-white/10">
            Cancel
          </button>
          <button
            onClick={() => valid && onSave({ id: String(Date.now()), label: label.trim(), url: normalizeShortcutUrl(url) })}
            disabled={!valid}
            className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-300 disabled:opacity-40"
          >
            Add shortcut
          </button>
        </div>
      </div>
    </div>
  );
}

function normalizeShortcutUrl(u: string): string {
  const t = u.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
