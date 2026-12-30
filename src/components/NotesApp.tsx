import { useEffect, useState } from 'react';
import { Plus, Trash2, NotebookPen, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Note {
  id: string;
  title: string;
  content: string;
  updated_at: string;
}

export function NotesApp({ offline }: { offline: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) setError(error.message);
      else {
        setNotes((data ?? []) as Note[]);
        if (data && data.length > 0) setSelected((data[0] as Note).id);
      }
      setLoading(false);
    })();
  }, []);

  const current = notes.find((n) => n.id === selected) ?? null;

  const createNote = async () => {
    const { data, error } = await supabase
      .from('notes')
      .insert({ title: 'New note', content: '' })
      .select()
      .single();
    if (error) {
      setError(error.message);
      return;
    }
    setNotes((n) => [data as Note, ...n]);
    setSelected((data as Note).id);
  };

  const updateNote = async (id: string, patch: Partial<Note>) => {
    setSaving(true);
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...patch } : n)));
    const { error } = await supabase
      .from('notes')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (error) setError(error.message);
  };

  const deleteNote = async (id: string) => {
    const { error } = await supabase.from('notes').delete().eq('id', id);
    if (error) {
      setError(error.message);
      return;
    }
    setNotes((ns) => ns.filter((n) => n.id !== id));
    if (selected === id) setSelected(null);
  };

  if (offline) {
    return <Notice>You are offline. Notes need a connection to sync, but you can keep working once you reconnect.</Notice>;
  }
  if (loading) return <Notice icon>loading your notes…</Notice>;

  return (
    <div className="flex h-full text-sm">
      <div className="flex w-52 shrink-0 flex-col border-r border-white/10 bg-black/20">
        <button
          onClick={createNote}
          className="m-2 flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-300"
        >
          <Plus size={14} /> New note
        </button>
        <div className="flex-1 space-y-0.5 overflow-y-auto px-1 pb-2">
          {notes.map((n) => (
            <button
              key={n.id}
              onClick={() => setSelected(n.id)}
              className={`w-full truncate rounded-lg px-3 py-2 text-left text-xs ${
                n.id === selected ? 'bg-white/15 text-white' : 'text-neutral-400 hover:bg-white/5'
              }`}
            >
              {n.title || 'Untitled'}
            </button>
          ))}
          {notes.length === 0 && <p className="px-3 py-4 text-xs text-neutral-500">No notes yet.</p>}
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        {current ? (
          <>
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
              <input
                value={current.title}
                onChange={(e) => updateNote(current.id, { title: e.target.value })}
                className="flex-1 bg-transparent text-sm font-semibold text-white outline-none"
              />
              <button onClick={() => deleteNote(current.id)} className="text-neutral-500 hover:text-red-400" title="Delete note">
                <Trash2 size={15} />
              </button>
              {saving && <Loader2 size={13} className="animate-spin text-neutral-500" />}
            </div>
            <textarea
              value={current.content}
              onChange={(e) => updateNote(current.id, { content: e.target.value })}
              placeholder="Start typing…"
              className="flex-1 resize-none bg-transparent p-3 text-sm leading-relaxed text-neutral-200 outline-none"
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-neutral-500">
            <NotebookPen size={28} />
            <p className="text-xs">Select or create a note.</p>
          </div>
        )}
      </div>
      {error && (
        <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-red-500/20 px-3 py-1 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function Notice({ children, icon = false }: { children: React.ReactNode; icon?: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-400">
      {icon && <Loader2 size={22} className="animate-spin text-neutral-500" />}
      <p className="max-w-xs text-center text-sm">{children}</p>
    </div>
  );
}
