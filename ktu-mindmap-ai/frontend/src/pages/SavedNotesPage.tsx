import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';

export const SavedNotesPage: React.FC = () => {
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .getSavedNotes()
      .then(setNotes)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id: number) => {
    await api.unsaveNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    toast.success('Removed from saved notes.');
  };

  return (
    <div className="space-y-6">
      <div className="studio-card p-6 border-l-4 border-l-teal-400">
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-teal-400" />
          Saved Study Notes
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Quick access to topics you bookmarked for revision.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading saved notes...</div>
      ) : notes.length === 0 ? (
        <div className="studio-card p-8 text-center text-sm text-slate-400">
          No bookmarked notes yet. Open any topic note and click the bookmark button.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes.map((n) => (
            <div key={n.id} className="studio-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 font-mono text-[10px]">
                    {n.mode.replace('_', ' ')}
                  </span>
                  <h2 className="font-display text-base font-bold text-white mt-1.5">
                    {n.topic_title}
                  </h2>
                </div>
                <button
                  onClick={() => remove(n.id)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                  aria-label="Remove saved note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 line-clamp-3">{n.content?.summary}</p>
              <Link
                to={`/subjects/${n.subject_id}?topic=${n.topic_id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300 hover:text-teal-200"
              >
                Open Full Note <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
