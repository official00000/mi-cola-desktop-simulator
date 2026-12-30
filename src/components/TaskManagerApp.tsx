import { useEffect, useRef, useState } from 'react';
import { Activity, X, Cpu } from 'lucide-react';
import { appById, type AppId } from '../lib/apps';

interface Row {
  key: string;
  name: string;
  icon: AppId | 'system';
  cpu: number;
  mem: number;
  killable: boolean;
}

const SYSTEM: Row[] = [
  { key: 'sys-shell', name: 'Desktop Shell', icon: 'system', cpu: 0.4, mem: 96, killable: false },
  { key: 'sys-statusbar', name: 'Status Bar Service', icon: 'system', cpu: 0.1, mem: 24, killable: false },
  { key: 'sys-notifs', name: 'Notification Center', icon: 'system', cpu: 0.1, mem: 18, killable: false },
];

function jitter(v: number, amt: number) {
  return Math.max(0, v + (Math.random() - 0.5) * amt);
}

export function TaskManagerApp({ openApps, onCloseApp }: { openApps: AppId[]; onCloseApp: (id: AppId) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [tick, setTick] = useState(0);
  const [history, setHistory] = useState<number[]>(Array(40).fill(8));
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const build = () => {
      const appRows: Row[] = openApps.map((id) => {
        const app = appById(id);
        return {
          key: `app-${id}`,
          name: app.name,
          icon: id,
          cpu: jitter(id === 'games' ? 6 : 2.2, 2),
          mem: jitter(80 + app.name.length * 9, 20),
          killable: true,
        };
      });
      const sys = SYSTEM.map((s) => ({ ...s, cpu: jitter(s.cpu, 0.3), mem: jitter(s.mem, 6) }));
      setRows([...sys, ...appRows]);
      const total = [...sys, ...appRows].reduce((a, r) => a + r.cpu, 0);
      setHistory((h) => [...h.slice(1), Math.min(100, total)]);
    };
    build();
    timer.current = window.setInterval(build, 1500);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [openApps, tick]);

  const totalCpu = history[history.length - 1];
  const totalMem = rows.reduce((a, r) => a + r.mem, 0);

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="grid shrink-0 grid-cols-2 gap-2 p-3">
        <div className="rounded-lg bg-white/5 p-3">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-neutral-400">
            <Cpu size={12} /> CPU
          </p>
          <p className="mt-1 text-2xl font-light tabular-nums text-white">{totalCpu.toFixed(1)}%</p>
          <div className="mt-2 flex h-10 items-end gap-px">
            {history.map((v, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-orange-400/70"
                style={{ height: `${Math.max(4, v)}%` }}
              />
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-white/5 p-3">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Memory</p>
          <p className="mt-1 text-2xl font-light tabular-nums text-white">{(totalMem / 1024).toFixed(2)} GB</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-orange-400 transition-all"
              style={{ width: `${Math.min(100, (totalMem / 4096) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-neutral-500">of 4 GB simulated</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 px-4 pb-1 text-[11px] uppercase tracking-wide text-neutral-400">
        <Activity size={12} /> Processes ({rows.length})
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-3">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase text-neutral-500">
            <tr>
              <th className="py-1.5 font-medium">Name</th>
              <th className="py-1.5 text-right font-medium">CPU</th>
              <th className="py-1.5 text-right font-medium">Memory</th>
              <th className="py-1.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-white/5 text-neutral-300">
                <td className="py-1.5">
                  {r.icon === 'system' ? (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-neutral-500" /> {r.name}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full bg-gradient-to-br ${appById(r.icon).color}`} /> {r.name}
                    </span>
                  )}
                </td>
                <td className="py-1.5 text-right tabular-nums">{r.cpu.toFixed(1)}%</td>
                <td className="py-1.5 text-right tabular-nums">{r.mem.toFixed(0)} MB</td>
                <td className="py-1.5 text-right">
                  {r.killable ? (
                    <button
                      onClick={() => onCloseApp(r.icon as AppId)}
                      className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] text-red-300 hover:bg-red-500/30"
                    >
                      <X size={10} className="inline" /> End task
                    </button>
                  ) : (
                    <span className="text-[10px] text-neutral-600">system</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
