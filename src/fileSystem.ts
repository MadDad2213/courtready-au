import type { ExhibitKind } from './types';

export type FsPermissionMode = 'read' | 'readwrite';

export interface LinkedFileEntry {
  key: string;
  fileName: string;
  relativePath: string;
  sizeBytes: number;
  lastModified: number;
  kind: ExhibitKind;
  handle: FileSystemFileHandle;
}

interface FsWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: FsPermissionMode;
  }) => Promise<FileSystemDirectoryHandle>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandle>;
}

interface PermissionHandle {
  queryPermission?: (descriptor: { mode: FsPermissionMode }) => Promise<PermissionState>;
  requestPermission?: (descriptor: { mode: FsPermissionMode }) => Promise<PermissionState>;
}

const HANDLE_DB_NAME = 'courtready-fs-handles';
const HANDLE_STORE = 'handles';
const LINKED_FOLDER_KEY = 'linked-folder';
const EXPORT_FOLDER_KEY = 'export-folder';

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && typeof (window as FsWindow).showDirectoryPicker === 'function';
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HANDLE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) {
        db.createObjectStore(HANDLE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open handle store.'));
  });
}

async function saveHandle(key: string, handle: FileSystemDirectoryHandle | null): Promise<void> {
  const db = await openHandleDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(HANDLE_STORE, 'readwrite');
    const store = tx.objectStore(HANDLE_STORE);
    if (handle) {
      store.put(handle, key);
    } else {
      store.delete(key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to persist folder handle.'));
  });
  db.close();
}

async function loadHandle(key: string): Promise<FileSystemDirectoryHandle | null> {
  const db = await openHandleDb();
  const handle = await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
    const tx = db.transaction(HANDLE_STORE, 'readonly');
    const req = tx.objectStore(HANDLE_STORE).get(key);
    req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to load folder handle.'));
  });
  db.close();
  return handle;
}

export async function saveLinkedFolderHandle(
  handle: FileSystemDirectoryHandle | null,
): Promise<void> {
  await saveHandle(LINKED_FOLDER_KEY, handle);
}

export async function loadLinkedFolderHandle(): Promise<FileSystemDirectoryHandle | null> {
  return loadHandle(LINKED_FOLDER_KEY);
}

export async function saveExportFolderHandle(
  handle: FileSystemDirectoryHandle | null,
): Promise<void> {
  await saveHandle(EXPORT_FOLDER_KEY, handle);
}

export async function loadExportFolderHandle(): Promise<FileSystemDirectoryHandle | null> {
  return loadHandle(EXPORT_FOLDER_KEY);
}

export async function checkDirectoryPermission(
  handle: FileSystemDirectoryHandle,
  mode: FsPermissionMode,
  promptUser: boolean,
): Promise<PermissionState> {
  const permHandle = handle as unknown as PermissionHandle;
  if (typeof permHandle.queryPermission !== 'function') {
    return 'granted';
  }
  const current = await permHandle.queryPermission({ mode });
  if (current === 'granted') return 'granted';
  if (!promptUser || typeof permHandle.requestPermission !== 'function') {
    return current;
  }
  return permHandle.requestPermission({ mode });
}

export async function pickDirectory(
  mode: FsPermissionMode,
  id: string,
): Promise<FileSystemDirectoryHandle | null> {
  const w = window as FsWindow;
  if (!w.showDirectoryPicker) {
    throw new Error('File System Access API is not supported in this browser.');
  }
  try {
    return await w.showDirectoryPicker({ id, mode });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    throw err;
  }
}

export async function pickExhibitFilesWithPicker(): Promise<File[] | null> {
  const w = window as FsWindow;
  if (!w.showOpenFilePicker) return null;
  try {
    const handles = await w.showOpenFilePicker({
      multiple: true,
      types: [
        {
          description: 'Court Exhibits (PDF, Images, Text, Email)',
          accept: {
            'application/pdf': ['.pdf'],
            'image/png': ['.png'],
            'image/jpeg': ['.jpg', '.jpeg'],
            'image/webp': ['.webp'],
            'text/plain': ['.txt', '.md'],
            'text/csv': ['.csv'],
            'message/rfc822': ['.eml'],
          },
        },
      ],
    });
    return Promise.all(handles.map((h) => h.getFile()));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return [];
    }
    throw err;
  }
}

function detectSupportedKind(fileName: string): ExhibitKind | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image';
  return null;
}

export async function scanDirectoryFiles(
  dirHandle: FileSystemDirectoryHandle,
  maxDepth = 4,
): Promise<LinkedFileEntry[]> {
  const results: LinkedFileEntry[] = [];

  async function walk(current: FileSystemDirectoryHandle, prefix: string, depth: number): Promise<void> {
    if (depth > maxDepth) return;
    const entries = (current as unknown as {
      values: () => AsyncIterable<FileSystemHandle>;
    }).values();

    for await (const entry of entries) {
      if (entry.kind === 'directory') {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        await walk(
          entry as FileSystemDirectoryHandle,
          prefix ? `${prefix}/${entry.name}` : entry.name,
          depth + 1,
        );
      } else if (entry.kind === 'file') {
        const kind = detectSupportedKind(entry.name);
        if (!kind) continue;
        const fileHandle = entry as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
        results.push({
          key: `linked:${relativePath}`,
          fileName: entry.name,
          relativePath,
          sizeBytes: file.size,
          lastModified: file.lastModified,
          kind,
          handle: fileHandle,
        });
      }
    }
  }

  await walk(dirHandle, '', 0);
  results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  return results;
}

export async function readLinkedFile(entry: LinkedFileEntry): Promise<File> {
  return entry.handle.getFile();
}

export async function writeFilesToDirectory(
  dirHandle: FileSystemDirectoryHandle,
  files: Array<{ name: string; bytes: Uint8Array }>,
): Promise<string[]> {
  const perm = await checkDirectoryPermission(dirHandle, 'readwrite', true);
  if (perm !== 'granted') {
    throw new Error('Write permission to the selected output folder was denied.');
  }

  const written: string[] = [];
  for (const f of files) {
    const fileHandle = await dirHandle.getFileHandle(f.name, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(f.bytes.slice().buffer);
    await writable.close();
    written.push(f.name);
  }
  return written;
}

export async function saveSingleFileWithPickerOrDownload(
  suggestedName: string,
  bytes: Uint8Array,
  mimeType: string,
  fallbackDownload: (blob: Blob, filename: string) => void,
): Promise<'saved-picker' | 'downloaded' | 'cancelled'> {
  const w = window as FsWindow;
  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const ext = suggestedName.toLowerCase().endsWith('.zip') ? '.zip' : '.pdf';
      const handle = await w.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: ext === '.zip' ? 'ZIP Archive' : 'PDF Document',
            accept: { [mimeType]: [ext] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(bytes.slice().buffer);
      await writable.close();
      return 'saved-picker';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to standard download if picker fails unexpectedly
    }
  }
  fallbackDownload(new Blob([bytes.slice().buffer], { type: mimeType }), suggestedName);
  return 'downloaded';
}
