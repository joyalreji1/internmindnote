import {
  AcademicRuleSet,
  AttendanceEntry,
  AttendanceSubjectConfig,
  InternalMarkRecord,
  SemesterCode,
  SemesterGpaRecord,
  SEMESTERS,
  Subject,
} from '@/types/academic';

export type AttendanceStatusLabel = 'NO_CLASSES' | 'SAFE' | 'WARNING' | 'SHORTAGE' | 'INVALID';

export interface SubjectAttendanceSummary {
  subjectId: string;
  conducted: number;
  attended: number;
  missed: number;
  percentage: number | null;
  targetPercent: number;
  status: AttendanceStatusLabel;
  classesRequiredToReachTarget: number;
  permissibleFutureAbsences: number;
  validationError?: string;
}

export function calculateSubjectAttendance(
  subjectId: string,
  entries: AttendanceEntry[],
  config?: AttendanceSubjectConfig,
  defaultTargetPercent = 75
): SubjectAttendanceSummary {
  const rawTarget = config?.targetPercent ?? defaultTargetPercent;
  const targetPercent = Math.min(Math.max(rawTarget, 1), 100);
  const baseConducted = Math.max(0, config?.initialConducted ?? 0);
  const baseAttended = Math.max(0, config?.initialAttended ?? 0);

  let entryAttended = 0;
  for (const e of entries) {
    if (e.status === 'PRESENT') entryAttended += 1;
  }

  const conducted = baseConducted + entries.length;
  const attended = baseAttended + entryAttended;
  const missed = Math.max(0, conducted - attended);

  if (baseAttended > baseConducted || attended > conducted) {
    return {
      subjectId,
      conducted,
      attended,
      missed: 0,
      percentage: null,
      targetPercent,
      status: 'INVALID',
      classesRequiredToReachTarget: 0,
      permissibleFutureAbsences: 0,
      validationError: 'Attended classes cannot exceed conducted classes.',
    };
  }

  if (conducted === 0) {
    return {
      subjectId,
      conducted: 0,
      attended: 0,
      missed: 0,
      percentage: null,
      targetPercent,
      status: 'NO_CLASSES',
      classesRequiredToReachTarget: 0,
      permissibleFutureAbsences: 0,
    };
  }

  const percentage = (attended / conducted) * 100;
  const targetRatio = targetPercent / 100;

  let classesRequiredToReachTarget = 0;
  let permissibleFutureAbsences = 0;

  if (percentage < targetPercent) {
    if (targetRatio >= 1) {
      classesRequiredToReachTarget = Infinity;
    } else {
      // Solve (attended + x) / (conducted + x) >= targetRatio => x >= (targetRatio * conducted - attended) / (1 - targetRatio)
      const needed = (targetRatio * conducted - attended) / (1 - targetRatio);
      classesRequiredToReachTarget = Math.max(0, Math.ceil(needed - 1e-9));
    }
  } else if (targetRatio > 0) {
    // Solve attended / (conducted + y) >= targetRatio => y <= attended / targetRatio - conducted
    const canMiss = attended / targetRatio - conducted;
    permissibleFutureAbsences = Math.max(0, Math.floor(canMiss + 1e-9));
  }

  let status: AttendanceStatusLabel = 'SAFE';
  if (percentage < targetPercent) {
    status = 'SHORTAGE';
  } else if (percentage < targetPercent + 5) {
    status = 'WARNING';
  }

  return {
    subjectId,
    conducted,
    attended,
    missed,
    percentage: Number(percentage.toFixed(2)),
    targetPercent,
    status,
    classesRequiredToReachTarget,
    permissibleFutureAbsences,
  };
}

export interface OverallAttendanceSummary {
  totalConducted: number;
  totalAttended: number;
  totalMissed: number;
  percentage: number | null;
}

export function calculateOverallAttendance(
  summaries: SubjectAttendanceSummary[]
): OverallAttendanceSummary {
  let totalConducted = 0;
  let totalAttended = 0;
  let totalMissed = 0;

  for (const s of summaries) {
    if (s.status === 'INVALID') continue;
    totalConducted += s.conducted;
    totalAttended += s.attended;
    totalMissed += s.missed;
  }

  return {
    totalConducted,
    totalAttended,
    totalMissed,
    percentage: totalConducted > 0 ? Number(((totalAttended / totalConducted) * 100).toFixed(2)) : null,
  };
}

