import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { formatDate } from '@/lib/utils';
import { BacklogRecord, SEMESTERS, SemesterCode } from '@/types/academic';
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
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { CheckCircle2, Edit3, Info, Plus, Trash2 } from 'lucide-react';

export const BacklogsPage: React.FC = () => {
  const { profile } = useAppContext();
  const backlogs = useLiveQuery(() => db.backlogs.toArray(), [], []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BacklogRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BacklogRecord | null>(null);

  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [credits, setCredits] = useState('4');
  const [attempts, setAttempts] = useState('1');
  const [supplementaryExamDate, setSupplementaryExamDate] = useState('');
  const [resultStatus, setResultStatus] = useState<BacklogRecord['resultStatus']>('ACTIVE');
  const [clearanceDate, setClearanceDate] = useState('');
  const [notes, setNotes] = useState('');

  const summary = useMemo(() => {
    const active = backlogs.filter((b) => b.resultStatus !== 'CLEARED');
    const cleared = backlogs.filter((b) => b.resultStatus === 'CLEARED');
    const pendingCredits = active.reduce((sum, b) => sum + (b.credits || 0), 0);
    const total = backlogs.length;
    const clearancePct = total > 0 ? Math.round((cleared.length / total) * 100) : 100;
    return { activeCount: active.length, clearedCount: cleared.length, pendingCredits, total, clearancePct };
  }, [backlogs]);

  const openModal = (rec?: BacklogRecord) => {
    if (rec) {
      setEditing(rec);
      setSubjectCode(rec.subjectCode);
      setSubjectName(rec.subjectName);
      setSemester(rec.semester);
      setCredits(String(rec.credits));
      setAttempts(String(rec.attempts));
      setSupplementaryExamDate(rec.supplementaryExamDate || '');
      setResultStatus(rec.resultStatus);
      setClearanceDate(rec.clearanceDate || '');
      setNotes(rec.notes || '');
    } else {
      setEditing(null);
      setSubjectCode('');
      setSubjectName('');
      setSemester(profile?.currentSemester ?? 'S1');
      setCredits('4');
      setAttempts('1');
      setSupplementaryExamDate('');
      setResultStatus('ACTIVE');
      setClearanceDate('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      toast.error('Subject name is required.');
      return;
    }
    const now = new Date().toISOString();
    await db.backlogs.put({
      id: editing?.id ?? crypto.randomUUID(),
      subjectCode: subjectCode.trim().toUpperCase(),
      subjectName: subjectName.trim(),
      semester,
      credits: Math.max(0, Number(credits) || 0),
      attempts: Math.max(1, Number(attempts) || 1),
      supplementaryExamDate: supplementaryExamDate || undefined,
      resultStatus,
      clearanceDate: resultStatus === 'CLEARED' ? clearanceDate || undefined : undefined,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    toast.success('Backlog record saved.');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backlogs & Supplementary Tracker"
        description="Track failed or incomplete papers, supplementary attempts, pending credits, and clearance milestones."
        actions={
          <Button onClick={() => openModal()}>
            <Plus className="w-4 h-4" />
            Add Backlog Entry
          </Button>
        }
      />

      <Card className="border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30">
        <CardContent className="p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            To reflect cleared or failed grades in your CGPA calculation, update the corresponding course grade directly in{' '}
            <strong>Academics</strong> once official supplementary results are published by KTU.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Active / Pending Backlogs</p>
            <p className="text-3xl font-bold tabular-nums text-destructive mt-1">
              {summary.activeCount}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.pendingCredits} pending credits
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Cleared Papers</p>
            <p className="text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {summary.clearedCount}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Out of {summary.total} tracked</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Clearance Progress</p>
            <p className="text-3xl font-bold tabular-nums mt-1">{summary.clearancePct}%</p>
            <ProgressBar value={summary.clearancePct} className="mt-2.5" />
          </CardContent>
        </Card>
      </div>

      {backlogs.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No backlogs recorded"
          description="You currently have zero logged backlogs. If you ever need to track supplementary exams or attempts, add them here."
        />
      ) : (
        <div className="space-y-3">
          {backlogs.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.subjectCode && (
                      <Badge variant="outline" className="font-mono">
                        {item.subjectCode}
                      </Badge>
                    )}
                    <Badge variant="secondary">{item.semester}</Badge>
                    <Badge
                      variant={
                        item.resultStatus === 'CLEARED'
                          ? 'success'
                          : item.resultStatus === 'APPEARED_AWAITING'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {item.resultStatus.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{item.subjectName}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.credits} credits · Attempts: {item.attempts}
                    {item.supplementaryExamDate ? ` · Supp Exam: ${formatDate(item.supplementaryExamDate)}` : ''}
                    {item.clearanceDate ? ` · Cleared: ${formatDate(item.clearanceDate)}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openModal(item)} aria-label="Edit backlog">
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Delete backlog"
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
        title={editing ? 'Edit Backlog Entry' : 'Log Backlog / Supplementary Paper'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bl-code">Subject Code</Label>
              <Input id="bl-code" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="bl-sem">Semester</Label>
              <Select
                id="bl-sem"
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
            <div className="sm:col-span-2">
              <Label htmlFor="bl-name">Subject Name *</Label>
              <Input id="bl-name" required value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="bl-cred">Credits</Label>
              <Input id="bl-cred" type="number" step="0.5" min={0} value={credits} onChange={(e) => setCredits(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="bl-att">Attempts</Label>
              <Input id="bl-att" type="number" min={1} value={attempts} onChange={(e) => setAttempts(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="bl-stat">Result Status</Label>
              <Select
                id="bl-stat"
                value={resultStatus}
                onChange={(e) => setResultStatus(e.target.value as BacklogRecord['resultStatus'])}
              >
                <option value="ACTIVE">Active Backlog</option>
                <option value="APPEARED_AWAITING">Appeared (Awaiting Result)</option>
                <option value="CLEARED">Cleared</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="bl-exam">Supplementary Exam Date</Label>
              <Input
                id="bl-exam"
                type="date"
                value={supplementaryExamDate}
                onChange={(e) => setSupplementaryExamDate(e.target.value)}
              />
            </div>
            {resultStatus === 'CLEARED' && (
              <div className="sm:col-span-2">
                <Label htmlFor="bl-clr">Clearance Date</Label>
                <Input
                  id="bl-clr"
                  type="date"
                  value={clearanceDate}
                  onChange={(e) => setClearanceDate(e.target.value)}
                />
              </div>
            )}
          </div>
          <div>
            <Label htmlFor="bl-notes">Notes</Label>
            <Textarea id="bl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await db.backlogs.delete(deleteTarget.id);
            toast.success('Backlog record deleted.');
          }
        }}
        title="Delete Backlog Entry?"
        description={`Remove "${deleteTarget?.subjectName}" from backlog tracker?`}
      />
    </div>
  );
};
