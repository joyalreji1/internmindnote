export type SemesterCode = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8';

export const SEMESTERS: SemesterCode[] = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'];

export type EntryMode = 'REGULAR' | 'LATERAL';
export type ThemePreference = 'light' | 'dark' | 'system';

export type StorageMode = 'folder' | 'opfs' | 'indexeddb';

export type RuleVerificationStatus = 'UNVERIFIED_PRESET' | 'USER_VERIFIED' | 'OFFICIAL_VERIFIED';

export interface GradeScaleEntry {
  grade: string;
  label: string;
  minPercentage: number;
  gradePoint: number;
  countsAsPass: boolean;
}

export interface AcademicRuleSet {
  id: string;
  schemeName: string;
  regulationTitle: string;
  applicableYear: string;
  officialSourceUrl: string;
  verificationStatus: RuleVerificationStatus;
  lastVerifiedDate?: string;
  disclaimer: string;
  attendanceMinimumPercent: number;
  defaultInternalMax: number;
  defaultExternalMax: number;
  externalPassMinPercent: number;
  overallPassMinPercent: number;
  activityPointsRequiredRegular: number;
  activityPointsRequiredLateral: number;
  gradeScale: GradeScaleEntry[];
  updatedAt: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  college: string;
  department: string;
  branch: string;
  admissionYear: number;
  schemeId: string;
  currentSemester: SemesterCode;
  entryMode: EntryMode;
  registrationNumber?: string;
  onboardingCompleted: boolean;
  storageNoticeAccepted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SubjectCategory = 'THEORY' | 'PRACTICAL' | 'LAB' | 'ELECTIVE' | 'PROJECT' | 'AUDIT';
export type SubjectStatus = 'ONGOING' | 'COMPLETED' | 'BACKLOG' | 'DROPPED';

export interface Subject {
  id: string;
  semester: SemesterCode;
  code: string;
  name: string;
  credits: number;
  category: SubjectCategory;
  isCreditBearing: boolean;
  internalMaxMarks: number;
  externalMaxMarks: number;
  status: SubjectStatus;
  obtainedGrade?: string;
  isPredictionGrade?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarkComponent {
  id: string;
  label: string;
  obtained: number;
  max: number;
  weightageMax?: number;
}

export interface InternalMarkRecord {
  id: string;
  subjectId: string;
  semester: SemesterCode;
  components: MarkComponent[];
  updatedAt: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT';

export interface AttendanceEntry {
  id: string;
  subjectId: string;
  semester: SemesterCode;
  date: string;
  sessionNumber: number;
  status: AttendanceStatus;
  topic?: string;
  createdAt: string;
}

export interface AttendanceSubjectConfig {
  subjectId: string;
  targetPercent: number;
  initialConducted: number;
  initialAttended: number;
  updatedAt: string;
}

export interface SemesterGpaRecord {
  id: string;
  semester: SemesterCode;
  mode: 'SUBJECT_WISE' | 'MANUAL_SGPA';
  manualSgpa?: number;
  manualCredits?: number;
  isResultPublished: boolean;
  notes?: string;
  updatedAt: string;
}

export type ActivityCategory =
  | 'WORKSHOP'
  | 'HACKATHON'
  | 'INTERNSHIP'
  | 'COMPETITION'
  | 'INDUSTRIAL_VISIT'
  | 'SEMINAR'
  | 'CONFERENCE'
  | 'SPORTS'
  | 'CULTURAL'
  | 'VOLUNTEERING'
  | 'PROFESSIONAL_SOCIETY'
  | 'ONLINE_COURSE'
  | 'OTHER';

export type ActivityApprovalStatus = 'PLANNED' | 'CLAIMED' | 'VERIFIED' | 'REJECTED';

export interface ActivityRecord {
  id: string;
  title: string;
  category: ActivityCategory;
  groupTag?: 'GROUP_I' | 'GROUP_II' | 'GROUP_III' | 'UNASSIGNED';
  organisation: string;
  date: string;
  semester: SemesterCode;
  duration: string;
  claimedPoints: number;
  approvedPoints: number;
  approvalStatus: ActivityApprovalStatus;
  certificateId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type StoredFileBacking = 'folder' | 'opfs' | 'indexeddb';

export interface ManagedFileRef {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  backing: StoredFileBacking;
  relativePath?: string;
  opfsPath?: string;
  blobId?: string;
  createdAt: string;
}

export interface CertificateRecord {
  id: string;
  title: string;
  organisation: string;
  date: string;
  category: string;
  semester: SemesterCode;
  relatedActivityId?: string;
  description?: string;
  tags: string[];
  fileRef: ManagedFileRef;
  createdAt: string;
  updatedAt: string;
}

export type ProjectCategory = 'MINI' | 'MAJOR' | 'PERSONAL' | 'HACKATHON' | 'LAB';
export type ProjectStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'ON_HOLD';

export interface HardwareItem {
  id: string;
  name: string;
  quantity: number;
  unitCost: number;
}

export interface ProjectRecord {
  id: string;
  title: string;
  description: string;
  semester: SemesterCode;
  category: ProjectCategory;
  startDate?: string;
  endDate?: string;
  teamMembers: string[];
  technologies: string[];
  hardwareItems: HardwareItem[];
  status: ProjectStatus;
  progressPercent: number;
  githubUrl?: string;
  deploymentUrl?: string;
  attachmentIds: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternshipSkillRecord {
  id: string;
  kind: 'INTERNSHIP' | 'TRAINING' | 'COURSE' | 'CERTIFICATION' | 'SKILL';
  title: string;
  organisation?: string;
  duration?: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';
  skillDomain?: 'LANGUAGE' | 'SOFTWARE' | 'HARDWARE' | 'DOMAIN' | 'OTHER';
  proficiencyPercent?: number;
  acquiredSkills: string[];
  certificateId?: string;
  semester?: SemesterCode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BacklogRecord {
  id: string;
  subjectId?: string;
  subjectName: string;
  subjectCode: string;
  semester: SemesterCode;
  credits: number;
  attempts: number;
  supplementaryExamDate?: string;
  resultStatus: 'ACTIVE' | 'APPEARED_AWAITING' | 'CLEARED';
  clearanceDate?: string;
  clearedGrade?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PlannerItemType = 'CLASS' | 'EXAM' | 'ASSIGNMENT' | 'LAB' | 'PROJECT' | 'STUDY' | 'TODO';
export type PlannerPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface PlannerItem {
  id: string;
  type: PlannerItemType;
  title: string;
  semester: SemesterCode;
  subjectCode?: string;
  date?: string;
  dayOfWeek?: number; // 0 (Mon) - 6 (Sun) for weekly timetable
  startTime?: string;
  endTime?: string;
  location?: string;
  priority: PlannerPriority;
  completed: boolean;
  reminderMinutesBefore?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type DocumentCategory =
  | 'SYLLABUS'
  | 'PYQ'
  | 'NOTES'
  | 'LAB_RECORD'
  | 'ASSIGNMENT'
  | 'REPORT'
  | 'MARK_LIST'
  | 'UNIVERSITY_DOC'
  | 'OTHER';

export interface DocumentRecord {
  id: string;
  title: string;
  semester: SemesterCode;
  subjectCode?: string;
  category: DocumentCategory;
  date: string;
  tags: string[];
  notes?: string;
  fileRef: ManagedFileRef;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: string;
  globalAttendanceTarget: number;
  targetCgpa: number;
  notificationsEnabled: boolean;
  preferredStorageMode: StorageMode;
  folderName?: string;
  lastBackupDate?: string;
  reducedMotionOverride?: boolean;
  updatedAt: string;
}