export interface InternalMarkSummary {
  subjectId: string;
  obtainedInternal: number;
  recordedComponentMax: number;
  subjectInternalMax: number;
  subjectExternalMax: number;
  progressPercent: number;
  minExternalToPass: number | null;
  externalPassFeasible: boolean;
  warnings: string[];
}

export function calculateInternalMarksSummary(
  subject: Subject,
  record: InternalMarkRecord | undefined,
  ruleSet: AcademicRuleSet,
  expectedExternalMarks?: number
): InternalMarkSummary & { predictedTotalPercent?: number; predictedGrade?: string } {
  const warnings: string[] = [];
  const components = record?.components ?? [];

  let rawObtained = 0;
  let recordedComponentMax = 0;
  for (const c of components) {
    const safeMax = Math.max(0, c.max);
    const safeObtained = Math.max(0, c.obtained);
    if (safeObtained > safeMax) {
      warnings.push(`"${c.label}" marks (${safeObtained}) exceed component max (${safeMax}).`);
    }
    rawObtained += Math.min(safeObtained, safeMax || safeObtained);
    recordedComponentMax += safeMax;
  }

  const subjectInternalMax = Math.max(0, subject.internalMaxMarks);
  const subjectExternalMax = Math.max(0, subject.externalMaxMarks);

  // If component max sum differs from subjectInternalMax, scale proportionally; otherwise direct sum
  let obtainedInternal = rawObtained;
  if (recordedComponentMax > 0 && subjectInternalMax > 0 && recordedComponentMax !== subjectInternalMax) {
    obtainedInternal = (rawObtained / recordedComponentMax) * subjectInternalMax;
  } else if (subjectInternalMax > 0) {
    obtainedInternal = Math.min(rawObtained, subjectInternalMax);
  }

  const progressPercent =
    subjectInternalMax > 0
      ? Number(Math.min(100, (obtainedInternal / subjectInternalMax) * 100).toFixed(1))
      : 0;

  let minExternalToPass: number | null = null;
  let externalPassFeasible = true;

  if (subjectExternalMax > 0) {
    const totalMax = subjectInternalMax + subjectExternalMax;
    const minFromExternalRule = (ruleSet.externalPassMinPercent / 100) * subjectExternalMax;
    const minFromOverallRule = Math.max(0, (ruleSet.overallPassMinPercent / 100) * totalMax - obtainedInternal);
    const rawMin = Math.max(minFromExternalRule, minFromOverallRule);
    minExternalToPass = Number(Math.ceil(rawMin * 100) / 100);
    if (minExternalToPass > subjectExternalMax) {
      externalPassFeasible = false;
      warnings.push(
        `Even 100% in external (${subjectExternalMax}) may not satisfy ${ruleSet.overallPassMinPercent}% overall pass threshold.`
      );
    }
  }

  if (obtainedInternal < subjectInternalMax * 0.45 && components.length > 0) {
    warnings.push('Internal score is currently below 45% — requires strong external performance.');
  }

  let predictedTotalPercent: number | undefined;
  let predictedGrade: string | undefined;

  if (
    expectedExternalMarks !== undefined &&
    Number.isFinite(expectedExternalMarks) &&
    subjectInternalMax + subjectExternalMax > 0
  ) {
    const clampedExternal = Math.min(Math.max(0, expectedExternalMarks), subjectExternalMax);
    const totalScore = obtainedInternal + clampedExternal;
    const pct = (totalScore / (subjectInternalMax + subjectExternalMax)) * 100;
    predictedTotalPercent = Number(pct.toFixed(2));

    const externalPct = subjectExternalMax > 0 ? (clampedExternal / subjectExternalMax) * 100 : 100;
    if (subjectExternalMax > 0 && externalPct < ruleSet.externalPassMinPercent) {
      predictedGrade = 'F';
    } else {
      const sorted = [...ruleSet.gradeScale].sort((a, b) => b.minPercentage - a.minPercentage);
      predictedGrade = sorted.find((g) => pct >= g.minPercentage)?.grade ?? 'F';
    }
  }

  return {
    subjectId: subject.id,
    obtainedInternal: Number(obtainedInternal.toFixed(2)),
    recordedComponentMax,
    subjectInternalMax,
    subjectExternalMax,
    progressPercent,
    minExternalToPass,
    externalPassFeasible,
    warnings,
    predictedTotalPercent,
    predictedGrade,
  };
}

export interface SemesterGpaSummary {
  semester: SemesterCode;
  mode: 'SUBJECT_WISE' | 'MANUAL_SGPA';
  sgpa: number | null;
  applicableCredits: number;
  earnedCredits: number;
  pendingCredits: number;
  hasPredictions: boolean;
  isResultPublished: boolean;
  warnings: string[];
}

