import Dexie, { type Table } from 'dexie';
import {
  AcademicRuleSet,
  ActivityRecord,
  AppSettings,
  AttendanceEntry,
  AttendanceSubjectConfig,
  BacklogRecord,
  CertificateRecord,
  DocumentRecord,
  InternalMarkRecord,
  InternshipSkillRecord,
  PlannerItem,
  ProjectRecord,
  SemesterGpaRecord,
  StudentProfile,
  Subject,
} from '@/types/academic';
import { DEFAULT_KTU_RULE_SETS } from '@/config/ktuRules';

export interface StoredFileBlob {
  id: string;
  mimeType: string;
  sizeBytes: number;
  blob?: Blob;
  bytes?: Uint8Array<ArrayBuffer>;
  createdAt: string;
}

export interface DirectoryHandleEntry {
  id: string;
  name: string;
  handle: FileSystemDirectoryHandle;
  updatedAt: string;
}

export class KtuAcademicDatabase extends Dexie {
  profiles!: Table<StudentProfile, string>;
  rules!: Table<AcademicRuleSet, string>;
  subjects!: Table<Subject, string>;
  internalMarks!: Table<InternalMarkRecord, string>;
  attendanceEntries!: Table<AttendanceEntry, string>;
  attendanceConfigs!: Table<AttendanceSubjectConfig, string>;
  semesterGpa!: Table<SemesterGpaRecord, string>;
  activities!: Table<ActivityRecord, string>;
  certificates!: Table<CertificateRecord, string>;
  projects!: Table<ProjectRecord, string>;
  internshipsSkills!: Table<InternshipSkillRecord, string>;
  backlogs!: Table<BacklogRecord, string>;
  plannerItems!: Table<PlannerItem, string>;
  documents!: Table<DocumentRecord, string>;
  settings!: Table<AppSettings, string>;
  fileBlobs!: Table<StoredFileBlob, string>;
  directoryHandles!: Table<DirectoryHandleEntry, string>;

  constructor(name = 'ktu_academic_manager_db') {
    super(name);
    this.version(1).stores({
      profiles: 'id, schemeId, currentSemester',
      rules: 'id, schemeName, verificationStatus',
      subjects: 'id, semester, code, status, category',
      internalMarks: 'id, subjectId, semester',
      attendanceEntries: 'id, subjectId, semester, date, [subjectId+date]',
      attendanceConfigs: 'subjectId',
      semesterGpa: 'id, semester, mode',
      activities: 'id, semester, category, approvalStatus, date',
      certificates: 'id, semester, category, relatedActivityId, date, fileRef.sha256',
      projects: 'id, semester, category, status',
      internshipsSkills: 'id, kind, status, semester',
      backlogs: 'id, semester, resultStatus, subjectCode',
      plannerItems: 'id, type, semester, date, dayOfWeek, completed, priority',
      documents: 'id, semester, category, subjectCode, date, fileRef.sha256',
      settings: 'id',
      fileBlobs: 'id',
      directoryHandles: 'id',
    });
  }
}

export const db = new KtuAcademicDatabase();

export async function initializeDatabaseDefaults(database: KtuAcademicDatabase = db): Promise<void> {
  const existingRulesCount = await database.rules.count();
  if (existingRulesCount === 0) {
    await database.rules.bulkPut(DEFAULT_KTU_RULE_SETS);
  }

  const existingSettings = await database.settings.get('default');
  if (!existingSettings) {
    await database.settings.put({
      id: 'default',
      globalAttendanceTarget: 75,
      targetCgpa: 8.0,
      notificationsEnabled: false,
      preferredStorageMode: 'indexeddb',
      updatedAt: new Date().toISOString(),
    });
  }
}
