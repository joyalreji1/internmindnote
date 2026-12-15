import JSZip from 'jszip';
import { db } from '@/db/database';
import { blobToText, blobToUint8Array } from '@/lib/utils';
import { readManagedFile, saveManagedFile } from '@/services/storageService';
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
  ManagedFileRef,
  PlannerItem,
  ProjectRecord,
  SemesterGpaRecord,
  StudentProfile,
  Subject,
} from '@/types/academic';

export const BACKUP_SCHEMA_VERSION = 1;

export interface StructuredBackupPayload {
  app: 'ktu-student-manager';
  schemaVersion: number;
  exportedAt: string;
  records: {
    profiles: StudentProfile[];
    rules: AcademicRuleSet[];
    subjects: Subject[];
    internalMarks: InternalMarkRecord[];
    attendanceEntries: AttendanceEntry[];
    attendanceConfigs: AttendanceSubjectConfig[];
    semesterGpa: SemesterGpaRecord[];
    activities: ActivityRecord[];
    certificates: CertificateRecord[];
    projects: ProjectRecord[];
    internshipsSkills: InternshipSkillRecord[];
    backlogs: BacklogRecord[];
    plannerItems: PlannerItem[];
    documents: DocumentRecord[];
    settings: AppSettings[];
  };
  skippedFiles?: Array<{ id: string; originalName: string; reason: string }>;
}

export async function collectStructuredPayload(): Promise<StructuredBackupPayload> {
  const [
    profiles,
    rules,
    subjects,
    internalMarks,
    attendanceEntries,
    attendanceConfigs,
    semesterGpa,
    activities,
    certificates,
    projects,
    internshipsSkills,
    backlogs,
    plannerItems,
    documents,
    settings,
  ] = await Promise.all([
    db.profiles.toArray(),
    db.rules.toArray(),
    db.subjects.toArray(),
    db.internalMarks.toArray(),
    db.attendanceEntries.toArray(),
    db.attendanceConfigs.toArray(),
    db.semesterGpa.toArray(),
    db.activities.toArray(),
    db.certificates.toArray(),
    db.projects.toArray(),
    db.internshipsSkills.toArray(),
    db.backlogs.toArray(),
    db.plannerItems.toArray(),
    db.documents.toArray(),
    db.settings.toArray(),
  ]);

  return {
    app: 'ktu-student-manager',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    records: {
      profiles,
      rules,
      subjects,
      internalMarks,
      attendanceEntries,
      attendanceConfigs,
      semesterGpa,
      activities,
      certificates,
      projects,
      internshipsSkills,
      backlogs,
      plannerItems,
      documents,
      settings,
    },
  };
}

export async function exportJsonBackup(): Promise<{ blob: Blob; filename: string }> {
  const payload = await collectStructuredPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  await db.settings.update('default', { lastBackupDate: new Date().toISOString() });
  return {
    blob,
    filename: `ktu-academic-backup-${dateStamp}.json`,
  };
}

