import { useCallback, useEffect, useRef, useState } from 'react';
import { Trophy, ArrowLeft } from 'lucide-react';
import { Snake, Board2048 } from './Games';
import { supabase } from '../lib/supabase';
import { playSfx } from '../lib/settings';

type Game = 'snake' | '2048' | 'mines';

const GAMES: { id: Game; name: string; desc: string; emoji: string }[] = [
  { id: 'snake', name: 'Snake', desc: 'The classic — arrows or swipe to steer, eat, grow, survive.', emoji: '🐍' },
  { id: '2048', name: '2048', desc: 'Slide the tiles, merge the numbers, chase that elusive 2048 tile.', emoji: '🔢' },
  { id: 'mines', name: 'Minesweeper', desc: 'Uncover every safe square. One wrong tap and… boom.', emoji: '💣' },
];

export function GamesApp() {
  const [game, setGame] = useState<Game | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const [scores, setScores] = useState<{ game: string; score: number; created_at: string }[]>([]);
  const [view, setView] = useState<'menu' | 'scores'>('menu');

  const loadBest = useCallback(() => {
    supabase.from('game_scores').select('game, score, created_at').order('score', { ascending: false }).limit(100).then(({ data }) => {
      const rows = (data ?? []) as { game: string; score: number; created_at: string }[];
      const m: Record<string, number> = {};
      for (const r of rows) {
        if (!(r.game in m) || r.score > m[r.game]) m[r.game] = r.score;
      }
      setBest(m);
      setScores(rows);
    });
  }, []);

  useEffect(loadBest, [loadBest]);

  const submit = async (g: string, score: number) => {
    const isRecord = score > (best[g] ?? -1);
    if (isRecord) {
      setBest((b) => ({ ...b, [g]: score }));
      playSfx('success');
    } else {
      playSfx(score > 0 ? 'notify' : 'error');
    }
    await supabase.from('game_scores').insert({ game: g, score });
    loadBest();
  };

  if (view === 'scores' && !game) {
    return (
      <div className="flex h-full flex-col p-4 text-sm">
        <div className="mb-3 flex items-center gap-2">
          <button
            onClick={() => setView('menu')}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-neutral-200 hover:bg-white/20"
          >
            <ArrowLeft size={12} /> All games
          </button>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <Trophy size={15} className="text-amber-400" /> High scores
          </p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto">
          {GAMES.map((g) => {
            const top = scores.filter((s) => s.game === g.id).slice(0, 5);
            return (
              <div key={g.id}>
                <p className="mb-1.5 text-xs font-semibold text-neutral-300">
                  {g.emoji} {g.name}
                </p>
                {top.length === 0 ? (
                  <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-neutral-500">No scores yet — go set one!</p>
                ) : (
                  <div className="space-y-1">
                    {top.map((s, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-1.5 text-xs">
                        <span className={i === 0 ? 'font-bold text-amber-400' : 'text-neutral-400'}>#{i + 1}</span>
                        <span className="font-semibold tabular-nums text-white">{s.score}</span>
                        <span className="text-[10px] text-neutral-500">
                          {new Date(s.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="relative grid h-full grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-3">
        {GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => {
              playSfx('open');
              setGame(g.id);
            }}
            className="group flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-5 text-center transition hover:border-white/30 hover:bg-white/10"
          >
            <span className="text-3xl">{g.emoji}</span>
            <span className="text-sm font-semibold text-white">{g.name}</span>
            <span className="text-xs text-neutral-400">{g.desc}</span>
            <span className="mt-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-neutral-300">
              Best: {best[g.id] ?? 0}
            </span>
          </button>
        ))}
        <button
          onClick={() => setView('scores')}
          className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-amber-400/90 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-300"
        >
          <Trophy size={13} /> High scores
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-2">
        <button
          onClick={() => setGame(null)}
          className="rounded-lg bg-white/10 px-3 py-1 text-xs text-neutral-200 hover:bg-white/20"
        >
          All games
        </button>
        <p className="text-xs text-neutral-400">Best: {best[game] ?? 0}</p>
        <button
          onClick={() => {
            setGame(null);
            setView('scores');
          }}
          className="ml-auto flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-amber-300 hover:bg-white/20"
        >
          <Trophy size={12} /> Scores
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto p-3">
        {game === 'snake' && <Snake onScore={submit} />}
        {game === '2048' && <Board2048 onScore={submit} />}
        {game === 'mines' && <Minesweeper onScore={submit} />}
      </div>
    </div>
  );
}

export function Minesweeper({ onScore }: { onScore: (g: string, s: number) => Promise<void> }) {
  const W = 9, H = 9, MINES = 10;
  const [grid, setGrid] = useState<{ mine: boolean; open: boolean; flag: boolean; n: number }[]>(() =>
    Array.from({ length: W * H }, () => ({ mine: false, open: false, flag: false, n: 0 }))
  );
  const [state, setState] = useState<'idle' | 'play' | 'won' | 'lost'>('idle');
  const [flags, setFlags] = useState(0);
  const submitted = useRef(false);

  const reset = () => {
    setGrid(Array.from({ length: W * H }, () => ({ mine: false, open: false, flag: false, n: 0 })));
    setState('idle');
    setFlags(0);
    submitted.current = false;
  };

  const idx = (r: number, c: number) => r * W + c;

  const neighbors = (i: number) => {
    const r = Math.floor(i / W), c = i % W;
    const out: number[] = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < H && nc >= 0 && nc < W) out.push(idx(nr, nc));
      }
    return out;
  };

  const plant = (g: typeof grid, safe: number) => {
    const banned = new Set([safe, ...neighbors(safe)]);
    let placed = 0;
    while (placed < MINES) {
      const p = Math.floor(Math.random() * W * H);
      if (g[p].mine || banned.has(p)) continue;
      g[p].mine = true;
      placed++;
    }
    for (let i = 0; i < W * H; i++) {
      g[i].n = neighbors(i).filter((j) => g[j].mine).length;
    }
  };

  const open = (i: number) => {
    if (state === 'won' || state === 'lost' || grid[i].flag) return;
    const g = grid.map((c) => ({ ...c }));
    if (state === 'idle') plant(g, i);
    if (g[i].mine) {
      g.forEach((c) => (c.open = c.open || c.mine));
      setGrid(g);
      setState('lost');
      return;
    }
    const stack = [i];
    while (stack.length) {
      const j = stack.pop()!;
      if (g[j].open || g[j].flag) continue;
      g[j].open = true;
      if (g[j].n === 0) for (const k of neighbors(j)) if (!g[k].mine && !g[k].open) stack.push(k);
    }
    const safeLeft = g.filter((c) => !c.mine && !c.open).length;
    setGrid(g);
    if (safeLeft === 0) {
      setState('won');
      if (!submitted.current) {
        submitted.current = true;
        onScore('mines', 100);
      }
    } else {
      setState('play');
    }
  };

  const flag = (i: number) => {
    if (state === 'won' || state === 'lost') return;
    setGrid((g) =>
      g.map((c, j) => (j === i && !c.open ? { ...c, flag: !c.flag } : c))
    );
    setFlags((f) => f + (grid[i].flag ? -1 : 1));
  };

  const lost = state === 'lost';
  const [flagMode, setFlagMode] = useState(false);
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);

  const startPress = (i: number) => {
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      flag(i);
    }, 400);
  };
  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const tap = (i: number) => {
    if (flagMode) {
      flag(i);
      return;
    }
    open(i);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3 text-xs text-neutral-300">
        <span>💣 {MINES - flags}</span>
        <button
          onClick={() => setFlagMode((f) => !f)}
          className={`rounded px-3 py-1 font-semibold ${flagMode ? 'bg-red-400 text-red-950' : 'bg-white/10 hover:bg-white/20'}`}
          title="In flag mode, tapping plants a flag instead of digging"
        >
          🚩 {flagMode ? 'Flagging' : 'Digging'}
        </button>
        {state === 'won' && <span className="font-semibold text-emerald-400">You win!</span>}
        {lost && (
          <button onClick={reset} className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">
            Play again
          </button>
        )}
        {state !== 'lost' && state !== 'won' && (
          <button onClick={reset} className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">
            Reset
          </button>
        )}
      </div>
      <div
        className="grid gap-0.5 max-sm:w-full max-sm:max-w-80"
        style={{ gridTemplateColumns: `repeat(${W}, 1fr)`, touchAction: 'manipulation' }}
      >
        {grid.map((cell, i) => (
          <button
            key={i}
            onClick={() => {
              if (longPressed.current) {
                longPressed.current = false;
                return;
              }
              tap(i);
            }}
            onTouchStart={() => startPress(i)}
            onTouchEnd={cancelPress}
            onTouchMove={cancelPress}
            onContextMenu={(e) => {
              e.preventDefault();
              flag(i);
            }}
            className={`flex aspect-square w-full items-center justify-center rounded text-xs font-bold sm:h-[30px] sm:w-[30px] ${
              cell.open
                ? cell.mine
                  ? 'bg-red-500/70 text-white'
                  : 'bg-neutral-700/60 text-neutral-100'
                : 'bg-neutral-500/70 active:bg-neutral-400/70'
            } ${cell.n > 0 && cell.open && !cell.mine ? 'text-sky-300' : ''}`}
          >
            {cell.open ? (cell.mine ? '💥' : cell.n > 0 ? cell.n : '') : cell.flag ? '🚩' : ''}
          </button>
        ))}
      </div>
      <p className="max-w-64 text-center text-[11px] text-neutral-500 sm:max-w-none">
        Long-press to flag, or use the 🚩 toggle. Right-click works on desktop too.
      </p>
    </div>
  );
}
