import type { LucideIcon } from 'lucide-react';
import {
  StickyNote, Image, FolderOpen, HardDrive, Brush, CloudSun, Globe, Gamepad2,
  Calculator, TerminalSquare, Settings, Music, Activity,
} from 'lucide-react';

export type AppId =
  | 'notes'
  | 'media'
  | 'photos'
  | 'drive'
  | 'drawing'
  | 'weather'
  | 'browser'
  | 'games'
  | 'calculator'
  | 'terminal'
  | 'settings'
  | 'music'
  | 'tasks';

export interface AppDef {
  id: AppId;
  name: string;
  icon: LucideIcon;
  color: string;
}

export const APPS: AppDef[] = [
  { id: 'notes', name: 'Notes', icon: StickyNote, color: 'from-amber-300 to-amber-500' },
  { id: 'media', name: 'Files', icon: FolderOpen, color: 'from-sky-300 to-blue-500' },
  { id: 'photos', name: 'Photos', icon: Image, color: 'from-fuchsia-300 to-pink-500' },
  { id: 'drive', name: 'Google Drive', icon: HardDrive, color: 'from-emerald-300 to-green-500' },
  { id: 'drawing', name: 'Draw', icon: Brush, color: 'from-rose-300 to-red-500' },
  { id: 'weather', name: 'Weather', icon: CloudSun, color: 'from-cyan-300 to-sky-500' },
  { id: 'browser', name: 'Browser', icon: Globe, color: 'from-blue-300 to-indigo-500' },
  { id: 'games', name: 'Games', icon: Gamepad2, color: 'from-violet-300 to-purple-500' },
  { id: 'calculator', name: 'Calculator', icon: Calculator, color: 'from-slate-300 to-slate-500' },
  { id: 'terminal', name: 'Terminal', icon: TerminalSquare, color: 'from-neutral-400 to-neutral-600' },
  { id: 'settings', name: 'Settings', icon: Settings, color: 'from-zinc-300 to-zinc-500' },
  { id: 'music', name: 'Music', icon: Music, color: 'from-teal-300 to-teal-500' },
  { id: 'tasks', name: 'Task Manager', icon: Activity, color: 'from-orange-300 to-orange-500' },
];

export const appById = (id: AppId): AppDef => APPS.find((a) => a.id === id)!;
