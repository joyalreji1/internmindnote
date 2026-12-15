import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '@/db/database';
import { Modal, Input, Badge } from '@/components/ui/primitives';
import { BookOpen, Award, FileText, FolderKanban, Calendar, Search, Award as ActivityIcon } from 'lucide-react';

export const GlobalSearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const certificates = useLiveQuery(() => db.certificates.toArray(), [], []);
  const documents = useLiveQuery(() => db.documents.toArray(), [], []);
  const projects = useLiveQuery(() => db.projects.toArray(), [], []);
  const activities = useLiveQuery(() => db.activities.toArray(), [], []);
  const plannerItems = useLiveQuery(() => db.plannerItems.toArray(), [], []);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      route: string;
      icon: React.ElementType;
    }> = [];

    for (const s of subjects) {
      if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
        items.push({
          id: `sub-${s.id}`,
          type: 'Subject',
          title: `${s.code ? `${s.code} · ` : ''}${s.name}`,
          subtitle: `${s.semester} · ${s.credits} credits`,
          route: '/academics',
          icon: BookOpen,
        });
      }
    }

    for (const c of certificates) {
      if (
        c.title.toLowerCase().includes(q) ||
        c.organisation.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        items.push({
          id: `cert-${c.id}`,
          type: 'Certificate',
          title: c.title,
          subtitle: `${c.organisation} · ${c.semester}`,
          route: '/certificates',
          icon: Award,
        });
      }
    }

    for (const d of documents) {
      if (
        d.title.toLowerCase().includes(q) ||
        (d.subjectCode && d.subjectCode.toLowerCase().includes(q)) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        items.push({
          id: `doc-${d.id}`,
          type: 'Document',
          title: d.title,
          subtitle: `${d.category} · ${d.semester}`,
          route: '/documents',
          icon: FileText,
        });
      }
    }

    for (const p of projects) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
      ) {
        items.push({
          id: `proj-${p.id}`,
          type: 'Project',
          title: p.title,
          subtitle: `${p.category} · ${p.status}`,
          route: '/projects',
          icon: FolderKanban,
        });
      }
    }

    for (const a of activities) {
      if (a.title.toLowerCase().includes(q) || a.organisation.toLowerCase().includes(q)) {
        items.push({
          id: `act-${a.id}`,
          type: 'Activity',
          title: a.title,
          subtitle: `${a.organisation} · ${a.semester}`,
          route: '/activity-points',
          icon: ActivityIcon,
        });
      }
    }

    for (const pl of plannerItems) {
      if (pl.title.toLowerCase().includes(q)) {
        items.push({
          id: `plan-${pl.id}`,
          type: 'Planner',
          title: pl.title,
          subtitle: `${pl.type}${pl.date ? ` · ${pl.date}` : ''}`,
          route: '/planner',
          icon: Calendar,
        });
      }
    }

    return items.slice(0, 20);
  }, [query, subjects, certificates, documents, projects, activities, plannerItems]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Local Records"
      description="Search across subjects, certificates, documents, projects, activities, and planner tasks."
      maxWidthClass="max-w-xl"
    >
      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type subject code, certificate title, tag, project..."
          className="pl-9"
        />
      </div>

      <div className="mt-4 max-h-80 overflow-y-auto space-y-1.5">
        {!query.trim() ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            Start typing to search your local IndexedDB records.
          </p>
        ) : results.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            No matching local records found for "{query}".
          </p>
        ) : (
          results.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  navigate(item.route);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border border-transparent hover:border-border hover:bg-muted/70 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                  </div>
                </div>
                <Badge variant="secondary">{item.type}</Badge>
              </button>
            );
          })
        )}
      </div>
    </Modal>
  );
};
