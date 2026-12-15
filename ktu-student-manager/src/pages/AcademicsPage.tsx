import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { calculateInternalMarksSummary } from '@/utils/calculations';
import {
  InternalMarkRecord,
  MarkComponent,
  SEMESTERS,
  SemesterCode,
  Subject,
  SubjectCategory,
  SubjectStatus,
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
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';

const DEFAULT_COMPONENTS: Array<Pick<MarkComponent, 'label' | 'obtained' | 'max'>> = [
  { label: 'Series Test 1', obtained: 0, max: 25 },
  { label: 'Series Test 2', obtained: 0, max: 25 },
  { label: 'Assignments / Quizzes', obtained: 0, max: 15 },
  { label: 'Attendance / Lab Assessment', obtained: 0, max: 10 },
];

export const AcademicsPage: React.FC = () => {
  const { activeSemester, activeRuleSet, profile } = useAppContext();
  const [selectedSem, setSelectedSem] = useState<SemesterCode>(
    activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester
  );
  const [search, setSearch] = useState('');

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const [marksSubject, setMarksSubject] = useState<Subject | null>(null);
  const [componentsDraft, setComponentsDraft] = useState<MarkComponent[]>([]);
  const [expectedExternal, setExpectedExternal] = useState<string>('');

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('4');
  const [category, setCategory] = useState<SubjectCategory>('THEORY');
  const [isCreditBearing, setIsCreditBearing] = useState(true);
  const [internalMaxMarks, setInternalMaxMarks] = useState(String(activeRuleSet.defaultInternalMax));
  const [externalMaxMarks, setExternalMaxMarks] = useState(String(activeRuleSet.defaultExternalMax));
  const [status, setStatus] = useState<SubjectStatus>('ONGOING');
  const [obtainedGrade, setObtainedGrade] = useState('');
  const [isPredictionGrade, setIsPredictionGrade] = useState(false);
  const [notes, setNotes] = useState('');

  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const internalMarks = useLiveQuery(() => db.internalMarks.toArray(), [], []);

  const markMap = useMemo(() => new Map(internalMarks.map((m) => [m.subjectId, m])), [internalMarks]);

  const semSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects
      .filter((s) => s.semester === selectedSem)
      .filter(
        (s) =>
          !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
      )
      .sort((a, b) => a.code.localeCompare(b.code) || a.name.localeCompare(b.name));
  }, [subjects, selectedSem, search]);

  const openAddSubject = () => {
    setEditingSubject(null);
    setCode('');
    setName('');
    setCredits('4');
    setCategory('THEORY');
    setIsCreditBearing(true);
    setInternalMaxMarks(String(activeRuleSet.defaultInternalMax));
    setExternalMaxMarks(String(activeRuleSet.defaultExternalMax));
    setStatus('ONGOING');
    setObtainedGrade('');
    setIsPredictionGrade(false);
    setNotes('');
    setSubjectModalOpen(true);
  };

  const openEditSubject = (sub: Subject) => {
    setEditingSubject(sub);
    setCode(sub.code);
    setName(sub.name);
    setCredits(String(sub.credits));
    setCategory(sub.category);
    setIsCreditBearing(sub.isCreditBearing);
    setInternalMaxMarks(String(sub.internalMaxMarks));
    setExternalMaxMarks(String(sub.externalMaxMarks));
    setStatus(sub.status);
    setObtainedGrade(sub.obtainedGrade || '');
    setIsPredictionGrade(Boolean(sub.isPredictionGrade));
    setNotes(sub.notes || '');
    setSubjectModalOpen(true);
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Subject name is required.');
      return;
    }
    const numCredits = Math.max(0, Number(credits) || 0);
    const numInternalMax = Math.max(0, Number(internalMaxMarks) || 0);
    const numExternalMax = Math.max(0, Number(externalMaxMarks) || 0);

    const now = new Date().toISOString();
    const record: Subject = {
      id: editingSubject?.id ?? crypto.randomUUID(),
      semester: editingSubject?.semester ?? selectedSem,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      credits: isCreditBearing ? numCredits : 0,
      category,
      isCreditBearing,
      internalMaxMarks: numInternalMax,
      externalMaxMarks: numExternalMax,
      status,
      obtainedGrade: obtainedGrade || undefined,
      isPredictionGrade: obtainedGrade ? isPredictionGrade : false,
      notes: notes.trim() || undefined,
      createdAt: editingSubject?.createdAt ?? now,
      updatedAt: now,
    };

    await db.subjects.put(record);
    toast.success(editingSubject ? 'Subject updated.' : `Added ${record.name} to ${record.semester}.`);
    setSubjectModalOpen(false);
  };

  const handleDeleteSubject = async (sub: Subject) => {
    await db.transaction('rw', [db.subjects, db.internalMarks, db.attendanceEntries, db.attendanceConfigs], async () => {
      await db.subjects.delete(sub.id);
      await db.internalMarks.where('subjectId').equals(sub.id).delete();
      await db.attendanceEntries.where('subjectId').equals(sub.id).delete();
      await db.attendanceConfigs.delete(sub.id);
    });
    toast.success(`Deleted ${sub.name}.`);
  };

  const handleImportCurriculumJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Array<{
        semester?: SemesterCode;
        code?: string;
        name: string;
        credits?: number;
        category?: SubjectCategory;
        internalMaxMarks?: number;
        externalMaxMarks?: number;
      }>;
      if (!Array.isArray(parsed)) {
        throw new Error('Expected a JSON array of subjects.');
      }
      const now = new Date().toISOString();
      const toInsert: Subject[] = parsed
        .filter((item) => item && typeof item.name === 'string' && item.name.trim())
        .map((item) => ({
          id: crypto.randomUUID(),
          semester: item.semester && SEMESTERS.includes(item.semester) ? item.semester : selectedSem,
          code: (item.code || '').trim().toUpperCase(),
          name: item.name.trim(),
          credits: Math.max(0, Number(item.credits ?? 3)),
          category: item.category ?? 'THEORY',
          isCreditBearing: (item.credits ?? 3) > 0,
          internalMaxMarks: Number(item.internalMaxMarks ?? activeRuleSet.defaultInternalMax),
          externalMaxMarks: Number(item.externalMaxMarks ?? activeRuleSet.defaultExternalMax),
          status: 'ONGOING',
          createdAt: now,
          updatedAt: now,
        }));
      await db.subjects.bulkPut(toInsert);
      toast.success(`Imported ${toInsert.length} subjects.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid curriculum JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const openMarksDrawer = (sub: Subject) => {
    setMarksSubject(sub);
    const existing = markMap.get(sub.id);
    if (existing && existing.components.length > 0) {
      setComponentsDraft(existing.components.map((c) => ({ ...c })));
    } else {
      setComponentsDraft(
        DEFAULT_COMPONENTS.map((c) => ({ ...c, id: crypto.randomUUID() }))
      );
    }
    setExpectedExternal(
      sub.externalMaxMarks > 0 ? String(Math.round(sub.externalMaxMarks * 0.6)) : '0'
    );
  };

  const marksSummary = useMemo(() => {
    if (!marksSubject) return null;
    const tempRecord: InternalMarkRecord = {
      id: markMap.get(marksSubject.id)?.id ?? 'temp',
      subjectId: marksSubject.id,
      semester: marksSubject.semester,
      components: componentsDraft,
      updatedAt: new Date().toISOString(),
    };
    const ext = expectedExternal === '' ? undefined : Number(expectedExternal);
    return calculateInternalMarksSummary(marksSubject, tempRecord, activeRuleSet, ext);
  }, [marksSubject, componentsDraft, expectedExternal, activeRuleSet, markMap]);

  const saveInternalMarks = async () => {
    if (!marksSubject) return;
    const existing = markMap.get(marksSubject.id);
    await db.internalMarks.put({
      id: existing?.id ?? crypto.randomUUID(),
      subjectId: marksSubject.id,
      semester: marksSubject.semester,
      components: componentsDraft,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Internal marks updated for ${marksSubject.name}.`);
    setMarksSubject(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semesters, Subjects & Internal Marks"
        description="Manage courses across S1–S8 and calculate internal marks + minimum external pass targets. Official codes are never invented."
        actions={
          <>
            <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-input bg-card hover:bg-muted text-xs font-medium cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Import JSON Curriculum
              <input type="file" accept=".json" className="hidden" onChange={handleImportCurriculumJson} />
            </label>
            <Button onClick={openAddSubject}>
              <Plus className="w-4 h-4" />
              Add Subject ({selectedSem})
            </Button>
          </>
        }
      />

      {/* Semester Selector Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex flex-wrap gap-1.5">
          {SEMESTERS.map((sem) => {
            const count = subjects.filter((s) => s.semester === sem).length;
            return (
              <button
                key={sem}
                onClick={() => setSelectedSem(sem)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  selectedSem === sem
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted'
                }`}
              >
                {sem} {count > 0 && <span className="ml-1 opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects..."
            className="pl-8 h-8 text-xs"
          />
        </div>
      </div>

      {semSubjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={`No subjects added for ${selectedSem}`}
          description="Add your official KTU syllabus subjects manually or import a verified curriculum JSON file."
          action={
            <Button onClick={openAddSubject}>
              <Plus className="w-4 h-4" />
              Add {selectedSem} Subject
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {semSubjects.map((sub) => {
            const summary = calculateInternalMarksSummary(sub, markMap.get(sub.id), activeRuleSet);
            return (
              <Card key={sub.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {sub.code && (
                          <Badge variant="default" className="font-mono">
                            {sub.code}
                          </Badge>
                        )}
                        <Badge variant="outline">{sub.category}</Badge>
                        <Badge
                          variant={
                            sub.status === 'COMPLETED'
                              ? 'success'
                              : sub.status === 'BACKLOG'
                                ? 'danger'
                                : 'secondary'
                          }
                        >
                          {sub.status}
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 leading-snug">{sub.name}</CardTitle>
                    </div>
                    {sub.obtainedGrade && (
                      <div className="text-right shrink-0">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-bold text-sm">
                          {sub.obtainedGrade}
                        </span>
                        {sub.isPredictionGrade && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                            Predicted
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <CardDescription className="pt-1">
                    {sub.isCreditBearing ? `${sub.credits} Credits` : 'Non-credit / Audit'} · Internal Max:{' '}
                    {sub.internalMaxMarks} · External Max: {sub.externalMaxMarks}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-foreground">Internal Score</span>
                      <span className="font-semibold tabular-nums">
                        {summary.obtainedInternal} / {summary.subjectInternalMax} ({summary.progressPercent}%)
                      </span>
                    </div>
                    <ProgressBar value={summary.progressPercent} />
                    {summary.minExternalToPass !== null && (
                      <p className="text-[11px] text-muted-foreground">
                        Min external required to pass:{' '}
                        <span
                          className={`font-semibold ${
                            summary.externalPassFeasible ? 'text-foreground' : 'text-destructive'
                          }`}
                        >
                          {summary.minExternalToPass} / {summary.subjectExternalMax}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button variant="outline" size="sm" onClick={() => openMarksDrawer(sub)}>
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Internal Marks
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditSubject(sub)}
                        aria-label="Edit subject"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(sub)}
                        aria-label="Delete subject"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : `Add Subject (${selectedSem})`}
        description="Enter your official syllabus subject details manually."
      >
        <form onSubmit={saveSubject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="sub-code">Subject Code</Label>
              <Input
                id="sub-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. PCCST301"
              />
            </div>
            <div>
              <Label htmlFor="sub-cat">Category</Label>
              <Select
                id="sub-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SubjectCategory)}
              >
                <option value="THEORY">Theory</option>
                <option value="PRACTICAL">Practical</option>
                <option value="LAB">Lab</option>
                <option value="ELECTIVE">Elective</option>
                <option value="PROJECT">Project</option>
                <option value="AUDIT">Audit / Non-credit</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="sub-name">Subject Name *</Label>
              <Input
                id="sub-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Data Structures"
              />
            </div>
            <div>
              <Label htmlFor="sub-credits">Credits</Label>
              <Input
                id="sub-credits"
                type="number"
                step="0.5"
                min={0}
                max={20}
                disabled={!isCreditBearing}
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCreditBearing}
                  onChange={(e) => setIsCreditBearing(e.target.checked)}
                  className="rounded border-input"
                />
                Credit-bearing course
              </label>
            </div>
            <div>
              <Label htmlFor="sub-int">Internal Max Marks</Label>
              <Input
                id="sub-int"
                type="number"
                min={0}
                value={internalMaxMarks}
                onChange={(e) => setInternalMaxMarks(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="sub-ext">External Exam Max Marks</Label>
              <Input
                id="sub-ext"
                type="number"
                min={0}
                value={externalMaxMarks}
                onChange={(e) => setExternalMaxMarks(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="sub-status">Status</Label>
              <Select
                id="sub-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as SubjectStatus)}
              >
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
                <option value="BACKLOG">Backlog</option>
                <option value="DROPPED">Dropped</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="sub-grade">Grade (Optional)</Label>
              <Select
                id="sub-grade"
                value={obtainedGrade}
                onChange={(e) => setObtainedGrade(e.target.value)}
              >
                <option value="">Not graded yet</option>
                {activeRuleSet.gradeScale.map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {g.grade} ({g.gradePoint} pts)
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {obtainedGrade && (
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isPredictionGrade}
                onChange={(e) => setIsPredictionGrade(e.target.checked)}
              />
              Mark this grade as a What-If / Predicted estimate (not official result)
            </label>
          )}

          <div>
            <Label htmlFor="sub-notes">Notes</Label>
            <Textarea
              id="sub-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Faculty name, syllabus notes..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSubjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingSubject ? 'Save Changes' : 'Add Subject'}</Button>
          </div>
        </form>
      </Modal>

      {/* Internal Marks Editor Modal */}
      <Modal
        open={Boolean(marksSubject)}
        onClose={() => setMarksSubject(null)}
        title={marksSubject ? `Internal Marks — ${marksSubject.name}` : 'Internal Marks'}
        description="Configure assessment components. Totals scale cleanly to the subject internal maximum."
        maxWidthClass="max-w-2xl"
      >
        {marksSubject && marksSummary && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {componentsDraft.map((comp, idx) => (
                <div key={comp.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <Input
                      value={comp.label}
                      onChange={(e) => {
                        const next = [...componentsDraft];
                        next[idx] = { ...comp, label: e.target.value };
                        setComponentsDraft(next);
                      }}
                      placeholder="Assessment name"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      value={comp.obtained}
                      onChange={(e) => {
                        const next = [...componentsDraft];
                        next[idx] = { ...comp, obtained: Number(e.target.value) };
                        setComponentsDraft(next);
                      }}
                      aria-label="Obtained marks"
                    />
                  </div>
                  <div className="col-span-1 text-center text-xs text-muted-foreground">/</div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      value={comp.max}
                      onChange={(e) => {
                        const next = [...componentsDraft];
                        next[idx] = { ...comp, max: Number(e.target.value) };
                        setComponentsDraft(next);
                      }}
                      aria-label="Max marks"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setComponentsDraft(componentsDraft.filter((c) => c.id !== comp.id))
                      }
                      aria-label="Remove component"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setComponentsDraft([
                    ...componentsDraft,
                    { id: crypto.randomUUID(), label: 'Custom Assessment', obtained: 0, max: 10 },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Component
              </Button>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>
                  Calculated Internal:{' '}
                  <strong className="tabular-nums">
                    {marksSummary.obtainedInternal} / {marksSummary.subjectInternalMax}
                  </strong>
                </span>
                {marksSummary.minExternalToPass !== null && (
                  <span>
                    Min External Required:{' '}
                    <strong
                      className={`tabular-nums ${
                        marksSummary.externalPassFeasible ? 'text-primary' : 'text-destructive'
                      }`}
                    >
                      {marksSummary.minExternalToPass} / {marksSummary.subjectExternalMax}
                    </strong>
                  </span>
                )}
              </div>

              {marksSubject.externalMaxMarks > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-2 border-t border-border">
                  <div>
                    <Label htmlFor="sim-ext">Expected External Marks (Simulator)</Label>
                    <Input
                      id="sim-ext"
                      type="number"
                      min={0}
                      max={marksSubject.externalMaxMarks}
                      value={expectedExternal}
                      onChange={(e) => setExpectedExternal(e.target.value)}
                    />
                  </div>
                  <div className="text-xs space-y-1">
                    <p className="text-muted-foreground">Predicted Total &amp; Grade (Estimate):</p>
                    <p className="text-sm font-bold text-foreground">
                      {marksSummary.predictedTotalPercent !== undefined
                        ? `${marksSummary.predictedTotalPercent}% → Grade ${marksSummary.predictedGrade}`
                        : 'Enter expected external marks'}
                    </p>
                  </div>
                </div>
              )}

              {marksSummary.warnings.length > 0 && (
                <div className="space-y-1 pt-1">
                  {marksSummary.warnings.map((w) => (
                    <p key={w} className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {w}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMarksSubject(null)}>
                Cancel
              </Button>
              <Button onClick={saveInternalMarks}>Save Internal Marks</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDeleteSubject(deleteTarget);
        }}
        title="Delete Subject?"
        description={`This will permanently remove "${deleteTarget?.name}" along with its local internal marks and attendance logs.`}
        confirmLabel="Delete Subject"
      />
    </div>
  );
};
