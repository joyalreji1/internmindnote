import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import {
  calculateOverallAttendance,
  calculateOverallCgpa,
  calculateSubjectAttendance,
  calculateInternalMarksSummary,
} from '@/utils/calculations';
import { formatBytes, formatDate } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  ProgressBar,
} from '@/components/ui/primitives';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calculator,
  Calendar,
  FileBadge,
  FileText,
  FolderKanban,
  Plus,
  TrendingUp,
  UserCheck,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { profile, settings, activeRuleSet, activeSemester } = useAppContext();
  const prefersReducedMotion = useReducedMotion();

  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const internalMarks = useLiveQuery(() => db.internalMarks.toArray(), [], []);
  const attendanceEntries = useLiveQuery(() => db.attendanceEntries.toArray(), [], []);
  const attendanceConfigs = useLiveQuery(() => db.attendanceConfigs.toArray(), [], []);
  const gpaRecords = useLiveQuery(() => db.semesterGpa.toArray(), [], []);
  const activities = useLiveQuery(() => db.activities.toArray(), [], []);
  const backlogs = useLiveQuery(() => db.backlogs.toArray(), [], []);
  const plannerItems = useLiveQuery(() => db.plannerItems.toArray(), [], []);
  const documents = useLiveQuery(() => db.documents.toArray(), [], []);

  const cgpaSummary = useMemo(
    () => calculateOverallCgpa(subjects, gpaRecords, activeRuleSet),
    [subjects, gpaRecords, activeRuleSet]
  );

  const latestSemSummary = useMemo(() => {
    const withSgpa = cgpaSummary.semesterSummaries.filter((s) => s.sgpa !== null);
    if (activeSemester !== 'ALL') {
      const selected = cgpaSummary.semesterSummaries.find((s) => s.semester === activeSemester);
      if (selected && selected.sgpa !== null) return selected;
    }
    return withSgpa[withSgpa.length - 1] ?? null;
  }, [cgpaSummary.semesterSummaries, activeSemester]);

  const scopedSubjects = useMemo(
    () =>
      activeSemester === 'ALL'
        ? subjects
        : subjects.filter((s) => s.semester === activeSemester),
    [subjects, activeSemester]
  );

  const attendanceBySubject = useMemo(() => {
    const cfgMap = new Map(attendanceConfigs.map((c) => [c.subjectId, c]));
    const defaultTarget = settings?.globalAttendanceTarget ?? activeRuleSet.attendanceMinimumPercent;
    return scopedSubjects.map((sub) => {
      const subEntries = attendanceEntries.filter((e) => e.subjectId === sub.id);
      const summary = calculateSubjectAttendance(sub.id, subEntries, cfgMap.get(sub.id), defaultTarget);
      return { subject: sub, summary };
    });
  }, [scopedSubjects, attendanceEntries, attendanceConfigs, settings?.globalAttendanceTarget, activeRuleSet.attendanceMinimumPercent]);

  const overallAttendance = useMemo(
    () => calculateOverallAttendance(attendanceBySubject.map((x) => x.summary)),
    [attendanceBySubject]
  );

  const internalProgressData = useMemo(() => {
    const markMap = new Map(internalMarks.map((m) => [m.subjectId, m]));
    return scopedSubjects
      .filter((s) => s.internalMaxMarks > 0)
      .map((s) => {
        const calc = calculateInternalMarksSummary(s, markMap.get(s.id), activeRuleSet);
        return {
          name: s.code || s.name.slice(0, 12),
          obtained: calc.obtainedInternal,
          max: calc.subjectInternalMax,
          progress: calc.progressPercent,
        };
      });
  }, [scopedSubjects, internalMarks, activeRuleSet]);

  const avgInternalProgress = useMemo(() => {
    if (internalProgressData.length === 0) return null;
    const sum = internalProgressData.reduce((acc, item) => acc + item.progress, 0);
    return Number((sum / internalProgressData.length).toFixed(1));
  }, [internalProgressData]);

  const activityTotals = useMemo(() => {
    const claimed = activities.reduce((sum, a) => sum + (a.claimedPoints || 0), 0);
    const approved = activities
      .filter((a) => a.approvalStatus === 'VERIFIED')
      .reduce((sum, a) => sum + (a.approvedPoints || 0), 0);
    const target =
      profile?.entryMode === 'LATERAL'
        ? activeRuleSet.activityPointsRequiredLateral
        : activeRuleSet.activityPointsRequiredRegular;
    return { claimed, approved, target };
  }, [activities, profile?.entryMode, activeRuleSet]);

  const activeBacklogsCount = useMemo(
    () => backlogs.filter((b) => b.resultStatus !== 'CLEARED').length,
    [backlogs]
  );

  const upcomingDeadlines = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return plannerItems
      .filter((p) => !p.completed && (p.date ? p.date >= today : true))
      .sort((a, b) => (a.date || '9999-12-31').localeCompare(b.date || '9999-12-31'))
      .slice(0, 5);
  }, [plannerItems]);

  const recentDocuments = useMemo(
    () => [...documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4),
    [documents]
  );

  const gpaTrendData = useMemo(() => {
    let runningWeighted = 0;
    let runningCredits = 0;
    return cgpaSummary.semesterSummaries.map((s) => {
      if (s.sgpa !== null && s.applicableCredits > 0) {
        runningWeighted += s.sgpa * s.applicableCredits;
        runningCredits += s.applicableCredits;
      }
      return {
        semester: s.semester,
        sgpa: s.sgpa,
        cgpa: runningCredits > 0 ? Number((runningWeighted / runningCredits).toFixed(2)) : null,
      };
    });
  }, [cgpaSummary.semesterSummaries]);

  const attendanceChartData = useMemo(
    () =>
      attendanceBySubject
        .filter((x) => x.summary.percentage !== null)
        .map((x) => ({
          name: x.subject.code || x.subject.name.slice(0, 10),
          percentage: x.summary.percentage ?? 0,
        })),
    [attendanceBySubject]
  );

  const motionProps = prefersReducedMotion
    ? {}
    : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 } };

  return (
    <motion.div {...motionProps} className="space-y-6">
      <PageHeader
        title={`Welcome back${profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}`}
        description={`${profile?.branch || 'KTU B.Tech'} · ${profile?.college || 'Personal Workspace'} · ${activeRuleSet.schemeName}`}
        badge={
          <Badge variant={activeRuleSet.verificationStatus === 'UNVERIFIED_PRESET' ? 'warning' : 'success'}>
            {activeRuleSet.verificationStatus === 'UNVERIFIED_PRESET' ? 'Preset Rules (Unverified)' : 'Verified Rules'}
          </Badge>
        }
        actions={
          <>
            <Link to="/attendance">
              <Button variant="outline" size="sm">
                <UserCheck className="w-3.5 h-3.5" />
                Log Attendance
              </Button>
            </Link>
            <Link to="/academics">
              <Button size="sm">
                <Plus className="w-3.5 h-3.5" />
                Add Subject / Marks
              </Button>
            </Link>
          </>
        }
      />

      {/* Quick Action Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { to: '/attendance', label: 'Add Attendance', icon: UserCheck },
          { to: '/academics', label: 'Internal Marks', icon: BookOpen },
          { to: '/activity-points', label: 'Add Activity', icon: Award },
          { to: '/certificates', label: 'Upload Certificate', icon: FileBadge },
          { to: '/projects', label: 'New Project', icon: FolderKanban },
          { to: '/planner', label: 'Add Deadline', icon: Calendar },
          { to: '/gpa', label: 'Calculate SGPA', icon: Calculator },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-primary" />
              {action.label}
            </Link>
          );
        })}
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Current CGPA</span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {cgpaSummary.actualCgpa !== null
                  ? cgpaSummary.actualCgpa.toFixed(2)
                  : cgpaSummary.projectedCgpa !== null
                    ? cgpaSummary.projectedCgpa.toFixed(2)
                    : '—'}
              </span>
              {cgpaSummary.projectedCgpa !== null && cgpaSummary.actualCgpa === null && (
                <Badge variant="warning">Predicted</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {latestSemSummary && latestSemSummary.sgpa !== null
                ? `Latest ${latestSemSummary.semester}: ${latestSemSummary.sgpa.toFixed(2)} SGPA`
                : 'Add grades or manual SGPA to compute'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Overall Attendance ({activeSemester})</span>
              <UserCheck className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {overallAttendance.percentage !== null ? `${overallAttendance.percentage}%` : '—'}
              </span>
              {overallAttendance.percentage !== null && (
                <Badge
                  variant={
                    overallAttendance.percentage <
                    (settings?.globalAttendanceTarget ?? activeRuleSet.attendanceMinimumPercent)
                      ? 'danger'
                      : 'success'
                  }
                >
                  {overallAttendance.percentage <
                  (settings?.globalAttendanceTarget ?? activeRuleSet.attendanceMinimumPercent)
                    ? 'Below Target'
                    : 'On Track'}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 tabular-nums">
              {overallAttendance.totalConducted > 0
                ? `${overallAttendance.totalAttended} / ${overallAttendance.totalConducted} classes attended`
                : 'No attendance entries recorded yet'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Activity Points</span>
              <Award className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {activityTotals.approved}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                / {activityTotals.target} req ({activityTotals.claimed} claimed)
              </span>
            </div>
            <ProgressBar value={activityTotals.approved} max={activityTotals.target} className="mt-2.5" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Credits &amp; Backlogs</span>
              <AlertTriangle className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {cgpaSummary.projectedCreditsCompleted}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                earned · {cgpaSummary.pendingCredits} pending
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {activeBacklogsCount} active backlog{activeBacklogsCount === 1 ? '' : 's'}
              {avgInternalProgress !== null ? ` · ${avgInternalProgress}% avg internals` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>SGPA &amp; CGPA Trend (S1–S8)</CardTitle>
            <CardDescription>
              Credit-weighted semester progression calculated strictly from your recorded grades.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {gpaTrendData.some((d) => d.sgpa !== null) ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gpaTrendData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="semester" className="text-xs" />
                  <YAxis domain={[0, 10]} className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="sgpa" name="SGPA" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                  <Line type="monotone" dataKey="cgpa" name="Cumulative CGPA" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground text-center px-4">
                Add subjects &amp; grades in Academics or enter semester SGPA in GPA Calculator to view your progression curve.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subject Attendance &amp; Internal Marks</CardTitle>
            <CardDescription>
              Live attendance percentages across {activeSemester} subjects.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {attendanceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceChartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis domain={[0, 100]} className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="percentage" name="Attendance %" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground text-center px-4">
                Record subject attendance sessions in Attendance to inspect per-subject percentages.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Internal Progress, Deadlines, Recent Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Internal Mark Progress</CardTitle>
            <CardDescription>Scored internal percentage across active subjects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {internalProgressData.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No internal assessment components recorded yet.
              </p>
            ) : (
              internalProgressData.slice(0, 5).map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground truncate">{item.name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {item.obtained} / {item.max} ({item.progress}%)
                    </span>
                  </div>
                  <ProgressBar value={item.progress} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>Exams, assignments &amp; project milestones</CardDescription>
            </div>
            <Link to="/planner" className="text-xs font-medium text-primary hover:underline">
              Open Planner
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No pending exams or deadlines scheduled.
              </p>
            ) : (
              upcomingDeadlines.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/30"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.type} · {formatDate(item.date)}
                    </p>
                  </div>
                  <Badge variant={item.priority === 'HIGH' ? 'danger' : 'secondary'}>
                    {item.priority}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Documents</CardTitle>
              <CardDescription>Locally stored syllabus, notes &amp; records</CardDescription>
            </div>
            <Link to="/documents" className="text-xs font-medium text-primary hover:underline">
              Vault
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentDocuments.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents yet"
                description="Upload syllabus PDFs, notes, or lab records in Documents."
              />
            ) : (
              recentDocuments.map((doc) => (
                <Link
                  key={doc.id}
                  to="/documents"
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border hover:bg-muted/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{doc.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {doc.semester} · {formatBytes(doc.fileRef.sizeBytes)}
                    </p>
                  </div>
                  <Badge variant="outline">{doc.category}</Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};
