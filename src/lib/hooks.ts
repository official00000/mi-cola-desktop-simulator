import { useEffect, useRef, useState } from 'react';
import { supabase, type MediaItem } from './supabase';

export function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export type Online = 'online' | 'offline';

export function useOnline(): Online {
  const [online, setOnline] = useState<Online>(navigator.onLine ? 'online' : 'offline');
  useEffect(() => {
    const on = () => setOnline('online');
    const off = () => setOnline('offline');
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function useBattery() {
  const [battery, setBattery] = useState<{ level: number; charging: boolean }>({
    level: 0.82,
    charging: false,
  });
  useEffect(() => {
    type BatteryLike = {
      level: number;
      charging: boolean;
      addEventListener: (t: string, cb: () => void) => void;
      removeEventListener: (t: string, cb: () => void) => void;
    };
    let nav: BatteryLike | undefined;
    const on = () => {
      if (!nav) return;
      setBattery({ level: nav.level, charging: nav.charging });
    };
    const getBattery = (navigator as unknown as { getBattery?: () => Promise<BatteryLike> }).getBattery;
    if (!getBattery) return;
    getBattery
      .call(navigator)
      .then((b) => {
        nav = b;
        on();
        b.addEventListener('levelchange', on);
        b.addEventListener('chargingchange', on);
      })
      .catch(() => {});
  }, []);
  return battery;
}

export function useMedia() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(0);

  const refresh = async () => {
    const id = ++loadRef.current;
    const { data, error } = await supabase
      .from('media_items')
      .select('*')
      .order('created_at', { ascending: false });
    if (id !== loadRef.current) return;
    if (error) {
      setError(error.message);
      setItems([]);
    } else {
      setError(null);
      setItems((data ?? []) as MediaItem[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const upload = async (file: File, source: MediaItem['source'] = 'upload') => {
    const kind: MediaItem['kind'] = file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
          ? 'audio'
          : 'file';
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${Date.now()}-${safe}`;
    const { error: upErr } = await supabase.storage.from('media').upload(path, file);
    if (upErr) throw upErr;
    const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);
    const { error: insErr } = await supabase.from('media_items').insert({
      name: file.name,
      kind,
      source,
      url: urlData.publicUrl,
      storage_path: path,
      size: file.size,
    });
    if (insErr) throw insErr;
    await refresh();
  };

  const remove = async (item: MediaItem) => {
    if (item.storage_path) {
      await supabase.storage.from('media').remove([item.storage_path]);
    }
    await supabase.from('media_items').delete().eq('id', item.id);
    await refresh();
  };

  return { items, loading, error, refresh, upload, remove };
}
