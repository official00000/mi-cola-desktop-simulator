import { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Radio, FolderOpen, WifiOff, Loader2 } from 'lucide-react';
import { supabase, type MediaItem } from '../lib/supabase';
import { Notice } from './NotesApp';

interface Station {
  name: string;
  stream: string;
}

const STATIONS: Station[] = [
  { name: 'LoFi Beats', stream: 'https://usa9.fmulink.com/;stream' },
  { name: 'Classical', stream: 'https://live.musopen.org:8085/streamvbr0' },
  { name: 'Jazz Café', stream: 'https://jazz.streamguys1.com/jazz' },
];

export function MusicApp({ offline }: { offline: boolean }) {
  const [tab, setTab] = useState<'library' | 'radio'>('library');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<MediaItem | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [station, setStation] = useState<Station | null>(null);
  const audioRef = useRef<HTMLAudioElement>(new Audio());

  useEffect(() => {
    supabase
      .from('media_items')
      .select('*')
      .eq('kind', 'audio')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error) setItems((data ?? []) as MediaItem[]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const a = audioRef.current;
    a.volume = volume;
  }, [volume]);

  const playItem = (item: MediaItem) => {
    const a = audioRef.current;
    a.pause();
    a.src = item.url;
    a.play().then(() => {
      setCurrent(item);
      setStation(null);
      setPlaying(true);
    }).catch(() => setPlaying(false));
  };

  const playStation = (s: Station) => {
    const a = audioRef.current;
    a.pause();
    a.src = s.stream;
    a.play().then(() => {
      setStation(s);
      setCurrent(null);
      setPlaying(true);
    }).catch(() => setPlaying(false));
  };

  const toggle = () => {
    const a = audioRef.current;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else if (a.src) {
      a.play().catch(() => {});
      setPlaying(true);
    }
  };

  const skip = (dir: 1 | -1) => {
    if (items.length === 0) return;
    const i = items.findIndex((it) => it.id === current?.id);
    const next = items[(i + dir + items.length) % items.length];
    playItem(next);
  };

  if (offline) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <WifiOff size={30} className="text-red-400" />
        <p className="max-w-xs text-sm text-neutral-300">
          Streaming and the shared library need a connection. Tracks you upload will appear here once you reconnect.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="flex shrink-0 gap-1 border-b border-white/10 p-2">
        {(['library', 'radio'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1 text-xs font-medium capitalize ${tab === t ? 'bg-white/15 text-white' : 'text-neutral-400 hover:bg-white/5'}`}
          >
            {t === 'library' ? 'My Library' : 'Radio'}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {tab === 'library' ? (
          loading ? (
            <Notice icon>loading your music…</Notice>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-500">
              <FolderOpen size={26} />
              <p className="text-xs">No tracks yet. Upload audio files in the Files app and they will show up here.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {items.map((it, i) => (
                <button
                  key={it.id}
                  onClick={() => playItem(it)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                    current?.id === it.id ? 'bg-teal-400/20 text-white' : 'text-neutral-300 hover:bg-white/5'
                  }`}
                >
                  <span className="w-5 text-center text-xs text-neutral-500">{i + 1}</span>
                  {current?.id === it.id && playing ? <Pause size={14} /> : <Play size={14} />}
                  <span className="flex-1 truncate text-xs">{it.name}</span>
                  <span className="text-[10px] text-neutral-500">{(it.size / 1024 / 1024).toFixed(1)} MB</span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2">
            {STATIONS.map((s) => (
              <button
                key={s.name}
                onClick={() => playStation(s)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition ${
                  station?.name === s.name ? 'bg-teal-400/20 text-white' : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                <Radio size={16} className="text-teal-300" />
                <div className="flex-1">
                  <p className="text-xs font-medium">{s.name}</p>
                  <p className="text-[10px] text-neutral-500">Live internet radio</p>
                </div>
                {station?.name === s.name && playing && <Loader2 size={13} className="animate-spin text-teal-300" />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-white/10 bg-black/30 px-4 py-3">
        <button onClick={() => skip(-1)} className="text-neutral-400 hover:text-white disabled:opacity-30" disabled={!current}>
          <SkipBack size={16} />
        </button>
        <button
          onClick={toggle}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-400 text-teal-950 hover:bg-teal-300 disabled:opacity-40"
          disabled={!current && !station}
        >
          {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
        </button>
        <button onClick={() => skip(1)} className="text-neutral-400 hover:text-white disabled:opacity-30" disabled={!current}>
          <SkipForward size={16} />
        </button>
        <div className="flex-1 truncate text-xs text-neutral-300">
          {current ? current.name : station ? `${station.name} · live` : 'Nothing playing'}
        </div>
        <Volume2 size={14} className="shrink-0 text-neutral-400" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-20 accent-teal-400"
        />
      </div>
    </div>
  );
}
