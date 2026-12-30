import { useCallback, useEffect, useRef, useState } from 'react';

// Shared touch d-pad for the games that need direction input.
function DPad({ onDir }: { onDir: (d: 'up' | 'down' | 'left' | 'right') => void }) {
  const btn =
    'flex h-12 w-12 items-center justify-center rounded-lg bg-white/10 text-white active:bg-white/30 select-none touch-none';
  return (
    <div className="grid grid-cols-3 gap-1 sm:hidden" style={{ touchAction: 'none' }}>
      <span />
      <button className={btn} onTouchStart={(e) => { e.preventDefault(); onDir('up'); }} onPointerDown={() => onDir('up')}>▲</button>
      <span />
      <button className={btn} onTouchStart={(e) => { e.preventDefault(); onDir('left'); }} onPointerDown={() => onDir('left')}>◀</button>
      <span />
      <button className={btn} onTouchStart={(e) => { e.preventDefault(); onDir('right'); }} onPointerDown={() => onDir('right')}>▶</button>
      <span />
      <button className={btn} onTouchStart={(e) => { e.preventDefault(); onDir('down'); }} onPointerDown={() => onDir('down')}>▼</button>
      <span />
    </div>
  );
}

export function Snake({ onScore }: { onScore: (g: string, s: number) => Promise<void> }) {
  const N = 17;
  const [snake, setSnake] = useState<number[]>([187, 186, 185]);
  const [food, setFood] = useState(120);
  const [dir, setDir] = useState(1);
  const [alive, setAlive] = useState(true);
  const [running, setRunning] = useState(false);
  const score = snake.length - 3;
  const submitted = useRef(0);

  useEffect(() => {
    if (!running || !alive) return;
    const t = setInterval(() => {
      setSnake((s) => {
        const head = s[0];
        const r = Math.floor(head / N), c = head % N;
        const d = dir;
        const nc = c + (d === 1 ? 1 : d === -1 ? -1 : 0);
        const nr = r + (d === N ? 1 : d === -N ? -1 : 0);
        if (nc < 0 || nc >= N || nr < 0 || nr >= N) {
          setAlive(false);
          return s;
        }
        const next = nr * N + nc;
        if (s.includes(next)) {
          setAlive(false);
          return s;
        }
        const grew = next === food;
        const ns = [next, ...s];
        if (!grew) ns.pop();
        else {
          let f = Math.floor(Math.random() * N * N);
          while (ns.includes(f)) f = Math.floor(Math.random() * N * N);
          setFood(f);
        }
        return ns;
      });
    }, 140);
    return () => clearInterval(t);
  }, [running, alive, dir, food]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const map: Record<string, number> = {
        ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1,
      };
      if (e.key in map) {
        e.preventDefault();
        const nd = map[e.key];
        if (nd !== -dir || snake.length === 1) setDir(nd);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dir, snake.length]);

  useEffect(() => {
    if (!alive && score > 0 && submitted.current !== score) {
      submitted.current = score;
      onScore('snake', score);
    }
  }, [alive, score, onScore]);

  const restart = () => {
    setSnake([187, 186, 185]);
    setFood(120);
    setDir(1);
    setAlive(true);
    setRunning(true);
  };

  const turn = (d: 'up' | 'down' | 'left' | 'right') => {
    const nd = d === 'up' ? -N : d === 'down' ? N : d === 'left' ? -1 : 1;
    setDir((cur) => (nd !== -cur ? nd : cur));
    setRunning(true);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-72 max-w-full px-2 text-xs text-neutral-300">
        <span>Score: {score}</span>
        {!running && !alive && (
          <button onClick={restart} className="rounded bg-emerald-400 px-3 py-1 font-semibold text-emerald-950 hover:bg-emerald-300">
            Play again
          </button>
        )}
        {!running && alive && (
          <button onClick={() => setRunning(true)} className="rounded bg-emerald-400 px-3 py-1 font-semibold text-emerald-950 hover:bg-emerald-300">
            Start
          </button>
        )}
        {running && alive && (
          <button onClick={() => setRunning(false)} className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">
            Pause
          </button>
        )}
      </div>
      <div
        className="grid rounded-lg bg-black/50 p-1 ring-1 ring-white/10 max-sm:w-full max-sm:max-w-72"
        style={{ gridTemplateColumns: `repeat(${N}, 1fr)`, touchAction: 'none' }}
      >
        {Array.from({ length: N * N }, (_, i) => (
          <div
            key={i}
            className={`aspect-square rounded-[2px] max-sm:h-auto ${
              snake[0] === i
                ? 'bg-emerald-300'
                : snake.includes(i)
                  ? 'bg-emerald-500'
                  : food === i
                    ? 'bg-red-400 rounded-full'
                    : ''
            }`}
          />
        ))}
      </div>
      {!alive && <p className="text-xs text-red-400">Game over — score {score}</p>}
      <DPad onDir={turn} />
      <p className="hidden text-[11px] text-neutral-500 sm:block">Arrow keys to steer.</p>
    </div>
  );
}