export async function exportFullZipBackup(): Promise<{
  blob: Blob;
  filename: string;
  includedFilesCount: number;
  skippedFiles: Array<{ id: string; originalName: string; reason: string }>;
}> {
  const payload = await collectStructuredPayload();
  const zip = new JSZip();
  const filesFolder = zip.folder('files');
  const skippedFiles: Array<{ id: string; originalName: string; reason: string }> = [];
  let includedFilesCount = 0;

  const processFileRef = async (ref: ManagedFileRef | undefined) => {
    if (!ref || !filesFolder) return;
    const readRes = await readManagedFile(ref);
    if (readRes.blob) {
      const data = await blobToUint8Array(readRes.blob);
      filesFolder.file(`${ref.id}_${ref.originalName}`, data);
      includedFilesCount += 1;
    } else {
      skippedFiles.push({
        id: ref.id,
        originalName: ref.originalName,
        reason: readRes.error || 'File unavailable during export.',
      });
    }
  };

  for (const cert of payload.records.certificates) {
    await processFileRef(cert.fileRef);
  }
  for (const doc of payload.records.documents) {
    await processFileRef(doc.fileRef);
  }

  payload.skippedFiles = skippedFiles;
  zip.file('records.json', JSON.stringify(payload, null, 2));

  const zipUint8 = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blob = new Blob([zipUint8.slice()], { type: 'application/zip' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  await db.settings.update('default', { lastBackupDate: new Date().toISOString() });

  return {
    blob,
    filename: `ktu-academic-full-backup-${dateStamp}.zip`,
    includedFilesCount,
    skippedFiles,
  };
}

export interface InspectedBackup {
  kind: 'json' | 'zip';
  payload: StructuredBackupPayload;
  zipFilesMap: Map<string, Blob>;
  counts: {
    subjects: number;
    attendanceEntries: number;
    activities: number;
    certificates: number;
    projects: number;
    documents: number;
    backlogs: number;
    plannerItems: number;
    attachedBlobs: number;
  };
  duplicateSubjectCount: number;
}

export async function inspectBackupArchive(file: File): Promise<InspectedBackup> {
  const isZip = file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip');
  let payload: StructuredBackupPayload;
  const zipFilesMap = new Map<string, Blob>();

  if (isZip) {
    const zipBuffer = await blobToUint8Array(file);
    const zip = await JSZip.loadAsync(zipBuffer);
    const recordsEntry = zip.file('records.json');
    if (!recordsEntry) {
      throw new Error('Invalid backup archive: missing records.json inside ZIP.');
    }
    const rawJson = await recordsEntry.async('string');
    payload = validateBackupPayload(JSON.parse(rawJson));

    const filesEntries = Object.entries(zip.files).filter(
      ([path, entry]) => path.startsWith('files/') && !entry.dir
    );
    for (const [path, entry] of filesEntries) {
      const base = path.replace(/^files\//, '');
      const underscoreIdx = base.indexOf('_');
      if (underscoreIdx > 0) {
        const refId = base.slice(0, underscoreIdx);
        const bytes = await entry.async('uint8array');
        const blob = new Blob([bytes.slice()]);
        zipFilesMap.set(refId, blob);
      }
    }
  } else {
    const rawText = await blobToText(file);
    payload = validateBackupPayload(JSON.parse(rawText));
  }

  const existingIds = new Set((await db.subjects.toArray()).map((s) => s.id));
  const duplicateSubjectCount = payload.records.subjects.filter((s) => existingIds.has(s.id)).length;

  return {
    kind: isZip ? 'zip' : 'json',
    payload,
    zipFilesMap,
    counts: {
      subjects: payload.records.subjects.length,
      attendanceEntries: payload.records.attendanceEntries.length,
      activities: payload.records.activities.length,
      certificates: payload.records.certificates.length,
      projects: payload.records.projects.length,
      documents: payload.records.documents.length,
      backlogs: payload.records.backlogs.length,
      plannerItems: payload.records.plannerItems.length,
      attachedBlobs: zipFilesMap.size,
    },
    duplicateSubjectCount,
  };
}

function validateBackupPayload(data: unknown): StructuredBackupPayload {
  if (!data || typeof data !== 'object') {
    throw new Error('Backup file is not a valid JSON object.');
  }
  const obj = data as Partial<StructuredBackupPayload>;
  if (obj.app !== 'ktu-student-manager' || typeof obj.schemaVersion !== 'number' || !obj.records) {
    throw new Error('Unrecognized backup format. Expected a KTU Student Manager backup.');
  }
  if (obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new Error(`Unsupported backup schema version (${obj.schemaVersion}).`);
  }
  return obj as StructuredBackupPayload;
}

export async function restoreBackupArchive(
  inspected: InspectedBackup,
  strategy: 'merge' | 'replace'
): Promise<{ restoredRecords: number; restoredFiles: number; missingFiles: string[] }> {
  const { payload, zipFilesMap } = inspected;
  const r = payload.records;

  if (strategy === 'replace') {
    await Promise.all([
      db.profiles.clear(),
      db.subjects.clear(),
      db.internalMarks.clear(),
      db.attendanceEntries.clear(),
      db.attendanceConfigs.clear(),
      db.semesterGpa.clear(),
      db.activities.clear(),
      db.certificates.clear(),
      db.projects.clear(),
      db.internshipsSkills.clear(),
      db.backlogs.clear(),
      db.plannerItems.clear(),
      db.documents.clear(),
      db.fileBlobs.clear(),
    ]);
  }

  // Re-attach embedded ZIP files into active storage if present
  let restoredFiles = 0;
  const missingFiles: string[] = [];

  const restoreFileList = async <T extends { fileRef: ManagedFileRef; semester: string }>(
    items: T[],
    subfolderRoot: string
  ): Promise<T[]> => {
    const out: T[] = [];
    for (const item of items) {
      const embedded = zipFilesMap.get(item.fileRef.id);
      if (embedded) {
        const saved = await saveManagedFile({
          file: embedded,
          originalName: item.fileRef.originalName,
          mimeType: item.fileRef.mimeType,
          pathSegments: [subfolderRoot, item.semester],
        });
        out.push({ ...item, fileRef: saved.fileRef });
        restoredFiles += 1;
      } else {
        if (zipFilesMap.size > 0 || inspected.kind === 'json') {
          missingFiles.push(item.fileRef.originalName);
        }
        out.push(item);
      }
    }
    return out;
  };

  const restoredCertificates = await restoreFileList(r.certificates ?? [], 'Certificates');
  const restoredDocuments = await restoreFileList(r.documents ?? [], 'Documents');

  await db.transaction(
    'rw',
    [
      db.profiles,
      db.rules,
      db.subjects,
      db.internalMarks,
      db.attendanceEntries,
      db.attendanceConfigs,
      db.semesterGpa,
      db.activities,
      db.certificates,
      db.projects,
      db.internshipsSkills,
      db.backlogs,
      db.plannerItems,
      db.documents,
      db.settings,
    ],
    async () => {
      if (r.profiles?.length) await db.profiles.bulkPut(r.profiles);
      if (r.rules?.length) await db.rules.bulkPut(r.rules);
      if (r.subjects?.length) await db.subjects.bulkPut(r.subjects);
      if (r.internalMarks?.length) await db.internalMarks.bulkPut(r.internalMarks);
      if (r.attendanceEntries?.length) await db.attendanceEntries.bulkPut(r.attendanceEntries);
      if (r.attendanceConfigs?.length) await db.attendanceConfigs.bulkPut(r.attendanceConfigs);
      if (r.semesterGpa?.length) await db.semesterGpa.bulkPut(r.semesterGpa);
      if (r.activities?.length) await db.activities.bulkPut(r.activities);
      if (restoredCertificates.length) await db.certificates.bulkPut(restoredCertificates);
      if (r.projects?.length) await db.projects.bulkPut(r.projects);
      if (r.internshipsSkills?.length) await db.internshipsSkills.bulkPut(r.internshipsSkills);
      if (r.backlogs?.length) await db.backlogs.bulkPut(r.backlogs);
      if (r.plannerItems?.length) await db.plannerItems.bulkPut(r.plannerItems);
      if (restoredDocuments.length) await db.documents.bulkPut(restoredDocuments);
      if (r.settings?.length) await db.settings.bulkPut(r.settings);
    }
  );

  const restoredRecords =
    (r.subjects?.length || 0) +
    (r.internalMarks?.length || 0) +
    (r.attendanceEntries?.length || 0) +
    (r.activities?.length || 0) +
    restoredCertificates.length +
    (r.projects?.length || 0) +
    (r.internshipsSkills?.length || 0) +
    (r.backlogs?.length || 0) +
    (r.plannerItems?.length || 0) +
    restoredDocuments.length;

  return { restoredRecords, restoredFiles, missingFiles };
}
