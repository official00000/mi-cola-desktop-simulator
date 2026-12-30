import { useEffect, useRef, useState } from 'react';
import { Check, Bluetooth, Wifi, Info, Monitor, Upload, Loader2, Sun, Moon, Volume2, VolumeX } from 'lucide-react';
import { WALLPAPERS, setSetting, useSettings, uploadWallpaper, getCustomWallpaper, playSfx } from '../lib/settings';
import { APPS } from '../lib/apps';
import { supabase } from '../lib/supabase';

export function SettingsApp({ offline }: { offline: boolean }) {
  const settings = useSettings();
  const [counts, setCounts] = useState<{ notes: number; media: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const [custom, setCustom] = useState<string | null>(getCustomWallpaper());
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUpErr(null);
    try {
      const url = await uploadWallpaper(file);
      setCustom(url);
      setSetting('wallpaper', 'custom');
    } catch (e) {
      setUpErr(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    (async () => {
      const [n, m] = await Promise.all([
        supabase.from('notes').select('id', { count: 'exact', head: true }),
        supabase.from('media_items').select('id', { count: 'exact', head: true }),
      ]);
      setCounts({ notes: n.count ?? 0, media: m.count ?? 0 });
    })();
  }, []);

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4 text-sm">
      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">Appearance & sound</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSetting('theme', 'dark')}
            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
              settings.theme === 'dark' ? 'bg-sky-500/20 text-white ring-1 ring-sky-400' : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            {settings.theme === 'dark' ? <Check size={14} /> : <Moon size={14} />} Dark
          </button>
          <button
            onClick={() => setSetting('theme', 'light')}
            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
              settings.theme === 'light' ? 'bg-sky-500/20 text-white ring-1 ring-sky-400' : 'bg-white/5 text-neutral-300 hover:bg-white/10'
            }`}
          >
            {settings.theme === 'light' ? <Check size={14} /> : <Sun size={14} />} Light
          </button>
        </div>
        <div className="mt-2">
          <Toggle
            icon={settings.sounds ? <Volume2 size={15} /> : <VolumeX size={15} />}
            label="Sound effects"
            desc="Clicks, game scores and notifications"
            checked={settings.sounds}
            onChange={(v) => setSetting('sounds', v)}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          <Monitor size={13} /> Wallpaper
        </h2>
        <div className="grid grid-cols-5 gap-2">
          {WALLPAPERS.map((w) => (
            <button
              key={w.id}
              onClick={() => setSetting('wallpaper', w.id)}
              className={`group relative h-16 overflow-hidden rounded-lg ring-offset-2 ring-offset-neutral-900 ${
                settings.wallpaper === w.id ? 'ring-2 ring-sky-400' : 'ring-1 ring-white/15 hover:ring-white/40'
              }`}
              style={{ background: w.css }}
            >
              {settings.wallpaper === w.id && (
                <Check size={16} className="absolute right-1.5 top-1.5 rounded-full bg-sky-400 p-0.5 text-neutral-950" />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-black/50 py-0.5 text-[10px] text-white">{w.name}</span>
            </button>
          ))}
          <button
            onClick={() => (settings.wallpaper === 'custom' && custom ? setSetting('wallpaper', 'aurora') : fileRef.current?.click())}
            className={`relative h-16 overflow-hidden rounded-lg ring-offset-2 ring-offset-neutral-900 ${
              settings.wallpaper === 'custom' ? 'ring-2 ring-sky-400' : 'ring-1 ring-white/15 hover:ring-white/40'
            }`}
            title="Upload your own image"
          >
            {custom ? (
              <img src={custom} alt="Custom wallpaper" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-1 bg-white/5 text-neutral-400">
                {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                <span className="text-[10px]">Upload</span>
              </span>
            )}
            {settings.wallpaper === 'custom' && (
              <Check size={16} className="absolute right-1.5 top-1.5 rounded-full bg-sky-400 p-0.5 text-neutral-950" />
            )}
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        {upErr && <p className="mt-2 text-xs text-red-400">{upErr}</p>}
      </section>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">Connections</h2>
        <div className="space-y-2">
          <Toggle
            icon={<Wifi size={15} />}
            label="Wi-Fi"
            desc={offline ? 'No internet connection detected' : 'Connected to the internet'}
            checked={settings.wifi}
            onChange={(v) => setSetting('wifi', v)}
          />
          <Toggle
            icon={<Bluetooth size={15} />}
            label="Bluetooth"
            desc="Discoverable as “Simulator Desktop”"
            checked={settings.bluetooth}
            onChange={(v) => setSetting('bluetooth', v)}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          <Info size={13} /> About
        </h2>
        <div className="space-y-1 rounded-lg bg-white/5 p-3 text-xs text-neutral-300">
          <p className="text-sm font-semibold text-white">SimulatorOS</p>
          <p>Version 1.2 · Web edition</p>
          <p>{APPS.length} apps installed</p>
          {counts && (
            <p>
              Cloud library: {counts.notes} note{counts.notes === 1 ? '' : 's'}, {counts.media} media item
              {counts.media === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Toggle({
  icon,
  label,
  desc,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
      <span className={checked ? 'text-sky-400' : 'text-neutral-500'}>{icon}</span>
      <div className="flex-1">
        <p className="text-sm text-white">{label}</p>
        <p className="text-[11px] text-neutral-400">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-sky-500' : 'bg-white/20'}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`}
        />
      </button>
    </div>
  );
}
