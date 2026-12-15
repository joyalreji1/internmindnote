import { db } from '@/db/database';
import { KTU_STORAGE_SUBFOLDERS } from '@/config/ktuRules';
import { blobToUint8Array, computeBlobSha256, generateUniqueFilename, sanitizeFilename } from '@/lib/utils';
import { ManagedFileRef, SemesterCode, StorageMode } from '@/types/academic';

const ROOT_HANDLE_KEY = 'primary_folder';
const ROOT_SUBDIR_NAME = 'KTU Student Manager';

export interface StorageCapabilities {
  fileSystemAccessSupported: boolean;
  opfsSupported: boolean;
  persistentStorageSupported: boolean;
  notificationApiSupported: boolean;
}

export function detectStorageCapabilities(): StorageCapabilities {
  return {
    fileSystemAccessSupported:
      typeof window !== 'undefined' && typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function',
    opfsSupported:
      typeof navigator !== 'undefined' &&
      Boolean(navigator.storage) &&
      typeof navigator.storage.getDirectory === 'function',
    persistentStorageSupported:
      typeof navigator !== 'undefined' &&
      Boolean(navigator.storage) &&
      typeof navigator.storage.persist === 'function',
    notificationApiSupported: typeof window !== 'undefined' && 'Notification' in window,
  };
}

export function semesterToFolderName(semester: SemesterCode): string {
  const num = semester.replace('S', '');
  return `Semester ${num}`;
}

export async function ensureDirectoryStructure(
  pickedRoot: FileSystemDirectoryHandle
): Promise<FileSystemDirectoryHandle> {
  const appRoot = await pickedRoot.getDirectoryHandle(ROOT_SUBDIR_NAME, { create: true });
  for (const folder of KTU_STORAGE_SUBFOLDERS) {
    await appRoot.getDirectoryHandle(folder, { create: true });
  }
  return appRoot;
}