export function calculateSemesterSgpa(
  semester: SemesterCode,
  subjects: Subject[],
  record: SemesterGpaRecord | undefined,
  ruleSet: AcademicRuleSet
): SemesterGpaSummary {
  const semSubjects = subjects.filter((s) => s.semester === semester && s.status !== 'DROPPED');
  const creditSubjects = semSubjects.filter((s) => s.isCreditBearing && s.credits > 0);
  const warnings: string[] = [];

  if (record?.mode === 'MANUAL_SGPA') {
    const manualCredits = Math.max(0, record.manualCredits ?? 0);
    const manualSgpa = record.manualSgpa;
    const maxPoint = Math.max(...ruleSet.gradeScale.map((g) => g.gradePoint), 10);

    if (manualSgpa === undefined || manualCredits <= 0) {
      if (manualSgpa !== undefined && manualCredits === 0) {
        warnings.push('Total semester credits must be greater than zero.');
      }
      return {
        semester,
        mode: 'MANUAL_SGPA',
        sgpa: null,
        applicableCredits: 0,
        earnedCredits: 0,
        pendingCredits: creditSubjects.reduce((sum, s) => sum + s.credits, 0),
        hasPredictions: !record.isResultPublished,
        isResultPublished: record.isResultPublished,
        warnings,
      };
    }

    if (manualSgpa < 0 || manualSgpa > maxPoint) {
      warnings.push(`SGPA ${manualSgpa} falls outside 0–${maxPoint}.`);
      return {
        semester,
        mode: 'MANUAL_SGPA',
        sgpa: null,
        applicableCredits: 0,
        earnedCredits: 0,
        pendingCredits: 0,
        hasPredictions: !record.isResultPublished,
        isResultPublished: record.isResultPublished,
        warnings,
      };
    }

    return {
      semester,
      mode: 'MANUAL_SGPA',
      sgpa: Number(manualSgpa.toFixed(2)),
      applicableCredits: manualCredits,
      earnedCredits: manualCredits,
      pendingCredits: 0,
      hasPredictions: !record.isResultPublished,
      isResultPublished: record.isResultPublished,
      warnings,
    };
  }

  let totalWeightedPoints = 0;
  let applicableCredits = 0;
  let earnedCredits = 0;
  let pendingCredits = 0;
  let hasPredictions = false;

  const gradeMap = new Map(ruleSet.gradeScale.map((g) => [g.grade.toUpperCase(), g]));

  for (const subj of creditSubjects) {
    if (!subj.obtainedGrade) {
      pendingCredits += subj.credits;
      continue;
    }

    const gradeEntry = gradeMap.get(subj.obtainedGrade.toUpperCase());
    if (!gradeEntry) {
      warnings.push(`Unrecognized grade "${subj.obtainedGrade}" on ${subj.code || subj.name}.`);
      pendingCredits += subj.credits;
      continue;
    }

    if (subj.isPredictionGrade) {
      hasPredictions = true;
    }

    applicableCredits += subj.credits;
    totalWeightedPoints += subj.credits * gradeEntry.gradePoint;

    if (gradeEntry.countsAsPass && subj.status !== 'BACKLOG') {
      earnedCredits += subj.credits;
    } else {
      pendingCredits += subj.credits;
    }
  }

  const sgpa =
    applicableCredits > 0 ? Number((totalWeightedPoints / applicableCredits).toFixed(2)) : null;

  return {
    semester,
    mode: 'SUBJECT_WISE',
    sgpa,
    applicableCredits,
    earnedCredits,
    pendingCredits,
    hasPredictions,
    isResultPublished: record?.isResultPublished ?? (!hasPredictions && sgpa !== null),
    warnings,
  };
}

export interface OverallCgpaSummary {
  actualCgpa: number | null;
  projectedCgpa: number | null;
  actualCreditsCompleted: number;
  projectedCreditsCompleted: number;
  pendingCredits: number;
  semesterSummaries: SemesterGpaSummary[];
  yearWisePersonalGpa: Array<{
    yearLabel: string;
    cgpa: number | null;
    credits: number;
    includesPredictions: boolean;
  }>;
}

