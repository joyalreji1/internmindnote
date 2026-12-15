import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import {
  removeManagedFileReference,
  saveManagedFile,
  semesterToFolderName,
} from '@/services/storageService';
import { formatBytes, formatDate, todayISO } from '@/lib/utils';
import {
  DocumentCategory,
  DocumentRecord,
  SEMESTERS,
  SemesterCode,
} from '@/types/academic';
import { FilePreviewModal } from '@/components/common/FilePreviewModal';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { Eye, FileText, Plus, Search, Trash2, UploadCloud } from 'lucide-react';

const DOC_CATEGORIES: Array<{ value: DocumentCategory; label: string }> = [
  { value: 'SYLLABUS', label: 'Syllabus PDF' },
  { value: 'PYQ', label: 'Previous Question Paper' },
  { value: 'NOTES', label: 'Lecture Notes' },
  { value: 'LAB_RECORD', label: 'Lab Record' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
  { value: 'REPORT', label: 'Project / Seminar Report' },
  { value: 'MARK_LIST', label: 'Mark List / Grade Card' },
  { value: 'UNIVERSITY_DOC', label: 'University Document' },
  { value: 'OTHER', label: 'Other' },
];

export const DocumentsPage: React.FC = () => {
  const { activeSemester, profile } = useAppContext();
  const documents = useLiveQuery(() => db.documents.toArray(), [], []);

  const [search, setSearch] = useState('');
  const [semFilter, setSemFilter] = useState<string>(activeSemester);
  const [catFilter, setCatFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [subjectCode, setSubjectCode] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('NOTES');
  const [date, setDate] = useState(todayISO());
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((d) => semFilter === 'ALL' || d.semester === semFilter)
      .filter((d) => catFilter === 'ALL' || d.category === catFilter)
      .filter(
        (d) =>
          !q ||
          d.title.toLowerCase().includes(q) ||
          (d.subjectCode && d.subjectCode.toLowerCase().includes(q)) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [documents, semFilter, catFilter, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Select a file to store.');
      return;
    }
    if (!title.trim()) {
      toast.error('Document title is required.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveManagedFile({
        file,
        originalName: file.name,
        mimeType: file.type || 'application/octet-stream',
        pathSegments: ['Documents', semesterToFolderName(semester)],
      });

      if (saved.warning) toast.info(saved.warning);

      const now = new Date().toISOString();
      await db.documents.put({
        id: crypto.randomUUID(),
        title: title.trim(),
        semester,
        subjectCode: subjectCode.trim().toUpperCase() || undefined,
        category,
        date,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        notes: notes.trim() || undefined,
        fileRef: saved.fileRef,
        createdAt: now,
        updatedAt: now,
      });

      toast.success('Document stored locally.');
      setModalOpen(false);
      setFile(null);
      setTitle('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to store document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Document Vault"
        description="Organize syllabus PDFs, question papers, notes, lab records, and grade cards in your chosen device folder or browser storage."
        actions={
          <Button
            onClick={() => {
              setSemester(activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Document
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, subject code, or tag..."
            className="pl-8"
          />
        </div>
        <Select value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
          <option value="ALL">All Semesters</option>
          {SEMESTERS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="ALL">All Document Categories</option>
          {DOC_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents found"
          description="Upload syllabus PDFs, previous year papers, or notes to organize them locally by semester."
          action={<Button onClick={() => setModalOpen(true)}>Add First Document</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="default">{doc.semester}</Badge>
                    <Badge variant="outline">
                      {DOC_CATEGORIES.find((c) => c.value === doc.category)?.label ?? doc.category}
                    </Badge>
                  </div>
                  <Badge variant="secondary">{doc.fileRef.backing}</Badge>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-foreground truncate">{doc.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {doc.subjectCode ? `${doc.subjectCode} · ` : ''}
                    {formatDate(doc.date)} · {formatBytes(doc.fileRef.sizeBytes)}
                  </p>
                </div>

                {doc.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {doc.tags.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-muted text-[10px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-border flex items-center justify-end gap-1">
                  <Button size="sm" variant="outline" onClick={() => setPreviewDoc(doc)}>
                    <Eye className="w-3.5 h-3.5" />
                    Preview / Download
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label="Delete document"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Academic Document"
        description="Files stay strictly local on your device."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const dropped = e.dataTransfer.files?.[0] ?? null;
              if (dropped) {
                setFile(dropped);
                if (!title.trim()) setTitle(dropped.name.replace(/\.[^.]+$/, ''));
              }
            }}
            className="border-2 border-dashed border-border rounded-xl p-5 text-center"
          >
            <UploadCloud className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-xs font-medium">
              {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop or choose file'}
            </p>
            <input
              type="file"
              onChange={(e) => {
                const chosen = e.target.files?.[0] ?? null;
                setFile(chosen);
                if (chosen && !title.trim()) setTitle(chosen.name.replace(/\.[^.]+$/, ''));
              }}
              className="mt-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label htmlFor="doc-title">Title *</Label>
              <Input id="doc-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="doc-sem">Semester</Label>
              <Select
                id="doc-sem"
                value={semester}
                onChange={(e) => setSemester(e.target.value as SemesterCode)}
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="doc-cat">Category</Label>
              <Select
                id="doc-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              >
                {DOC_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="doc-code">Subject Code</Label>
              <Input id="doc-code" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="doc-date">Date</Label>
              <Input id="doc-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="doc-tags">Tags (comma separated)</Label>
              <Input id="doc-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="doc-notes">Notes</Label>
            <Textarea id="doc-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Store Document'}
            </Button>
          </div>
        </form>
      </Modal>

      <FilePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? 'Document Preview'}
        fileRef={previewDoc?.fileRef ?? null}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeManagedFileReference(deleteTarget.fileRef);
            await db.documents.delete(deleteTarget.id);
            toast.success('Document removed.');
          }
        }}
        title="Delete Document?"
        description={`Remove "${deleteTarget?.title}"? Browser-managed blob storage is freed; local device folder files remain untouched.`}
      />
    </div>
  );
};
