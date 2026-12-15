import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import {
  calculateOverallAttendance,
  calculateSubjectAttendance,
} from '@/utils/calculations';
import { formatDate, todayISO } from '@/lib/utils';
import { AttendanceEntry, AttendanceStatus, SEMESTERS, SemesterCode, Subject } from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  ProgressBar,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { Calendar, CheckCircle2, History, Plus, Sliders, Trash2, UserCheck, XCircle } from 'lucide-react';

export const AttendancePage: React.FC = () => {
  const { activeSemester, settings, activeRuleSet, profile } = useAppContext();
  const [selectedSem, setSelectedSem] = useState<SemesterCode>(
    activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester
  );
  const [logDate, setLogDate] = useState(todayISO());
  const [historySubject, setHistorySubject] = useState<Subject | null>(null);
  const [configSubject, setConfigSubject] = useState<Subject | null>(null);

  const [cfgTarget, setCfgTarget] = useState('75');
  const [cfgConducted, setCfgConducted] = useState('0');
  const [cfgAttended, setCfgAttended] = useState('0');

  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const entries = useLiveQuery(() => db.attendanceEntries.toArray(), [], []);
  const configs = useLiveQuery(() => db.attendanceConfigs.toArray(), [], []);

  const semSubjects = useMemo(
    () => subjects.filter((s) => s.semester === selectedSem && s.status !== 'DROPPED'),
    [subjects, selectedSem]
  );

  const configMap = useMemo(() => new Map(configs.map((c) => [c.subjectId, c])), [configs]);
  const defaultTarget = settings?.globalAttendanceTarget ?? activeRuleSet.attendanceMinimumPercent;

  const subjectRows = useMemo(() => {
    return semSubjects.map((sub) => {
      const subEntries = entries
        .filter((e) => e.subjectId === sub.id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.sessionNumber - a.sessionNumber);
      const summary = calculateSubjectAttendance(
        sub.id,
        subEntries,
        configMap.get(sub.id),
        defaultTarget
      );
      return { subject: sub, entries: subEntries, summary };
    });
  }, [semSubjects, entries, configMap, defaultTarget]);

  const overall = useMemo(
    () => calculateOverallAttendance(subjectRows.map((r) => r.summary)),
    [subjectRows]
  );

  const logSession = async (subject: Subject, status: AttendanceStatus) => {
    if (!logDate) {
      toast.error('Please pick a valid date.');
      return;
    }
    const sameDayCount = entries.filter(
      (e) => e.subjectId === subject.id && e.date === logDate
    ).length;

    const entry: AttendanceEntry = {
      id: crypto.randomUUID(),
      subjectId: subject.id,
      semester: subject.semester,
      date: logDate,
      sessionNumber: sameDayCount + 1,
      status,
      createdAt: new Date().toISOString(),
    };
    await db.attendanceEntries.put(entry);
    toast.success(`Logged ${status.toLowerCase()} for ${subject.code || subject.name} on ${logDate} (Hour ${sameDayCount + 1}).`);
  };

  const toggleHistoryEntry = async (entry: AttendanceEntry) => {
    const nextStatus: AttendanceStatus = entry.status === 'PRESENT' ? 'ABSENT' : 'PRESENT';
    await db.attendanceEntries.update(entry.id, { status: nextStatus });
    toast.success(`Updated session to ${nextStatus}.`);
  };

  const deleteHistoryEntry = async (id: string) => {
    await db.attendanceEntries.delete(id);
    toast.success('Removed attendance log.');
  };

  const openConfig = (sub: Subject) => {
    const existing = configMap.get(sub.id);
    setConfigSubject(sub);
    setCfgTarget(String(existing?.targetPercent ?? defaultTarget));
    setCfgConducted(String(existing?.initialConducted ?? 0));
    setCfgAttended(String(existing?.initialAttended ?? 0));
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configSubject) return;
    const t = Number(cfgTarget);
    const c = Number(cfgConducted);
    const a = Number(cfgAttended);

    if (!Number.isFinite(t) || t <= 0 || t > 100) {
      toast.error('Target attendance must be between 1% and 100%.');
      return;
    }
    if (c < 0 || a < 0 || a > c) {
      toast.error('Initial attended classes cannot be negative or greater than conducted classes.');
      return;
    }

    await db.attendanceConfigs.put({
      subjectId: configSubject.id,
      targetPercent: t,
      initialConducted: c,
      initialAttended: a,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Updated attendance baseline & target for ${configSubject.name}.`);
    setConfigSubject(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Tracker"
        description="Track subject-wise conducted, attended, and missed classes. Overall percentage uses total attended / total conducted."
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="att-date" className="mb-0 whitespace-nowrap">
              Session Date:
            </Label>
            <Input
              id="att-date"
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="w-40 h-9"
            />
          </div>
        }
      />

      {/* Semester Tabs + Overall Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {SEMESTERS.map((sem) => (
            <button
              key={sem}
              onClick={() => setSelectedSem(sem)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedSem === sem
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted'
              }`}
            >
              {sem}
            </button>
          ))}
        </div>

        <Card className="px-4 py-2.5 flex items-center gap-4">
          <div>
            <p className="text-[11px] text-muted-foreground">Overall ({selectedSem})</p>
            <p className="text-lg font-bold tabular-nums text-foreground">
              {overall.percentage !== null ? `${overall.percentage}%` : '—'}
            </p>
          </div>
          <div className="h-7 w-px bg-border" />
          <div className="text-xs text-muted-foreground tabular-nums">
            {overall.totalAttended} attended / {overall.totalConducted} conducted
          </div>
        </Card>
      </div>

      {subjectRows.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title={`No subjects in ${selectedSem}`}
          description="Add subjects under Academics first to start logging daily attendance."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjectRows.map(({ subject, summary, entries: subEntries }) => (
            <Card key={subject.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {subject.code && <Badge variant="outline" className="font-mono">{subject.code}</Badge>}
                      <Badge
                        variant={
                          summary.status === 'SAFE'
                            ? 'success'
                            : summary.status === 'WARNING'
                              ? 'warning'
                              : summary.status === 'SHORTAGE' || summary.status === 'INVALID'
                                ? 'danger'
                                : 'secondary'
                        }
                      >
                        {summary.status === 'NO_CLASSES'
                          ? 'No Classes Yet'
                          : summary.status === 'SAFE'
                            ? 'Safe'
                            : summary.status === 'WARNING'
                              ? 'Warning Margin'
                              : summary.status === 'SHORTAGE'
                                ? 'Shortage'
                                : 'Invalid Counts'}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{subject.name}</CardTitle>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-2xl font-bold tabular-nums">
                      {summary.percentage !== null ? `${summary.percentage}%` : '—'}
                    </span>
                    <p className="text-[11px] text-muted-foreground">Target {summary.targetPercent}%</p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <ProgressBar
                  value={summary.percentage ?? 0}
                  barClassName={
                    summary.status === 'SHORTAGE'
                      ? 'bg-destructive'
                      : summary.status === 'WARNING'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }
                />

                <div className="grid grid-cols-3 gap-2 text-center rounded-lg bg-muted/40 p-2.5 text-xs">
                  <div>
                    <p className="text-muted-foreground">Conducted</p>
                    <p className="font-bold tabular-nums">{summary.conducted}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Attended</p>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {summary.attended}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Missed</p>
                    <p className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {summary.missed}
                    </p>
                  </div>
                </div>

                {summary.validationError ? (
                  <p className="text-xs text-destructive">{summary.validationError}</p>
                ) : summary.status === 'SHORTAGE' ? (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {Number.isFinite(summary.classesRequiredToReachTarget)
                      ? `Attend next ${summary.classesRequiredToReachTarget} consecutive class(es) to reach ${summary.targetPercent}%.`
                      : '100% target cannot be recovered mathematically after an absence.'}
                  </p>
                ) : summary.conducted > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    You can miss up to <strong>{summary.permissibleFutureAbsences}</strong> future class(es) and stay at or above {summary.targetPercent}%.
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => logSession(subject, 'PRESENT')}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Present
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => logSession(subject, 'ABSENT')}
                    >
                      <XCircle className="w-3.5 h-3.5 text-destructive" />
                      Absent
                    </Button>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setHistorySubject(subject)}
                      title="Session history"
                    >
                      <History className="w-3.5 h-3.5" />
                      {subEntries.length}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openConfig(subject)}
                      title="Target & starting counts"
                      aria-label="Configure attendance target"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* History Modal */}
      <Modal
        open={Boolean(historySubject)}
        onClose={() => setHistorySubject(null)}
        title={historySubject ? `Attendance Log — ${historySubject.name}` : 'Attendance Log'}
        description="Click a status badge to toggle Present/Absent or delete mistaken entries."
      >
        {historySubject && (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {entries
              .filter((e) => e.subjectId === historySubject.id)
              .sort((a, b) => b.date.localeCompare(a.date) || b.sessionNumber - a.sessionNumber)
              .map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-2.5 text-xs">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-medium">{formatDate(entry.date)}</span>
                    <span className="text-muted-foreground">Session #{entry.sessionNumber}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleHistoryEntry(entry)}>
                      <Badge variant={entry.status === 'PRESENT' ? 'success' : 'danger'}>
                        {entry.status}
                      </Badge>
                    </button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteHistoryEntry(entry.id)}
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            {entries.filter((e) => e.subjectId === historySubject.id).length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">
                No dated session entries recorded yet.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Baseline & Target Config Modal */}
      <Modal
        open={Boolean(configSubject)}
        onClose={() => setConfigSubject(null)}
        title={configSubject ? `Configure ${configSubject.name}` : 'Configure Subject'}
        description="Set a subject-specific attendance target or import prior conducted/attended counts."
      >
        <form onSubmit={saveConfig} className="space-y-4">
          <div>
            <Label htmlFor="cfg-target">Target Percentage (%) — User-Configurable</Label>
            <Input
              id="cfg-target"
              type="number"
              min={1}
              max={100}
              value={cfgTarget}
              onChange={(e) => setCfgTarget(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cfg-cond">Prior Conducted Classes</Label>
              <Input
                id="cfg-cond"
                type="number"
                min={0}
                value={cfgConducted}
                onChange={(e) => setCfgConducted(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="cfg-att">Prior Attended Classes</Label>
              <Input
                id="cfg-att"
                type="number"
                min={0}
                value={cfgAttended}
                onChange={(e) => setCfgAttended(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfigSubject(null)}>
              Cancel
            </Button>
            <Button type="submit">
              <Plus className="w-3.5 h-3.5" />
              Save Configuration
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
