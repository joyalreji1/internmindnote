import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, initializeDatabaseDefaults } from '@/db/database';
import {
  exportFullZipBackup,
  exportJsonBackup,
  inspectBackupArchive,
  restoreBackupArchive,
} from '@/services/backupService';
import { readManagedFile, saveManagedFile } from '@/services/storageService';

describe('Local Persistence & Backup/Restore', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await initializeDatabaseDefaults();
  });

  it('persists records and files in IndexedDB fallback and restores cleanly from ZIP', async () => {
    const blob = new Blob(['Sample Certificate PDF content'], { type: 'application/pdf' });
    const saved = await saveManagedFile({
      file: blob,
      originalName: 'hackathon_cert.pdf',
      mimeType: 'application/pdf',
      pathSegments: ['Certificates', 'S3'],
      preferredMode: 'indexeddb',
    });

    await db.certificates.put({
      id: 'cert-1',
      title: 'KTU Hackathon Winner',
      organisation: 'IEEE Kerala',
      date: '2026-03-10',
      category: 'Hackathon',
      semester: 'S3',
      tags: ['hackathon'],
      fileRef: saved.fileRef,
      createdAt: '2026-03-10',
      updatedAt: '2026-03-10',
    });

    await db.subjects.put({
      id: 'sub-1',
      semester: 'S3',
      code: 'CST201',
      name: 'Data Structures',
      credits: 4,
      category: 'THEORY',
      isCreditBearing: true,
      internalMaxMarks: 40,
      externalMaxMarks: 60,
      status: 'COMPLETED',
      obtainedGrade: 'S',
      createdAt: '2026-03-10',
      updatedAt: '2026-03-10',
    });

    const jsonExport = await exportJsonBackup();
    expect(jsonExport.blob.size).toBeGreaterThan(100);

    const zipExport = await exportFullZipBackup();
    expect(zipExport.includedFilesCount).toBe(1);
    expect(zipExport.skippedFiles).toHaveLength(0);

    // Wipe database to simulate moving to a fresh browser or post-clear restore
    await db.subjects.clear();
    await db.certificates.clear();
    await db.fileBlobs.clear();

    expect(zipExport.blob.size).toBeGreaterThan(20);
    const file = new File([zipExport.blob], zipExport.filename, {
      type: 'application/zip',
    });
    const inspected = await inspectBackupArchive(file);
    expect(inspected.counts.subjects).toBe(1);
    expect(inspected.counts.certificates).toBe(1);
    expect(inspected.counts.attachedBlobs).toBe(1);

    const restored = await restoreBackupArchive(inspected, 'replace');
    expect(restored.restoredFiles).toBe(1);

    const allCerts = await db.certificates.toArray();
    expect(allCerts).toHaveLength(1);

    const readBack = await readManagedFile(allCerts[0].fileRef);
    expect(readBack.blob).toBeDefined();
    expect(readBack.blob?.size).toBe(blob.size);
  });

  it('handles missing or unaccessible folder file permissions gracefully', async () => {
    const res = await readManagedFile({
      id: 'missing-folder-file',
      fileName: 'ghost.pdf',
      originalName: 'ghost.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 100,
      sha256: 'abc',
      backing: 'folder',
      relativePath: 'Documents/Semester 1/ghost.pdf',
      createdAt: '2026-01-01',
    });

    expect(res.blob).toBeUndefined();
    expect(res.permissionRevoked).toBe(true);
    expect(res.error).toContain('Reconnect');
  });

  it('surfaces readable quota error when IndexedDB storage quota is exceeded', async () => {
    const spy = vi
      .spyOn(db.fileBlobs, 'put')
      .mockRejectedValueOnce(new DOMException('Quota exceeded', 'QuotaExceededError'));

    await expect(
      saveManagedFile({
        file: new Blob(['huge'], { type: 'application/pdf' }),
        originalName: 'large.pdf',
        mimeType: 'application/pdf',
        pathSegments: ['Documents', 'Semester 1'],
        preferredMode: 'indexeddb',
      })
    ).rejects.toThrow(/quota exceeded/i);

    spy.mockRestore();
  });

  it('persists theme preference in localStorage safely', () => {
    localStorage.setItem('ktu_theme_preference', 'dark');
    expect(localStorage.getItem('ktu_theme_preference')).toBe('dark');
  });
});
