import { describe, expect, it } from 'vitest';
import { DEFAULT_KTU_RULE_SETS } from '@/config/ktuRules';
import {
  calculateInternalMarksSummary,
  calculateOverallAttendance,
  calculateOverallCgpa,
  calculateRequiredFutureSgpa,
  calculateSemesterSgpa,
  calculateSubjectAttendance,
} from '@/utils/calculations';
import { AttendanceEntry, Subject } from '@/types/academic';

const rules = DEFAULT_KTU_RULE_SETS[0];

const makeSubject = (overrides: Partial<Subject>): Subject => ({
  id: 's1',
  semester: 'S1',
  code: 'CS101',
  name: 'Programming',
  credits: 4,
  category: 'THEORY',
  isCreditBearing: true,
  internalMaxMarks: 40,
  externalMaxMarks: 60,
  status: 'COMPLETED',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ...overrides,
});

describe('Academic Calculations — SGPA & CGPA', () => {
  it('computes credit-weighted SGPA and ignores non-credit courses', () => {
    const subs: Subject[] = [
      makeSubject({ id: '1', credits: 4, obtainedGrade: 'S' }), // 4 * 10 = 40
      makeSubject({ id: '2', credits: 3, obtainedGrade: 'A+' }), // 3 * 9 = 27
      makeSubject({ id: '3', credits: 0, isCreditBearing: false, obtainedGrade: 'S' }), // ignored
    ];

    const res = calculateSemesterSgpa('S1', subs, undefined, rules);
    expect(res.applicableCredits).toBe(7);
    expect(res.sgpa).toBe(Number(((40 + 27) / 7).toFixed(2)));
    expect(res.hasPredictions).toBe(false);
  });

  it('computes credit-weighted CGPA instead of unweighted mean of SGPAs', () => {
    const subs: Subject[] = [
      makeSubject({ id: '1', semester: 'S1', credits: 10, obtainedGrade: 'S' }), // S1 = 10.0 on 10 cr
      makeSubject({ id: '2', semester: 'S2', credits: 20, obtainedGrade: 'B+' }), // S2 = 8.0 on 20 cr
    ];
    const res = calculateOverallCgpa(subs, [], rules);
    // Weighted: (10*10 + 20*8) / 30 = 260/30 = 8.67 (vs unweighted 9.0)
    expect(res.actualCgpa).toBe(8.67);
  });

  it('separates actual CGPA from predicted what-if CGPA', () => {
    const subs: Subject[] = [
      makeSubject({ id: '1', semester: 'S1', credits: 4, obtainedGrade: 'A', isPredictionGrade: false }),
      makeSubject({ id: '2', semester: 'S2', credits: 4, obtainedGrade: 'S', isPredictionGrade: true }),
    ];
    const res = calculateOverallCgpa(subs, [], rules);
    expect(res.actualCgpa).toBe(8.5);
    expect(res.projectedCgpa).toBe(9.25);
  });

  it('flags infeasible target CGPA cleanly', () => {
    const impossible = calculateRequiredFutureSgpa({
      currentCgpa: 6.5,
      completedCredits: 100,
      targetCgpa: 9.0,
      remainingCredits: 20,
      maxGradePoint: 10,
    });
    expect(impossible.feasible).toBe(false);
    expect(impossible.requiredFutureSgpa).toBeGreaterThan(10);

    const noRemaining = calculateRequiredFutureSgpa({
      currentCgpa: 7.5,
      completedCredits: 120,
      targetCgpa: 8.5,
      remainingCredits: 0,
    });
    expect(noRemaining.feasible).toBe(false);
    expect(noRemaining.requiredFutureSgpa).toBeNull();
  });
});