export function Board2048({ onScore }: { onScore: (g: string, s: number) => Promise<void> }) {
  const N = 4;
  const [board, setBoard] = useState<number[]>(() => spawn(spawn(Array(16).fill(0))));
  const [best, setBest] = useState(0);
  const score = board.reduce((a, b) => a + b, 0);
  const submitted = useRef(false);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      setBoard((prev) => {
        const rows: number[][] = [];
        for (let i = 0; i < N; i++) {
          let line: number[] = [];
          for (let j = 0; j < N; j++) {
            const idx =
              dir === 'left' ? i * N + j
              : dir === 'right' ? i * N + (N - 1 - j)
              : dir === 'up' ? j * N + i
              : (N - 1 - j) * N + i;
            line.push(prev[idx]);
          }
          const merged = line.filter((v) => v !== 0);
          for (let j = 0; j < merged.length - 1; j++) {
            if (merged[j] === merged[j + 1]) {
              merged[j] *= 2;
              merged.splice(j + 1, 1);
            }
          }
          while (merged.length < N) merged.push(0);
          rows.push(merged);
        }
        const next = Array(16).fill(0);
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            const idx =
              dir === 'left' ? i * N + j
              : dir === 'right' ? i * N + (N - 1 - j)
              : dir === 'up' ? j * N + i
              : (N - 1 - j) * N + i;
            next[idx] = rows[i][j];
          }
        }
        if (next.every((v, i) => v === prev[i])) return prev;
        return spawn(next);
      });
    },
    []
  );

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const map: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      };
      if (e.key in map) {
        e.preventDefault();
        move(map[e.key]);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [move]);

  // Swipe support
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  };

  useEffect(() => {
    if (score > best) setBest(score);
    if (score >= 2048 && !submitted.current) {
      submitted.current = true;
      onScore('2048', score);
    }
  }, [score, best, onScore]);

  const stuck = board.every(
    (v, i) =>
      v !== 0 ||
      (i % N > 0 && board[i - 1] === 0) ||
      (i % N < N - 1 && board[i + 1] === 0) ||
      (i >= N && board[i - N] === 0) ||
      (i < 16 - N && board[i + N] === 0)
  );

  const TINT: Record<number, string> = {
    2: 'bg-neutral-200 text-neutral-900',
    4: 'bg-amber-100 text-neutral-900',
    8: 'bg-orange-300 text-neutral-900',
    16: 'bg-orange-400 text-white',
    32: 'bg-red-400 text-white',
    64: 'bg-red-500 text-white',
    128: 'bg-yellow-300 text-neutral-900',
    256: 'bg-yellow-400 text-neutral-900',
    512: 'bg-amber-400 text-neutral-900',
    1024: 'bg-emerald-400 text-white',
    2048: 'bg-emerald-500 text-white',
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-[260px] max-w-full items-center justify-between text-xs text-neutral-300">
        <span>Score: {score}</span>
        <button
          onClick={() => {
            setBoard(spawn(spawn(Array(16).fill(0))));
            submitted.current = false;
          }}
          className="rounded bg-white/10 px-3 py-1 hover:bg-white/20"
        >
          New game
        </button>
      </div>
      <div
        className="grid rounded-lg bg-black/50 p-1.5 gap-1.5"
        style={{ gridTemplateColumns: `repeat(${N}, 60px)`, touchAction: 'none' }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {board.map((v, i) => (
          <div
            key={i}
            className={`flex h-[60px] w-[60px] items-center justify-center rounded font-bold transition-all ${
              v === 0 ? 'bg-white/5' : TINT[v] ?? 'bg-violet-400 text-white'
            } ${v > 999 ? 'text-sm' : 'text-lg'}`}
          >
            {v || ''}
          </div>
        ))}
      </div>
      {stuck && <p className="text-xs text-amber-400">No moves left — score {score}</p>}
      <DPad onDir={move} />
      <p className="hidden text-[11px] text-neutral-500 sm:block">Arrow keys or swipe to slide tiles.</p>
    </div>
  );
}

function spawn(b: number[]): number[] {
  const empty = b.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return b;
  const p = empty[Math.floor(Math.random() * empty.length)];
  const n = [...b];
  n[p] = Math.random() < 0.9 ? 2 : 4;
  return n;
}
