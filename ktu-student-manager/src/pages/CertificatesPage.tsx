import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import {
  removeManagedFileReference,
  saveManagedFile,
} from '@/services/storageService';
import { computeBlobSha256, formatBytes, formatDate, todayISO } from '@/lib/utils';
import { CertificateRecord, SEMESTERS, SemesterCode } from '@/types/academic';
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
import { Eye, FileBadge, Plus, RefreshCw, Search, Trash2, UploadCloud } from 'lucide-react';

const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export const CertificatesPage: React.FC = () => {
  const { activeSemester, profile } = useAppContext();
  const certificates = useLiveQuery(() => db.certificates.toArray(), [], []);
  const activities = useLiveQuery(() => db.activities.toArray(), [], []);

  const [search, setSearch] = useState('');
  const [semFilter, setSemFilter] = useState<string>(activeSemester);
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [replacingCert, setReplacingCert] = useState<CertificateRecord | null>(null);

  const [title, setTitle] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState('Technical');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [relatedActivityId, setRelatedActivityId] = useState('');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CertificateRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates
      .filter((c) => semFilter === 'ALL' || c.semester === semFilter)
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.organisation.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) =>
        sortBy === 'newest' ? b.date.localeCompare(a.date) : a.title.localeCompare(b.title)
      );
  }, [certificates, semFilter, search, sortBy]);

  const handleFileChosen = async (file: File | null) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type) && !/\.(pdf|jpg|jpeg|png|webp)$/i.test(file.name)) {
      toast.error('Only PDF, JPG, JPEG, PNG, and WebP files are accepted.');
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }

    const hash = await computeBlobSha256(file);
    const existingDup = certificates.find(
      (c) =>
        c.fileRef.sha256 === hash ||
        (c.fileRef.originalName === file.name && c.fileRef.sizeBytes === file.size)
    );
    if (existingDup) {
      setDuplicateWarning(
        `Possible duplicate of "${existingDup.title}" (${existingDup.fileRef.originalName}).`
      );
    } else {
      setDuplicateWarning(null);
    }
  };

  const openUploadModal = () => {
    setReplacingCert(null);
    setSelectedFile(null);
    setDuplicateWarning(null);
    setTitle('');
    setOrganisation('');
    setDate(todayISO());
    setCategory('Technical');
    setSemester(profile?.currentSemester ?? 'S1');
    setRelatedActivityId('');
    setTags('');
    setDescription('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please choose a certificate file.');
      return;
    }
    if (!title.trim() || !organisation.trim()) {
      toast.error('Title and issuing organisation are required.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveManagedFile({
        file: selectedFile,
        originalName: selectedFile.name,
        mimeType: selectedFile.type || 'application/pdf',
        pathSegments: ['Certificates', semester],
      });

      if (saved.warning) toast.info(saved.warning);

      const now = new Date().toISOString();
      const record: CertificateRecord = {
        id: replacingCert?.id ?? crypto.randomUUID(),
        title: title.trim(),
        organisation: organisation.trim(),
        date,
        category: category.trim(),
        semester,
        relatedActivityId: relatedActivityId || undefined,
        description: description.trim() || undefined,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        fileRef: saved.fileRef,
        createdAt: replacingCert?.createdAt ?? now,
        updatedAt: now,
      };

      if (replacingCert) {
        await removeManagedFileReference(replacingCert.fileRef);
      }

      await db.certificates.put(record);
      toast.success(replacingCert ? 'Certificate file replaced.' : 'Certificate saved locally.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save certificate.');
    } finally {
      setSaving(false);
    }
  };

  const openReplace = (cert: CertificateRecord) => {
    setReplacingCert(cert);
    setSelectedFile(null);
    setDuplicateWarning(null);
    setTitle(cert.title);
    setOrganisation(cert.organisation);
    setDate(cert.date);
    setCategory(cert.category);
    setSemester(cert.semester);
    setRelatedActivityId(cert.relatedActivityId || '');
    setTags(cert.tags.join(', '));
    setDescription(cert.description || '');
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificate Manager"
        description="Store PDF, JPG, JPEG, PNG, and WebP certificates on your device with local previews and duplicate checking."
        actions={
          <Button onClick={openUploadModal}>
            <Plus className="w-4 h-4" />
            Add Certificate
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, issuer, or tag..."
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
        <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'newest' | 'title')}>
          <option value="newest">Sort: Newest Date</option>
          <option value="title">Sort: Title A–Z</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileBadge}
          title="No certificates stored"
          description="Drag and drop or select PDF/image certificates to keep them organized locally by semester."
          action={<Button onClick={openUploadModal}>Upload Certificate</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((cert) => (
            <Card key={cert.id} className="flex flex-col justify-between">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="default">{cert.semester}</Badge>
                    <Badge variant="outline">{cert.category}</Badge>
                  </div>
                  <Badge variant="secondary">{cert.fileRef.backing}</Badge>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-foreground leading-snug">{cert.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {cert.organisation} · {formatDate(cert.date)}
                  </p>
                </div>

                {cert.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {cert.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-muted text-[10px] text-muted-foreground"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatBytes(cert.fileRef.sizeBytes)}</span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => setPreviewCert(cert)}>
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openReplace(cert)}
                      title="Replace file"
                      aria-label="Replace file"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteTarget(cert)}
                      aria-label="Delete certificate"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload / Replace Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={replacingCert ? 'Replace Certificate File' : 'Upload Certificate'}
        description="Accepted formats: PDF, JPG, JPEG, PNG, WebP."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChosen(e.dataTransfer.files?.[0] ?? null);
            }}
            className="border-2 border-dashed border-border rounded-xl p-5 text-center hover:border-primary/60 transition-colors"
          >
            <UploadCloud className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-xs font-medium text-foreground">
              {selectedFile
                ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                : 'Drag and drop file here, or click to select'}
            </p>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => handleFileChosen(e.target.files?.[0] ?? null)}
              className="mt-2 text-xs"
            />
          </div>

          {duplicateWarning && (
            <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800">
              {duplicateWarning}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label htmlFor="cert-title">Title *</Label>
              <Input id="cert-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="cert-org">Organisation *</Label>
              <Input
                id="cert-org"
                required
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="cert-date">Issue Date</Label>
              <Input id="cert-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="cert-sem">Semester</Label>
              <Select
                id="cert-sem"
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
              <Label htmlFor="cert-cat">Category</Label>
              <Input id="cert-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="cert-act">Linked Activity</Label>
              <Select
                id="cert-act"
                value={relatedActivityId}
                onChange={(e) => setRelatedActivityId(e.target.value)}
              >
                <option value="">None</option>
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="cert-tags">Tags (comma separated)</Label>
              <Input
                id="cert-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="hackathon, python, ieee"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="cert-desc">Description</Label>
            <Textarea id="cert-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : replacingCert ? 'Replace Certificate' : 'Save Certificate'}
            </Button>
          </div>
        </form>
      </Modal>

      <FilePreviewModal
        open={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={previewCert?.title ?? 'Certificate Preview'}
        fileRef={previewCert?.fileRef ?? null}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await removeManagedFileReference(deleteTarget.fileRef);
            await db.certificates.delete(deleteTarget.id);
            toast.success('Certificate deleted from local registry.');
          }
        }}
        title="Delete Certificate?"
        description={`Remove "${deleteTarget?.title}"? Browser-managed file data will be deleted; files in a connected device folder remain safely on disk.`}
      />
    </div>
  );
};
