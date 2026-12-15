import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { calculateOverallCgpa, calculateRequiredFutureSgpa } from '@/utils/calculations';
import { SEMESTERS, SemesterCode, SemesterGpaRecord } from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  PageHeader,
  Select,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { AlertTriangle, Calculator, Info, Sparkles } from 'lucide-react';

export const GpaCalculatorPage: React.FC = () => {
  const { activeRuleSet, settings } = useAppContext();

  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const gpaRecords = useLiveQuery(() => db.semesterGpa.toArray(), [], []);

  const [selectedSem, setSelectedSem] = useState<SemesterCode>('S1');
  const [targetCgpa, setTargetCgpa] = useState(String(settings?.targetCgpa ?? 8.0));
  const [remainingCreditsInput, setRemainingCreditsInput] = useState('24');

  // What-If simulator map: subjectId -> simulated grade
  const [whatIfGrades, setWhatIfGrades] = useState<Record<string, string>>({});

  const gpaRecordMap = useMemo(() => new Map(gpaRecords.map((r) => [r.semester, r])), [gpaRecords]);

  // Apply what-if grades on top of stored subjects for simulation preview
  const simulatedSubjects = useMemo(() => {
    return subjects.map((s) => {
      const sim = whatIfGrades[s.id];
      if (!sim) return s;
      return {
        ...s,
        obtainedGrade: sim,
        isPredictionGrade: true,
      };
    });
  }, [subjects, whatIfGrades]);

  const actualSummary = useMemo(
    () => calculateOverallCgpa(subjects, gpaRecords, activeRuleSet),
    [subjects, gpaRecords, activeRuleSet]
  );

  const simulatedSummary = useMemo(
    () => calculateOverallCgpa(simulatedSubjects, gpaRecords, activeRuleSet),
    [simulatedSubjects, gpaRecords, activeRuleSet]
  );

  const activeSemRecord = gpaRecordMap.get(selectedSem);
  const [manualSgpa, setManualSgpa] = useState('');
  const [manualCredits, setManualCredits] = useState('');
  const [manualPublished, setManualPublished] = useState(true);

  React.useEffect(() => {
    const rec = gpaRecordMap.get(selectedSem);
    setManualSgpa(rec?.manualSgpa !== undefined ? String(rec.manualSgpa) : '');
    setManualCredits(rec?.manualCredits !== undefined ? String(rec.manualCredits) : '');
    setManualPublished(rec?.isResultPublished ?? true);
  }, [selectedSem, gpaRecordMap]);

  const setSemesterMode = async (mode: 'SUBJECT_WISE' | 'MANUAL_SGPA') => {
    const existing = gpaRecordMap.get(selectedSem);
    const next: SemesterGpaRecord = {
      id: existing?.id ?? `gpa-${selectedSem}`,
      semester: selectedSem,
      mode,
      manualSgpa: mode === 'MANUAL_SGPA' && manualSgpa !== '' ? Number(manualSgpa) : existing?.manualSgpa,
      manualCredits:
        mode === 'MANUAL_SGPA' && manualCredits !== '' ? Number(manualCredits) : existing?.manualCredits,
      isResultPublished: manualPublished,
      updatedAt: new Date().toISOString(),
    };
    await db.semesterGpa.put(next);
    toast.success(`${selectedSem} calculation mode set to ${mode === 'MANUAL_SGPA' ? 'Manual SGPA' : 'Subject-wise'}.`);
  };

  const saveManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = Number(manualSgpa);
    const c = Number(manualCredits);
    const maxPt = Math.max(...activeRuleSet.gradeScale.map((g) => g.gradePoint), 10);

    if (!Number.isFinite(s) || s < 0 || s > maxPt) {
      toast.error(`SGPA must be between 0 and ${maxPt}.`);
      return;
    }
    if (!Number.isFinite(c) || c <= 0) {
      toast.error('Applicable semester credits must be greater than zero.');
      return;
    }

    const existing = gpaRecordMap.get(selectedSem);
    await db.semesterGpa.put({
      id: existing?.id ?? `gpa-${selectedSem}`,
      semester: selectedSem,
      mode: 'MANUAL_SGPA',
      manualSgpa: s,
      manualCredits: c,
      isResultPublished: manualPublished,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Saved manual SGPA for ${selectedSem}.`);
  };

  const updateSubjectGradeDirect = async (subjectId: string, grade: string, isPrediction: boolean) => {
    await db.subjects.update(subjectId, {
      obtainedGrade: grade || undefined,
      isPredictionGrade: grade ? isPrediction : false,
      status: grade && grade !== 'F' && !isPrediction ? 'COMPLETED' : undefined,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Updated grade.');
  };

  const baseCgpa = actualSummary.projectedCgpa ?? actualSummary.actualCgpa ?? 0;
  const completedCredits = actualSummary.projectedCreditsCompleted;
  const maxGradePoint = Math.max(...activeRuleSet.gradeScale.map((g) => g.gradePoint), 10);

  const targetResult = useMemo(
    () =>
      calculateRequiredFutureSgpa({
        currentCgpa: baseCgpa,
        completedCredits,
        targetCgpa: Number(targetCgpa) || 0,
        remainingCredits: Number(remainingCreditsInput) || 0,
        maxGradePoint,
      }),
    [baseCgpa, completedCredits, targetCgpa, remainingCreditsInput, maxGradePoint]
  );

  const chartData = actualSummary.semesterSummaries.map((s) => ({
    semester: s.semester,
    sgpa: s.sgpa ?? 0,
    credits: s.applicableCredits,
  }));

  const currentSemSubjects = subjects.filter((s) => s.semester === selectedSem && s.isCreditBearing);

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGPA, CGPA & What-If Simulator"
        description="Credit-weighted SGPA = Σ(Credits × Grade Points) / Σ(Applicable Credits). Predictions and actual official results are strictly separated."
        badge={
          <Badge variant={activeRuleSet.verificationStatus === 'UNVERIFIED_PRESET' ? 'warning' : 'success'}>
            {activeRuleSet.schemeName}
          </Badge>
        }
      />

      {/* Top CGPA Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Official / Actual CGPA</p>
            <p className="text-3xl font-bold tabular-nums mt-1">
              {actualSummary.actualCgpa !== null ? actualSummary.actualCgpa.toFixed(2) : '—'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {actualSummary.actualCreditsCompleted} verified credits completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Projected / With What-If CGPA</p>
            <p className="text-3xl font-bold tabular-nums text-primary mt-1">
              {simulatedSummary.projectedCgpa !== null
                ? simulatedSummary.projectedCgpa.toFixed(2)
                : '—'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Includes predicted grades &amp; active simulations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Personal Year-Wise GPA (Weighted)</p>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {actualSummary.yearWisePersonalGpa.map((yr) => (
                <div key={yr.yearLabel} className="flex justify-between">
                  <span className="text-muted-foreground">{yr.yearLabel.slice(0, 6)}:</span>
                  <strong className="tabular-nums">{yr.cgpa !== null ? yr.cgpa.toFixed(2) : '—'}</strong>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              Personal metric only unless defined by university.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Semester Entry & What-If Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle>Semester Input ({selectedSem})</CardTitle>
                <CardDescription>Choose Subject-wise grade entry or Manual SGPA/credit entry.</CardDescription>
              </div>
              <Select
                value={selectedSem}
                onChange={(e) => setSelectedSem(e.target.value as SemesterCode)}
                className="w-28 h-8 text-xs"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={(activeSemRecord?.mode ?? 'SUBJECT_WISE') === 'SUBJECT_WISE' ? 'default' : 'outline'}
                onClick={() => setSemesterMode('SUBJECT_WISE')}
              >
                Subject-wise Entry
              </Button>
              <Button
                size="sm"
                variant={activeSemRecord?.mode === 'MANUAL_SGPA' ? 'default' : 'outline'}
                onClick={() => setSemesterMode('MANUAL_SGPA')}
              >
                Manual SGPA Entry
              </Button>
            </div>

            {activeSemRecord?.mode === 'MANUAL_SGPA' ? (
              <form onSubmit={saveManualEntry} className="space-y-3 rounded-xl border border-border p-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="man-sgpa">Semester SGPA</Label>
                    <Input
                      id="man-sgpa"
                      type="number"
                      step="0.01"
                      min={0}
                      max={maxGradePoint}
                      value={manualSgpa}
                      onChange={(e) => setManualSgpa(e.target.value)}
                      placeholder="e.g. 8.45"
                    />
                  </div>
                  <div>
                    <Label htmlFor="man-cred">Total Applicable Credits</Label>
                    <Input
                      id="man-cred"
                      type="number"
                      step="0.5"
                      min={0.5}
                      value={manualCredits}
                      onChange={(e) => setManualCredits(e.target.value)}
                      placeholder="e.g. 21"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualPublished}
                    onChange={(e) => setManualPublished(e.target.checked)}
                  />
                  Official published result (uncheck if predicted)
                </label>
                <div>
                  <Button type="submit" size="sm">Save Manual {selectedSem} SGPA</Button>
                </div>
              </form>
            ) : currentSemSubjects.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-xl">
                No credit-bearing subjects found for {selectedSem}. Add subjects under Academics or switch to Manual SGPA Entry.
              </p>
            ) : (
              <div className="space-y-2.5">
                {currentSemSubjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-border"
                  >
                    <div className="col-span-5 min-w-0">
                      <p className="text-xs font-semibold truncate">{sub.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {sub.code || 'No code'} · {sub.credits} cr
                      </p>
                    </div>
                    <div className="col-span-4">
                      <Select
                        value={sub.obtainedGrade || ''}
                        onChange={(e) =>
                          updateSubjectGradeDirect(sub.id, e.target.value, Boolean(sub.isPredictionGrade))
                        }
                        className="h-8 text-xs"
                        aria-label={`Actual grade for ${sub.name}`}
                      >
                        <option value="">Actual Grade...</option>
                        {activeRuleSet.gradeScale.map((g) => (
                          <option key={g.grade} value={g.grade}>
                            {g.grade} ({g.gradePoint})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="col-span-3">
                      <Select
                        value={whatIfGrades[sub.id] || ''}
                        onChange={(e) =>
                          setWhatIfGrades({ ...whatIfGrades, [sub.id]: e.target.value })
                        }
                        className="h-8 text-xs border-dashed"
                        aria-label={`What-if grade for ${sub.name}`}
                      >
                        <option value="">What-If</option>
                        {activeRuleSet.gradeScale.map((g) => (
                          <option key={g.grade} value={g.grade}>
                            Sim: {g.grade}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
                {Object.values(whatIfGrades).some(Boolean) && (
                  <Button variant="ghost" size="sm" onClick={() => setWhatIfGrades({})}>
                    <Sparkles className="w-3.5 h-3.5" />
                    Clear What-If Simulations
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Target CGPA Feasibility Card */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" />
              Target CGPA Planner
            </CardTitle>
            <CardDescription>
              Compute required future SGPA across your remaining credits.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="tgt-cgpa">Desired CGPA</Label>
                <Input
                  id="tgt-cgpa"
                  type="number"
                  step="0.05"
                  min={0}
                  max={maxGradePoint}
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="rem-cred">Remaining Credits</Label>
                <Input
                  id="rem-cred"
                  type="number"
                  min={0}
                  value={remainingCreditsInput}
                  onChange={(e) => setRemainingCreditsInput(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Required Future SGPA</span>
                <Badge variant={targetResult.feasible ? 'success' : 'danger'}>
                  {targetResult.feasible ? 'Feasible' : 'Infeasible'}
                </Badge>
              </div>
              <p className="text-2xl font-bold tabular-nums">
                {targetResult.requiredFutureSgpa !== null
                  ? targetResult.requiredFutureSgpa.toFixed(2)
                  : '—'}
              </p>
              {targetResult.reason && (
                <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  {targetResult.reason}
                </p>
              )}
            </div>

            <div className="text-[11px] text-muted-foreground flex items-start gap-2 pt-1">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                You can customize the grade scale and rules under Settings → Academic Regulations.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Semester Comparison Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Semester Comparison</CardTitle>
          <CardDescription>Recorded SGPA across S1–S8</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="semester" className="text-xs" />
              <YAxis domain={[0, maxGradePoint]} className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="sgpa" name="SGPA" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