export function calculateOverallCgpa(
  subjects: Subject[],
  gpaRecords: SemesterGpaRecord[],
  ruleSet: AcademicRuleSet
): OverallCgpaSummary {
  const recordBySem = new Map(gpaRecords.map((r) => [r.semester, r]));
  const semesterSummaries = SEMESTERS.map((sem) =>
    calculateSemesterSgpa(sem, subjects, recordBySem.get(sem), ruleSet)
  );

  let actualWeighted = 0;
  let actualApplicable = 0;
  let actualCreditsCompleted = 0;

  let projectedWeighted = 0;
  let projectedApplicable = 0;
  let projectedCreditsCompleted = 0;

  let pendingCredits = 0;

  for (const sem of semesterSummaries) {
    pendingCredits += sem.pendingCredits;

    if (sem.sgpa !== null && sem.applicableCredits > 0) {
      projectedWeighted += sem.sgpa * sem.applicableCredits;
      projectedApplicable += sem.applicableCredits;
      projectedCreditsCompleted += sem.earnedCredits;

      if (!sem.hasPredictions) {
        actualWeighted += sem.sgpa * sem.applicableCredits;
        actualApplicable += sem.applicableCredits;
        actualCreditsCompleted += sem.earnedCredits;
      }
    }
  }

  const yearPairs: Array<{ label: string; sems: [SemesterCode, SemesterCode] }> = [
    { label: 'Year 1 (S1–S2)', sems: ['S1', 'S2'] },
    { label: 'Year 2 (S3–S4)', sems: ['S3', 'S4'] },
    { label: 'Year 3 (S5–S6)', sems: ['S5', 'S6'] },
    { label: 'Year 4 (S7–S8)', sems: ['S7', 'S8'] },
  ];

  const yearWisePersonalGpa = yearPairs.map((yr) => {
    let w = 0;
    let c = 0;
    let includesPredictions = false;
    for (const sCode of yr.sems) {
      const s = semesterSummaries.find((x) => x.semester === sCode);
      if (s && s.sgpa !== null && s.applicableCredits > 0) {
        w += s.sgpa * s.applicableCredits;
        c += s.applicableCredits;
        if (s.hasPredictions) includesPredictions = true;
      }
    }
    return {
      yearLabel: yr.label,
      cgpa: c > 0 ? Number((w / c).toFixed(2)) : null,
      credits: c,
      includesPredictions,
    };
  });

  return {
    actualCgpa: actualApplicable > 0 ? Number((actualWeighted / actualApplicable).toFixed(2)) : null,
    projectedCgpa:
      projectedApplicable > 0 ? Number((projectedWeighted / projectedApplicable).toFixed(2)) : null,
    actualCreditsCompleted,
    projectedCreditsCompleted,
    pendingCredits,
    semesterSummaries,
    yearWisePersonalGpa,
  };
}

export interface TargetCgpaResult {
  feasible: boolean;
  requiredFutureSgpa: number | null;
  reason?: string;
}

export function calculateRequiredFutureSgpa(params: {
  currentCgpa: number;
  completedCredits: number;
  targetCgpa: number;
  remainingCredits: number;
  maxGradePoint?: number;
}): TargetCgpaResult {
  const { currentCgpa, completedCredits, targetCgpa, remainingCredits, maxGradePoint = 10 } = params;

  if (targetCgpa < 0 || targetCgpa > maxGradePoint) {
    return {
      feasible: false,
      requiredFutureSgpa: null,
      reason: `Target CGPA must be between 0 and ${maxGradePoint}.`,
    };
  }

  if (remainingCredits <= 0) {
    const alreadyMet = completedCredits > 0 && currentCgpa >= targetCgpa;
    return {
      feasible: alreadyMet,
      requiredFutureSgpa: null,
      reason:
        completedCredits <= 0
          ? 'Add completed or pending credit subjects to evaluate a target CGPA.'
          : alreadyMet
            ? 'Target CGPA is already achieved with current credits.'
            : 'No remaining credits available to raise CGPA.',
    };
  }

  const totalCredits = completedCredits + remainingCredits;
  const required = (targetCgpa * totalCredits - currentCgpa * completedCredits) / remainingCredits;
  const rounded = Number(required.toFixed(2));

  if (required > maxGradePoint) {
    return {
      feasible: false,
      requiredFutureSgpa: rounded,
      reason: `Requires ${rounded} SGPA in remaining ${remainingCredits} credits, exceeding max ${maxGradePoint}.0.`,
    };
  }

  if (required <= 0) {
    return {
      feasible: true,
      requiredFutureSgpa: 0,
      reason: 'Target already secured if all remaining credits are passed cleanly.',
    };
  }

  return {
    feasible: true,
    requiredFutureSgpa: rounded,
  };
}