export async function chooseStorageFolder(): Promise<{
  granted: boolean;
  folderName?: string;
  error?: string;
}> {
  const caps = detectStorageCapabilities();
  if (!caps.fileSystemAccessSupported) {
    return {
      granted: false,
      error: 'File System Access API is not supported in this browser. Using browser-managed storage instead.',
    };
  }

  try {
    const picker = (window as unknown as {
      showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;

    const handle = await picker({ mode: 'readwrite' });
    const perm = await queryAndMaybeRequestHandlePermission(handle, true);
    if (perm !== 'granted') {
      return {
        granted: false,
        error: 'Read/write permission was declined for the selected folder.',
      };
    }

    await ensureDirectoryStructure(handle);

    await db.directoryHandles.put({
      id: ROOT_HANDLE_KEY,
      name: handle.name,
      handle,
      updatedAt: new Date().toISOString(),
    });

    await db.settings.update('default', {
      preferredStorageMode: 'folder',
      folderName: handle.name,
      updatedAt: new Date().toISOString(),
    });

    return { granted: true, folderName: handle.name };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { granted: false, error: 'Folder selection cancelled.' };
    }
    return {
      granted: false,
      error: err instanceof Error ? err.message : 'Unable to connect selected folder.',
    };
  }
}

export async function queryAndMaybeRequestHandlePermission(
  handle: FileSystemDirectoryHandle,
  requestIfPrompt: boolean
): Promise<'granted' | 'denied' | 'prompt'> {
  const extHandle = handle as FileSystemDirectoryHandle & {
    queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
    requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  };

  if (typeof extHandle.queryPermission === 'function') {
    const status = await extHandle.queryPermission({ mode: 'readwrite' });
    if (status === 'granted') return 'granted';
    if (requestIfPrompt && typeof extHandle.requestPermission === 'function') {
      const requested = await extHandle.requestPermission({ mode: 'readwrite' });
      return requested;
    }
    return status;
  }
  return 'granted';
}

export async function getConnectedFolderStatus(requestReconnect = false): Promise<{
  connected: boolean;
  folderName?: string;
  permission: 'granted' | 'denied' | 'prompt' | 'none';
  handle?: FileSystemDirectoryHandle;
}> {
  const entry = await db.directoryHandles.get(ROOT_HANDLE_KEY);
  if (!entry) {
    return { connected: false, permission: 'none' };
  }

  try {
    const perm = await queryAndMaybeRequestHandlePermission(entry.handle, requestReconnect);
    return {
      connected: perm === 'granted',
      folderName: entry.name,
      permission: perm,
      handle: entry.handle,
    };
  } catch {
    return {
      connected: false,
      folderName: entry.name,
      permission: 'denied',
    };
  }
}

export async function disconnectStorageFolder(fallbackMode: StorageMode = 'indexeddb'): Promise<void> {
  await db.directoryHandles.delete(ROOT_HANDLE_KEY);
  await db.settings.update('default', {
    preferredStorageMode: fallbackMode,
    folderName: undefined,
    updatedAt: new Date().toISOString(),
  });
}

async function resolveFolderSubpath(
  rootHandle: FileSystemDirectoryHandle,
  segments: string[],
  create: boolean
): Promise<FileSystemDirectoryHandle> {
  let current = await rootHandle.getDirectoryHandle(ROOT_SUBDIR_NAME, { create });
  for (const seg of segments) {
    current = await current.getDirectoryHandle(sanitizeFilename(seg), { create });
  }
  return current;
}

async function resolveOpfsSubpath(
  segments: string[],
  create: boolean
): Promise<FileSystemDirectoryHandle> {
  let current = await navigator.storage.getDirectory();
  current = await current.getDirectoryHandle('ktu-student-manager', { create });
  for (const seg of segments) {
    current = await current.getDirectoryHandle(sanitizeFilename(seg), { create });
  }
  return current;
}

export async function saveManagedFile(params: {
  file: Blob;
  originalName: string;
  mimeType: string;
  pathSegments: string[];
  preferredMode?: StorageMode;
}): Promise<{ fileRef: ManagedFileRef; warning?: string }> {
  const { file, originalName, mimeType, pathSegments, preferredMode } = params;
  const settings = await db.settings.get('default');
  const activeMode = preferredMode ?? settings?.preferredStorageMode ?? 'indexeddb';
  const sha256 = await computeBlobSha256(file);
  const uniqueName = generateUniqueFilename(originalName);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Attempt Method A: Permission-based local folder
  if (activeMode === 'folder') {
    const folderStatus = await getConnectedFolderStatus(false);
    if (folderStatus.connected && folderStatus.handle) {
      try {
        const dir = await resolveFolderSubpath(folderStatus.handle, pathSegments, true);
        const fileHandle = await dir.getFileHandle(uniqueName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(file);
        await writable.close();

        return {
          fileRef: {
            id,
            fileName: uniqueName,
            originalName,
            mimeType: mimeType || 'application/octet-stream',
            sizeBytes: file.size,
            sha256,
            backing: 'folder',
            relativePath: [...pathSegments, uniqueName].join('/'),
            createdAt: now,
          },
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Folder write failed';
        // Fall through cleanly to browser-managed fallback
        const fallback = await saveToBrowserFallback(id, file, originalName, uniqueName, mimeType, sha256, pathSegments, now);
        return {
          fileRef: fallback,
          warning: `Saved to browser-managed fallback because folder write failed (${msg}).`,
        };
      }
    }
  }

  const ref = await saveToBrowserFallback(
    id,
    file,
    originalName,
    uniqueName,
    mimeType,
    sha256,
    pathSegments,
    now,
    activeMode === 'opfs'
  );
  return { fileRef: ref };
}

async function saveToBrowserFallback(
  id: string,
  file: Blob,
  originalName: string,
  uniqueName: string,
  mimeType: string,
  sha256: string,
  pathSegments: string[],
  now: string,
  preferOpfs = false
): Promise<ManagedFileRef> {
  const caps = detectStorageCapabilities();

  if (preferOpfs && caps.opfsSupported) {
    try {
      const dir = await resolveOpfsSubpath(pathSegments, true);
      const fh = await dir.getFileHandle(uniqueName, { create: true });
      const writable = await fh.createWritable();
      await writable.write(file);
      await writable.close();
      return {
        id,
        fileName: uniqueName,
        originalName,
        mimeType: mimeType || 'application/octet-stream',
        sizeBytes: file.size,
        sha256,
        backing: 'opfs',
        opfsPath: [...pathSegments, uniqueName].join('/'),
        createdAt: now,
      };
    } catch {
      // Fallback to IndexedDB Blob if OPFS fails (e.g. Safari/private window limits)
    }
  }

  try {
    const bytes = await blobToUint8Array(file);
    await db.fileBlobs.put({
      id,
      mimeType: mimeType || 'application/octet-stream',
      sizeBytes: file.size,
      bytes,
      createdAt: now,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error('Browser storage quota exceeded. Export a backup or choose a local folder.');
    }
    throw err;
  }

  return {
    id,
    fileName: uniqueName,
    originalName,
    mimeType: mimeType || 'application/octet-stream',
    sizeBytes: file.size,
    sha256,
    backing: 'indexeddb',
    blobId: id,
    createdAt: now,
  };
}

export async function readManagedFile(fileRef: ManagedFileRef): Promise<{
  blob?: Blob;
  error?: string;
  permissionRevoked?: boolean;
}> {
  if (fileRef.backing === 'folder' && fileRef.relativePath) {
    const folderStatus = await getConnectedFolderStatus(false);
    if (!folderStatus.connected || !folderStatus.handle) {
      return {
        permissionRevoked: true,
        error: 'Folder access permission is missing or paused. Reconnect your storage folder to access this file.',
      };
    }
    try {
      const parts = fileRef.relativePath.split('/').filter(Boolean);
      const fileName = parts.pop();
      if (!fileName) return { error: 'Invalid file path.' };
      const dir = await resolveFolderSubpath(folderStatus.handle, parts, false);
      const fh = await dir.getFileHandle(fileName, { create: false });
      const file = await fh.getFile();
      return { blob: file };
    } catch {
      return {
        error: `File "${fileRef.originalName}" could not be found in the connected folder. It may have been moved or renamed externally.`,
      };
    }
  }

  if (fileRef.backing === 'opfs' && fileRef.opfsPath) {
    try {
      const parts = fileRef.opfsPath.split('/').filter(Boolean);
      const fileName = parts.pop();
      if (!fileName) return { error: 'Invalid OPFS path.' };
      const dir = await resolveOpfsSubpath(parts, false);
      const fh = await dir.getFileHandle(fileName, { create: false });
      const file = await fh.getFile();
      return { blob: file };
    } catch {
      return { error: `Browser OPFS file "${fileRef.originalName}" is missing.` };
    }
  }

  const blobRecord = await db.fileBlobs.get(fileRef.blobId || fileRef.id);
  if (!blobRecord) {
    return { error: `Stored file "${fileRef.originalName}" was not found in IndexedDB.` };
  }
  if (blobRecord.bytes) {
    return { blob: new Blob([blobRecord.bytes], { type: blobRecord.mimeType || fileRef.mimeType }) };
  }
  if (blobRecord.blob) {
    return { blob: blobRecord.blob };
  }
  return { error: `Stored file "${fileRef.originalName}" has empty binary payload.` };
}

export async function removeManagedFileReference(fileRef: ManagedFileRef): Promise<void> {
  if (fileRef.backing === 'indexeddb') {
    await db.fileBlobs.delete(fileRef.blobId || fileRef.id);
  } else if (fileRef.backing === 'opfs' && fileRef.opfsPath) {
    try {
      const parts = fileRef.opfsPath.split('/').filter(Boolean);
      const fileName = parts.pop();
      if (fileName) {
        const dir = await resolveOpfsSubpath(parts, false);
        await dir.removeEntry(fileName);
      }
    } catch {
      // Ignore missing OPFS entry during cleanup
    }
  }
  // Method A (device folder): never silently delete physical user files on disk.
}

export async function requestBrowserPersistence(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  const caps = detectStorageCapabilities();
  if (!caps.persistentStorageSupported) {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persist();
    return { supported: true, persisted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function getStorageDiagnostics(): Promise<{
  quotaBytes?: number;
  usageBytes?: number;
  persisted?: boolean;
  certificateCount: number;
  certificateBytes: number;
  documentCount: number;
  documentBytes: number;
  blobCount: number;
  blobBytes: number;
}> {
  let quotaBytes: number | undefined;
  let usageBytes: number | undefined;
  let persisted: boolean | undefined;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        quotaBytes = est.quota;
        usageBytes = est.usage;
      }
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      // Ignore storage estimate failure
    }
  }

  const [certs, docs, blobs] = await Promise.all([
    db.certificates.toArray(),
    db.documents.toArray(),
    db.fileBlobs.toArray(),
  ]);

  return {
    quotaBytes,
    usageBytes,
    persisted,
    certificateCount: certs.length,
    certificateBytes: certs.reduce((sum, c) => sum + (c.fileRef?.sizeBytes || 0), 0),
    documentCount: docs.length,
    documentBytes: docs.reduce((sum, d) => sum + (d.fileRef?.sizeBytes || 0), 0),
    blobCount: blobs.length,
    blobBytes: blobs.reduce((sum, b) => sum + (b.sizeBytes || 0), 0),
  };
}
