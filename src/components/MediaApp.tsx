import { useRef, useState } from 'react';
import { FolderOpen, HardDrive, Image as ImageIcon, Upload, Trash2, Play, FileText, Music, WifiOff, Loader2 } from 'lucide-react';
import { useMedia } from '../lib/hooks';
import type { MediaItem } from '../lib/supabase';
import { Notice } from './NotesApp';

type Source = 'upload' | 'files' | 'photos' | 'drive';

const SOURCES: { id: Source; label: string; icon: typeof Upload; tint: string }[] = [
  { id: 'upload', label: 'Upload from device', icon: Upload, tint: 'bg-sky-500/15 text-sky-300' },
  { id: 'files', label: 'Files (this device)', icon: FolderOpen, tint: 'bg-blue-500/15 text-blue-300' },
  { id: 'photos', label: 'Photos (gallery)', icon: ImageIcon, tint: 'bg-pink-500/15 text-pink-300' },
  { id: 'drive', label: 'Google Drive', icon: HardDrive, tint: 'bg-emerald-500/15 text-emerald-300' },
];

export function MediaApp({ offline, startSource }: { offline: boolean; startSource?: Source }) {
  const { items, loading, error, refresh, upload, remove } = useMedia();
  const [source, setSource] = useState<Source>(startSource ?? 'upload');
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setUpErr(null);
    try {
      await upload(file, source === 'upload' ? 'upload' : 'upload');
      setSource('upload');
    } catch (e) {
      setUpErr(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const filtered = items.filter((i) => (source === 'upload' ? true : true));

  if (offline) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <WifiOff size={30} className="text-red-400" />
        <p className="max-w-xs text-sm text-neutral-300">
          You appear to be offline. Uploaded media lives in the cloud, so re-share and browse it once you reconnect.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-white/10 p-3 sm:grid-cols-4">
        {SOURCES.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setSource(s.id);
              if (s.id === 'upload') fileRef.current?.click();
            }}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${s.tint} ${
              source === s.id ? 'ring-1 ring-white/40' : 'hover:brightness-125'
            }`}
          >
            <s.icon size={15} />
            {s.label}
          </button>
        ))}
      </div>
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,audio/*,.pdf,.txt,.zip,.doc,.docx"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <Notice icon>loading your media…</Notice>
        ) : filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-500">
            <Upload size={26} />
            <p className="text-xs">Nothing here yet — pick a source above and add your first file.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filtered.map((item) => (
              <MediaCard key={item.id} item={item} onDelete={remove} />
            ))}
          </div>
        )}
      </div>
      {(upErr || error) && (
        <p className="shrink-0 px-3 pb-2 text-xs text-red-400">{upErr ?? error}</p>
      )}
      {busy && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-white">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading…
        </div>
      )}
      <button
        onClick={() => refresh()}
        className="absolute bottom-2 right-3 text-[11px] text-neutral-500 hover:text-neutral-300"
      >
        Refresh
      </button>
    </div>
  );
}

function MediaCard({ item, onDelete }: { item: MediaItem; onDelete: (i: MediaItem) => void }) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-white/10 bg-black/30">
      <div className="flex h-28 items-center justify-center bg-black/40">
        {item.kind === 'image' ? (
          <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
        ) : item.kind === 'video' ? (
          <Play size={26} className="text-neutral-400" />
        ) : item.kind === 'audio' ? (
          <Music size={26} className="text-neutral-400" />
        ) : (
          <FileText size={26} className="text-neutral-400" />
        )}
      </div>
      <div className="p-2">
        <p className="truncate text-xs font-medium text-neutral-200">{item.name}</p>
        <p className="text-[10px] text-neutral-500">{(item.size / 1024).toFixed(0)} KB</p>
      </div>
      <div className="absolute right-1 top-1 flex gap-1 opacity-0 transition group-hover:opacity-100">
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="rounded bg-black/70 p-1 text-neutral-200 hover:text-white"
          title="Open"
        >
          <Play size={11} />
        </a>
        <button
          onClick={() => onDelete(item)}
          className="rounded bg-black/70 p-1 text-neutral-200 hover:text-red-400"
          title="Delete"
        >
          <Trash2 size={11} />
        </button>
      </div>
      {item.kind === 'video' && (
        <video src={item.url} controls className="absolute inset-0 h-full w-full bg-black object-contain opacity-0 transition hover:opacity-100" />
      )}
    </div>
  );
}
