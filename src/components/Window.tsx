import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Square, X } from 'lucide-react';
import { useSettings } from '../lib/settings';

export function Window({
  title,
  icon,
  onClose,
  onFocus,
  zIndex,
  children,
  initial,
  noPad = false,
}: {
  title: string;
  icon: ReactNode;
  onClose: () => void;
  onFocus: () => void;
  zIndex: number;
  children: ReactNode;
  initial?: { x: number; y: number; w: number; h: number };
  noPad?: boolean;
}) {
  const [pos, setPos] = useState({ x: initial?.x ?? 80, y: initial?.y ?? 60 });
  const [size, setSize] = useState({ w: initial?.w ?? 760, h: initial?.h ?? 500 });
  const [maximized, setMaximized] = useState(false);
  const { theme } = useSettings();
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const resize = useRef<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (drag.current) {
        setPos({
          x: Math.max(0, e.clientX - drag.current.dx),
          y: Math.max(0, e.clientY - drag.current.dy),
        });
      } else if (resize.current) {
        setSize({
          w: Math.max(360, resize.current.w + (e.clientX - resize.current.x)),
          h: Math.max(240, resize.current.h + (e.clientY - resize.current.y)),
        });
      }
    };
    const up = () => {
      drag.current = null;
      resize.current = null;
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const style = maximized
    ? { left: 0, top: 0, width: '100%', height: '100%', zIndex }
    : { left: pos.x, top: pos.y, width: size.w, height: size.h, zIndex };

  return (
    <div
      style={style}
      onMouseDown={onFocus}
      className={`absolute flex flex-col overflow-hidden rounded-xl border shadow-2xl backdrop-blur-xl ${
        theme === 'light'
          ? 'border-black/10 bg-white/95 shadow-black/20'
          : 'border-white/10 bg-neutral-900/95 shadow-black/60'
      }`}
    >
      <div
        onMouseDown={(e) => {
          if (maximized) return;
          drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        }}
        onDoubleClick={() => setMaximized((m) => !m)}
        className={`flex h-10 shrink-0 cursor-grab items-center gap-2 border-b px-3 ${
          theme === 'light' ? 'border-black/10 bg-black/5' : 'border-white/10 bg-white/5'
        }`}
      >
        <div className="flex gap-1.5" onMouseDown={(e) => e.stopPropagation()}>
          <button
            onClick={onClose}
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 hover:brightness-110"
            title="Close"
          >
            <X size={9} className="text-red-900 opacity-0 group-hover:opacity-100" strokeWidth={3} />
          </button>
          <button
            onClick={() => setMaximized((m) => !m)}
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 hover:brightness-110"
            title="Maximize"
          >
            <Square size={7} className="text-amber-900 opacity-0 group-hover:opacity-100" strokeWidth={3} />
          </button>
          <button
            onClick={onClose}
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-400 hover:brightness-110"
            title="Minimize"
          >
            <Minus size={9} className="text-emerald-900 opacity-0 group-hover:opacity-100" strokeWidth={3} />
          </button>
        </div>
        <div className={`flex items-center gap-2 text-xs font-medium ${theme === 'light' ? 'text-neutral-700' : 'text-neutral-300'}`}>
          {icon}
          {title}
        </div>
      </div>
      <div className={`relative flex-1 overflow-auto ${noPad ? '' : 'p-4'}`}>{children}</div>
      {!maximized && (
        <div
          onMouseDown={(e) => {
            e.stopPropagation();
            resize.current = { x: e.clientX, y: e.clientY, w: size.w, h: size.h };
          }}
          className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize"
        />
      )}
    </div>
  );
}
