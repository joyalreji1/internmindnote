import { AcademicRuleSet, GradeScaleEntry } from '@/types/academic';

export const INDEPENDENT_APP_DISCLAIMER =
  'Independent personal academic companion built for student organization. Not affiliated with, endorsed by, or connected to APJ Abdul Kalam Technological University (KTU). Always verify grades, eligibility, attendance, and regulations against official KTU circulars and your institution portal.';

export const DEFAULT_GRADE_SCALE_2024: GradeScaleEntry[] = [
  { grade: 'S', label: 'Outstanding', minPercentage: 90, gradePoint: 10, countsAsPass: true },
  { grade: 'A+', label: 'Excellent', minPercentage: 85, gradePoint: 9, countsAsPass: true },
  { grade: 'A', label: 'Very Good', minPercentage: 80, gradePoint: 8.5, countsAsPass: true },
  { grade: 'B+', label: 'Good', minPercentage: 75, gradePoint: 8, countsAsPass: true },
  { grade: 'B', label: 'Above Average', minPercentage: 70, gradePoint: 7.5, countsAsPass: true },
  { grade: 'C+', label: 'Average', minPercentage: 65, gradePoint: 7, countsAsPass: true },
  { grade: 'C', label: 'Satisfactory', minPercentage: 60, gradePoint: 6.5, countsAsPass: true },
  { grade: 'D', label: 'Pass', minPercentage: 55, gradePoint: 6, countsAsPass: true },
  { grade: 'P', label: 'Pass (Min)', minPercentage: 50, gradePoint: 5.5, countsAsPass: true },
  { grade: 'F', label: 'Fail', minPercentage: 0, gradePoint: 0, countsAsPass: false },
];

export const DEFAULT_GRADE_SCALE_2019: GradeScaleEntry[] = [
  { grade: 'S', label: 'Outstanding', minPercentage: 90, gradePoint: 10, countsAsPass: true },
  { grade: 'A+', label: 'Excellent', minPercentage: 85, gradePoint: 9, countsAsPass: true },
  { grade: 'A', label: 'Very Good', minPercentage: 80, gradePoint: 8.5, countsAsPass: true },
  { grade: 'B+', label: 'Good', minPercentage: 75, gradePoint: 8, countsAsPass: true },
  { grade: 'B', label: 'Above Average', minPercentage: 70, gradePoint: 7.5, countsAsPass: true },
  { grade: 'C+', label: 'Average', minPercentage: 65, gradePoint: 7, countsAsPass: true },
  { grade: 'C', label: 'Satisfactory', minPercentage: 60, gradePoint: 6.5, countsAsPass: true },
  { grade: 'D', label: 'Pass', minPercentage: 55, gradePoint: 6, countsAsPass: true },
  { grade: 'P', label: 'Pass (Min)', minPercentage: 50, gradePoint: 5.5, countsAsPass: true },
  { grade: 'F', label: 'Fail', minPercentage: 0, gradePoint: 0, countsAsPass: false },
];

export const DEFAULT_KTU_RULE_SETS: AcademicRuleSet[] = [
  {
    id: 'ktu-2024',
    schemeName: 'KTU 2024 Scheme',
    regulationTitle: 'KTU B.Tech 2024 Curriculum & Ordinance Preset (Editable)',
    applicableYear: '2024 Admissions Onwards',
    officialSourceUrl: 'https://ktu.edu.in/',
    verificationStatus: 'UNVERIFIED_PRESET',
    disclaimer:
      'Preset parameters are prefilled for convenience and labeled unverified until you confirm them against your official KTU 2024 B.Tech ordinance/syllabus PDF.',
    attendanceMinimumPercent: 75,
    defaultInternalMax: 40,
    defaultExternalMax: 60,
    externalPassMinPercent: 40,
    overallPassMinPercent: 50,
    activityPointsRequiredRegular: 120,
    activityPointsRequiredLateral: 90,
    gradeScale: DEFAULT_GRADE_SCALE_2024,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ktu-2019',
    schemeName: 'KTU 2019 Scheme',
    regulationTitle: 'KTU B.Tech 2019 Curriculum Preset (Editable)',
    applicableYear: '2019–2023 Admissions',
    officialSourceUrl: 'https://ktu.edu.in/',
    verificationStatus: 'UNVERIFIED_PRESET',
    disclaimer:
      'Preset parameters are editable personal templates. Verify exact grade boundaries, activity thresholds, and lab pass criteria from official KTU 2019 ordinance documents.',
    attendanceMinimumPercent: 75,
    defaultInternalMax: 50,
    defaultExternalMax: 100,
    externalPassMinPercent: 40,
    overallPassMinPercent: 50,
    activityPointsRequiredRegular: 100,
    activityPointsRequiredLateral: 75,
    gradeScale: DEFAULT_GRADE_SCALE_2019,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const KTU_STORAGE_SUBFOLDERS = [
  'Certificates',
  'Projects',
  'Documents',
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
  'Backups',
] as const;
