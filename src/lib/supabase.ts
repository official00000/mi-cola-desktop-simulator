import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

export interface MediaItem {
  id: string;
  name: string;
  kind: 'image' | 'video' | 'audio' | 'file';
  source: 'upload' | 'drawing';
  url: string;
  storage_path: string | null;
  size: number;
  created_at: string;
}