describe('Academic Calculations — Attendance', () => {
  it('handles zero conducted classes safely', () => {
    const res = calculateSubjectAttendance('sub-1', [], undefined, 75);
    expect(res.status).toBe('NO_CLASSES');
    expect(res.percentage).toBeNull();
  });

  it('detects impossible initial counts', () => {
    const res = calculateSubjectAttendance(
      'sub-1',
      [],
      { subjectId: 'sub-1', targetPercent: 75, initialConducted: 10, initialAttended: 12, updatedAt: '' },
      75
    );
    expect(res.status).toBe('INVALID');
    expect(res.validationError).toBeTruthy();
  });

  it('computes shortage recovery classes and safe permissible absences', () => {
    const entries: AttendanceEntry[] = [
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `p-${i}`,
        subjectId: 'sub-1',
        semester: 'S1' as const,
        date: '2026-01-10',
        sessionNumber: i + 1,
        status: 'PRESENT' as const,
        createdAt: '',
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `a-${i}`,
        subjectId: 'sub-1',
        semester: 'S1' as const,
        date: '2026-01-11',
        sessionNumber: i + 1,
        status: 'ABSENT' as const,
        createdAt: '',
      })),
    ];
    // 6 / 10 = 60%, need >=75% -> (6+x)/(10+x) >= 0.75 => 6+x >= 7.5 + 0.75x => 0.25x >= 1.5 => x = 6
    const shortage = calculateSubjectAttendance('sub-1', entries, undefined, 75);
    expect(shortage.status).toBe('SHORTAGE');
    expect(shortage.classesRequiredToReachTarget).toBe(6);

    // 19 / 24 = 79.17% -> WARNING band (within 5% above 75%), can miss 1
    const warningBand = calculateSubjectAttendance(
      'sub-2',
      [],
      { subjectId: 'sub-2', targetPercent: 75, initialConducted: 24, initialAttended: 19, updatedAt: '' },
      75
    );
    expect(warningBand.status).toBe('WARNING');
    expect(warningBand.permissibleFutureAbsences).toBe(1);

    // 16 / 20 = 80% -> SAFE band, can miss 1
    const safe = calculateSubjectAttendance(
      'sub-3',
      [],
      { subjectId: 'sub-3', targetPercent: 75, initialConducted: 20, initialAttended: 16, updatedAt: '' },
      75
    );
    expect(safe.status).toBe('SAFE');
    expect(safe.permissibleFutureAbsences).toBe(1);
  });

  it('computes overall attendance weighted by class count, not unweighted mean', () => {
    const s1 = calculateSubjectAttendance(
      's1',
      [],
      { subjectId: 's1', targetPercent: 75, initialConducted: 10, initialAttended: 10, updatedAt: '' },
      75
    ); // 100%
    const s2 = calculateSubjectAttendance(
      's2',
      [],
      { subjectId: 's2', targetPercent: 75, initialConducted: 30, initialAttended: 15, updatedAt: '' },
      75
    ); // 50%
    // Weighted overall: 25 / 40 = 62.5% (not 75%)
    const overall = calculateOverallAttendance([s1, s2]);
    expect(overall.percentage).toBe(62.5);
  });
});

describe('Academic Calculations — Internal Marks', () => {
  it('calculates scaled internal total, minimum external to pass, and predicted grade', () => {
    const sub = makeSubject({ internalMaxMarks: 40, externalMaxMarks: 60 });
    const res = calculateInternalMarksSummary(
      sub,
      {
        id: 'im-1',
        subjectId: sub.id,
        semester: 'S1',
        components: [
          { id: '1', label: 'Series 1', obtained: 20, max: 25 },
          { id: '2', label: 'Series 2', obtained: 20, max: 25 },
        ], // 40/50 => scaled to 32/40
        updatedAt: '',
      },
      rules,
      54 // expected external 54/60 => 32+54 = 86% => A+
    );
    expect(res.obtainedInternal).toBe(32);
    // Min external: max(40% of 60 = 24, 50% of 100 - 32 = 18) => 24
    expect(res.minExternalToPass).toBe(24);
    expect(res.externalPassFeasible).toBe(true);
    expect(res.predictedTotalPercent).toBe(86);
    expect(res.predictedGrade).toBe('A+');
  });
});
