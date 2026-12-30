import { useEffect, useRef, useState } from 'react';
import { Brush, Eraser, Trash2, Download, WifiOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Notice } from './NotesApp';

const COLORS = ['#111827', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
const SIZES = [2, 5, 10, 18];

export function DrawingApp({ offline }: { offline: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(COLORS[5]);
  const [size, setSize] = useState(5);
  const [erasing, setErasing] = useState(false);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = c.offsetWidth * 2;
    c.height = c.offsetHeight * 2;
    const ctx = c.getContext('2d')!;
    ctx.scale(2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.offsetWidth, c.offsetHeight);
  }, []);

  const pos = (e: React.MouseEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const stroke = (e: React.MouseEvent) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const p = pos(e);
    ctx.strokeStyle = erasing ? '#ffffff' : color;
    ctx.lineWidth = erasing ? size * 3 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const clear = () => {
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
  };

  const save = async () => {
    const c = canvasRef.current!;
    const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], `drawing-${Date.now()}.png`, { type: 'image/png' });
    const path = `drawings/${Date.now()}-drawing.png`;
    const { error: upErr } = await supabase.storage.from('media').upload(path, file);
    if (upErr) return alert('Could not save: ' + upErr.message);
    const { data } = supabase.storage.from('media').getPublicUrl(path);
    const { error: insErr } = await supabase.from('media_items').insert({
      name: file.name,
      kind: 'image',
      source: 'drawing',
      url: data.publicUrl,
      storage_path: path,
      size: file.size,
    });
    if (insErr) alert('Saved to storage but not to library: ' + insErr.message);
    else alert('Drawing saved to your media library.');
  };

  if (offline) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <WifiOff size={30} className="text-red-400" />
        <p className="max-w-xs text-sm text-neutral-300">
          Saving drawings needs a connection. Sketches you make now can be saved once you are back online.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-white/10 p-2">
        <div className="flex gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setColor(c);
                setErasing(false);
              }}
              style={{ background: c }}
              className={`h-6 w-6 rounded-full border ${color === c && !erasing ? 'border-white ring-2 ring-white/50' : 'border-white/20'}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-1">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              className={`flex h-7 w-7 items-center justify-center rounded ${size === s ? 'bg-white/20' : 'hover:bg-white/10'}`}
            >
              <span className="rounded-full bg-white" style={{ width: s + 2, height: s + 2 }} />
            </button>
          ))}
        </div>
        <button
          onClick={() => setErasing((e) => !e)}
          className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${erasing ? 'bg-white/20 text-white' : 'text-neutral-400 hover:bg-white/10'}`}
        >
          <Eraser size={13} /> Erase
        </button>
        <button onClick={clear} className="flex items-center gap-1 rounded px-2 py-1 text-xs text-neutral-400 hover:bg-white/10">
          <Trash2 size={13} /> Clear
        </button>
        <button
          onClick={save}
          className="ml-auto flex items-center gap-1 rounded-lg bg-rose-400 px-3 py-1 text-xs font-semibold text-rose-950 hover:bg-rose-300"
        >
          <Download size={13} /> Save
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => {
          drawing.current = true;
          last.current = pos(e);
          stroke(e);
        }}
        onMouseMove={stroke}
        onMouseUp={() => {
          drawing.current = false;
          last.current = null;
        }}
        onMouseLeave={() => {
          drawing.current = false;
          last.current = null;
        }}
        className="flex-1 cursor-crosshair bg-white"
      />
    </div>
  );
}
