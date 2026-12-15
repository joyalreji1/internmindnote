import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { isValidUrl } from '@/lib/utils';
import {
  HardwareItem,
  ProjectCategory,
  ProjectRecord,
  ProjectStatus,
  SEMESTERS,
  SemesterCode,
} from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import {
  Edit3,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

export const ProjectsPage: React.FC = () => {
  const { activeSemester, profile } = useAppContext();
  const projects = useLiveQuery(() => db.projects.toArray(), [], []);

  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [category, setCategory] = useState<ProjectCategory>('MINI');
  const [status, setStatus] = useState<ProjectStatus>('IN_PROGRESS');
  const [progressPercent, setProgressPercent] = useState('25');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [teamMembers, setTeamMembers] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [deploymentUrl, setDeploymentUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [hardwareItems, setHardwareItems] = useState<HardwareItem[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => activeSemester === 'ALL' || p.semester === activeSemester)
      .filter((p) => statusFilter === 'ALL' || p.status === statusFilter)
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.technologies.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [projects, activeSemester, statusFilter, search]);

  const openModal = (rec?: ProjectRecord) => {
    if (rec) {
      setEditing(rec);
      setTitle(rec.title);
      setDescription(rec.description);
      setSemester(rec.semester);
      setCategory(rec.category);
      setStatus(rec.status);
      setProgressPercent(String(rec.progressPercent));
      setStartDate(rec.startDate || '');
      setEndDate(rec.endDate || '');
      setTeamMembers(rec.teamMembers.join(', '));
      setTechnologies(rec.technologies.join(', '));
      setGithubUrl(rec.githubUrl || '');
      setDeploymentUrl(rec.deploymentUrl || '');
      setNotes(rec.notes || '');
      setHardwareItems(rec.hardwareItems.map((h) => ({ ...h })));
    } else {
      setEditing(null);
      setTitle('');
      setDescription('');
      setSemester(activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester);
      setCategory('MINI');
      setStatus('IN_PROGRESS');
      setProgressPercent('20');
      setStartDate('');
      setEndDate('');
      setTeamMembers('');
      setTechnologies('');
      setGithubUrl('');
      setDeploymentUrl('');
      setNotes('');
      setHardwareItems([]);
    }
    setModalOpen(true);
  };

  const hardwareTotalCost = hardwareItems.reduce(
    (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitCost),
    0
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Project title is required.');
      return;
    }
    if (!isValidUrl(githubUrl) || !isValidUrl(deploymentUrl)) {
      toast.error('GitHub and Deployment URLs must start with http:// or https://');
      return;
    }

    const now = new Date().toISOString();
    await db.projects.put({
      id: editing?.id ?? crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      semester,
      category,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      teamMembers: teamMembers.split(',').map((s) => s.trim()).filter(Boolean),
      technologies: technologies.split(',').map((s) => s.trim()).filter(Boolean),
      hardwareItems,
      status,
      progressPercent: Math.min(100, Math.max(0, Number(progressPercent) || 0)),
      githubUrl: githubUrl.trim() || undefined,
      deploymentUrl: deploymentUrl.trim() || undefined,
      attachmentIds: editing?.attachmentIds ?? [],
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });

    toast.success(editing ? 'Project updated.' : 'Project saved.');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Manager"
        description="Track mini, major, personal, hackathon, and lab projects alongside technologies, hardware BOM costs, and repository links."
        actions={
          <>
            <div className="inline-flex rounded-lg border border-input bg-card p-0.5">
              <button
                onClick={() => setViewMode('card')}
                className={`p-1.5 rounded-md ${viewMode === 'card' ? 'bg-muted text-foreground' : 'text-muted-foreground'}`}
                aria-label="Card view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground'}`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <Button onClick={() => openModal()}>
              <Plus className="w-4 h-4" />
              New Project
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or tech stack..."
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="PLANNED">Planned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="ON_HOLD">On Hold</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects tracked yet"
          description="Add your mini project, major project, hackathon builds, or hardware component expenses."
          action={<Button onClick={() => openModal()}>Create First Project</Button>}
        />
      ) : (
        <div className={viewMode === 'card' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
          {filtered.map((proj) => {
            const totalExpense = proj.hardwareItems.reduce(
              (sum, h) => sum + h.quantity * h.unitCost,
              0
            );
            return (
              <Card key={proj.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="default">{proj.category}</Badge>
                      <Badge variant="secondary">{proj.semester}</Badge>
                      <Badge
                        variant={
                          proj.status === 'COMPLETED'
                            ? 'success'
                            : proj.status === 'ON_HOLD'
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {proj.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openModal(proj)} aria-label="Edit project">
                        <Edit3 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(proj)}
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="mt-2">{proj.title}</CardTitle>
                  <CardDescription>{proj.description || 'No description provided'}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-semibold tabular-nums">{proj.progressPercent}%</span>
                    </div>
                    <ProgressBar value={proj.progressPercent} />
                  </div>

                  {proj.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.technologies.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-muted text-[11px] font-medium text-foreground/80"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
                    <span>
                      {proj.hardwareItems.length > 0
                        ? `BOM Expense: ₹${totalExpense.toLocaleString('en-IN')}`
                        : proj.teamMembers.length > 0
                          ? `Team: ${proj.teamMembers.join(', ')}`
                          : 'Solo / Software project'}
                    </span>

                    <div className="flex items-center gap-3">
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          GitHub <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {proj.deploymentUrl && (
                        <a
                          href={proj.deploymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          Live <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Project' : 'New Project'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Label htmlFor="pr-title">Title *</Label>
              <Input id="pr-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pr-cat">Category</Label>
              <Select
                id="pr-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
              >
                <option value="MINI">Mini Project</option>
                <option value="MAJOR">Major Project</option>
                <option value="PERSONAL">Personal</option>
                <option value="HACKATHON">Hackathon</option>
                <option value="LAB">Lab Project</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="pr-sem">Semester</Label>
              <Select
                id="pr-sem"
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
              <Label htmlFor="pr-status">Status</Label>
              <Select
                id="pr-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="PLANNED">Planned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="pr-prog">Progress (%)</Label>
              <Input
                id="pr-prog"
                type="number"
                min={0}
                max={100}
                value={progressPercent}
                onChange={(e) => setProgressPercent(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="pr-start">Start Date</Label>
              <Input id="pr-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pr-end">Target / End Date</Label>
              <Input id="pr-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pr-team">Team Members (comma separated)</Label>
              <Input id="pr-team" value={teamMembers} onChange={(e) => setTeamMembers(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pr-tech">Technologies (comma separated)</Label>
              <Input id="pr-tech" value={technologies} onChange={(e) => setTechnologies(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pr-git">GitHub URL</Label>
              <Input id="pr-git" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." />
            </div>
            <div>
              <Label htmlFor="pr-dep">Deployment URL</Label>
              <Input id="pr-dep" value={deploymentUrl} onChange={(e) => setDeploymentUrl(e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <Label htmlFor="pr-desc">Description</Label>
            <Textarea id="pr-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          {/* Hardware BOM */}
          <div className="rounded-xl border border-border p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">
                Hardware Components &amp; Expenses (Total: ₹{hardwareTotalCost.toLocaleString('en-IN')})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setHardwareItems([
                    ...hardwareItems,
                    { id: crypto.randomUUID(), name: '', quantity: 1, unitCost: 0 },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Part
              </Button>
            </div>
            {hardwareItems.map((h, i) => (
              <div key={h.id} className="grid grid-cols-12 gap-2 items-center">
                <Input
                  className="col-span-6"
                  placeholder="Component (e.g. ESP32)"
                  value={h.name}
                  onChange={(e) => {
                    const next = [...hardwareItems];
                    next[i] = { ...h, name: e.target.value };
                    setHardwareItems(next);
                  }}
                />
                <Input
                  className="col-span-2"
                  type="number"
                  min={1}
                  placeholder="Qty"
                  value={h.quantity}
                  onChange={(e) => {
                    const next = [...hardwareItems];
                    next[i] = { ...h, quantity: Number(e.target.value) };
                    setHardwareItems(next);
                  }}
                />
                <Input
                  className="col-span-3"
                  type="number"
                  min={0}
                  placeholder="Unit ₹"
                  value={h.unitCost}
                  onChange={(e) => {
                    const next = [...hardwareItems];
                    next[i] = { ...h, unitCost: Number(e.target.value) };
                    setHardwareItems(next);
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="col-span-1"
                  onClick={() => setHardwareItems(hardwareItems.filter((x) => x.id !== h.id))}
                >
                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>

          <div>
            <Label htmlFor="pr-notes">Notes</Label>
            <Textarea id="pr-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await db.projects.delete(deleteTarget.id);
            toast.success('Project deleted.');
          }
        }}
        title="Delete Project?"
        description={`Remove "${deleteTarget?.title}" permanently from local records?`}
      />
    </div>
  );
};
