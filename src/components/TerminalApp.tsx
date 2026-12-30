import { useEffect, useRef, useState } from 'react';
import type { AppId } from '../lib/apps';
import { APPS } from '../lib/apps';

interface Line {
  kind: 'in' | 'out' | 'err';
  text: string;
}

const BANNER = [
  '  _____ _____  _  __      _  _____ ',
  ' |  ___/ _ \\ \\/ / \\ \\    / /|_   _|',
  ' | |__| | | \\  /   \\ \\/\\/ /   | |  ',
  ' |  _|| | | /  \\   \\  /\\  /    | |  ',
  ' |_|  \\_| /_/\\ \\   \\_/\\/_/     \\_/  ',
  ' type "help" for a list of commands',
];

export function TerminalApp({ openApp }: { openApp: (id: AppId) => void }) {
  const [lines, setLines] = useState<Line[]>(BANNER.map((text) => ({ kind: 'out' as const, text })));
  const [cwd, setCwd] = useState<string[]>(['home']);
  const [input, setInput] = useState('');
  const [fs, setFs] = useState<Record<string, string>>({
    '/home/readme.txt': 'Welcome to this desktop simulator. Type "help" to see what I can do.',
    '/home/secrets.txt': 'There are no secrets here. Nice try.',
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const prompt = `~/${cwd.join('/')}`;

  const run = (raw: string) => {
    const out: Line[] = [{ kind: 'in', text: `${prompt} $ ${raw}` }];
    const [cmd, ...args] = raw.trim().split(/\s+/);
    const pathOf = (p: string) => {
      if (!p) return '/' + cwd.join('/');
      if (p.startsWith('/')) return p;
      if (p === '..') return '/' + cwd.slice(0, -1).join('/');
      return '/' + [...cwd, p].join('/');
    };

    switch (cmd) {
      case '':
        break;
      case 'help':
        out.push(
          { kind: 'out', text: 'Commands:' },
          { kind: 'out', text: '  help          show this list' },
          { kind: 'out', text: '  ls            list files in this folder' },
          { kind: 'out', text: '  cd <dir>      change folder (cd .. to go up)' },
          { kind: 'out', text: '  pwd           print current folder' },
          { kind: 'out', text: '  cat <file>    show a file\'s contents' },
          { kind: 'out', text: '  echo <text>   print text' },
          { kind: 'out', text: '  touch <file>  create an empty file' },
          { kind: 'out', text: '  rm <file>     delete a file' },
          { kind: 'out', text: '  date          current date and time' },
          { kind: 'out', text: '  whoami        current user' },
          { kind: 'out', text: '  apps          list installed apps' },
          { kind: 'out', text: '  open <app>    launch an app (e.g. open notes)' },
          { kind: 'out', text: '  neofetch      system info' },
          { kind: 'out', text: '  clear         wipe the screen' },
        );
        break;
      case 'ls': {
        const prefix = pathOf(args[0] ?? '') + (pathOf(args[0] ?? '').endsWith('/') ? '' : '/');
        const entries = new Set<string>();
        for (const p of Object.keys(fs)) {
          if (p.startsWith(prefix)) {
            const rest = p.slice(prefix.length);
            entries.add(rest.includes('/') ? rest.split('/')[0] + '/' : rest);
          }
        }
        for (const seg of ['home', 'etc', 'var']) {
          if (('/' + cwd.join('/')) === '/' && seg.startsWith(args[0] ?? seg)) entries.add(seg + '/');
        }
        out.push({ kind: 'out', text: entries.size ? [...entries].sort().join('   ') : '(empty)' });
        break;
      }
      case 'cd': {
        const target = args[0] ?? 'home';
        if (target === '..') setCwd((c) => (c.length > 1 ? c.slice(0, -1) : c));
        else if (target === '/' ) setCwd([]);
        else setCwd((c) => [...c, target.replace(/\/$/, '')]);
        break;
      }
      case 'pwd':
        out.push({ kind: 'out', text: '/' + cwd.join('/') });
        break;
      case 'cat': {
        const p = pathOf(args[0] ?? '');
        const content = fs[p];
        if (content === undefined) out.push({ kind: 'err', text: `cat: ${args[0] ?? ''}: no such file` });
        else out.push({ kind: 'out', text: content });
        break;
      }
      case 'echo':
        out.push({ kind: 'out', text: args.join(' ') });
        break;
      case 'touch':
        if (!args[0]) out.push({ kind: 'err', text: 'touch: missing file name' });
        else setFs((f) => ({ ...f, [pathOf(args[0])]: '' }));
        break;
      case 'rm':
        if (!args[0] || fs[pathOf(args[0])] === undefined) out.push({ kind: 'err', text: `rm: cannot remove '${args[0] ?? ''}': no such file` });
        else setFs((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== pathOf(args[0]))));
        break;
      case 'date':
        out.push({ kind: 'out', text: new Date().toString() });
        break;
      case 'whoami':
        out.push({ kind: 'out', text: 'guest' });
        break;
      case 'apps':
        out.push({ kind: 'out', text: APPS.map((a) => a.id).join('   ') });
        break;
      case 'open': {
        const app = APPS.find((a) => a.id === args[0]);
        if (!app) out.push({ kind: 'err', text: `open: unknown app '${args[0] ?? ''}'. Try "apps" to list them.` });
        else {
          openApp(app.id);
          out.push({ kind: 'out', text: `Launching ${app.name}…` });
        }
        break;
      }
      case 'neofetch':
        out.push(
          { kind: 'out', text: 'guest@desktop-simulator' },
          { kind: 'out', text: '-----------------------' },
          { kind: 'out', text: 'OS: SimulatorOS (web)' },
          { kind: 'out', text: 'Shell: simsh 1.0' },
          { kind: 'out', text: `Apps: ${APPS.length} installed` },
          { kind: 'out', text: 'Resolution: your browser window' },
        );
        break;
      case 'clear':
        setLines([]);
        return;
      default:
        out.push({ kind: 'err', text: `${cmd}: command not found. Type "help".` });
    }
    setLines((l) => [...l, ...out]);
  };

  return (
    <div
      className="flex h-full flex-col bg-[#0c0c0c] font-mono text-xs"
      onClick={() => inputRef.current?.focus()}
    >
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 leading-relaxed">
        {lines.map((l, i) => (
          <pre
            key={i}
            className={`whitespace-pre-wrap ${l.kind === 'err' ? 'text-red-400' : l.kind === 'in' ? 'text-emerald-400' : 'text-neutral-200'}`}
          >
            {l.text}
          </pre>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
          setInput('');
        }}
        className="flex shrink-0 items-center gap-2 border-t border-white/10 px-3 py-2"
      >
        <span className="shrink-0 text-emerald-400">{prompt} $</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
          spellCheck={false}
          className="w-full bg-transparent text-neutral-100 outline-none"
        />
      </form>
    </div>
  );
}
