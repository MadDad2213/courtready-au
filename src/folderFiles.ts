import { computeSha256, detectRestrictedFilename } from './safety';
import type { ExhibitItem } from './types';

export interface FolderFile {
  file: File;
  /** Path from the chosen folder, such as `Case/School/report.pdf`. */
  path: string;
}

export type FolderFileType = 'pdf' | 'image' | 'text';
export type FolderFileGroup = 'ready' | 'restricted' | 'duplicate' | 'unsupported';

export interface SortedFolderFile extends FolderFile {
  folder: string;
  type: FolderFileType | null;
  group: FolderFileGroup;
  reason: string;
}

/** Matches what `inspectFile` accepts. */
export function fileTypeFor(name: string): FolderFileType | null {
  if (/\.pdf$/i.test(name)) return 'pdf';
  if (/\.(png|jpe?g|webp)$/i.test(name)) return 'image';
  if (/\.(txt|md|csv|eml)$/i.test(name)) return 'text';
  return null;
}

function unsupportedReason(name: string): string {
  if (/\.(docx?|odt|rtf|pages|xlsx?|pptx?)$/i.test(name)) return 'Save it as a PDF first, then add it';
  if (/\.(heic|heif|gif|bmp|tiff?)$/i.test(name)) return 'Save it as a JPG or PDF first, then add it';
  if (/\.(mp3|m4a|wav|mp4|mov|avi|mkv|3gp)$/i.test(name)) return 'Audio and video cannot go in a PDF bundle';
  if (/\.(zip|rar|7z)$/i.test(name)) return 'Unzip it first, then add the files inside';
  return 'This type of file cannot be added';
}

/** Files that computers create for themselves, such as `.DS_Store`, `Thumbs.db` and Word lock files. */
function isSystemFile(path: string): boolean {
  const parts = path.split('/');
  return (
    parts.some((part) => part.startsWith('.') || part === 'node_modules' || part === '__MACOSX') ||
    /^(thumbs\.db|desktop\.ini|~\$.*)$/i.test(parts[parts.length - 1])
  );
}

export async function sortFolderFiles(
  files: FolderFile[],
  existing: Array<Pick<ExhibitItem, 'sha256' | 'sizeBytes'>>,
): Promise<SortedFolderFile[]> {
  const usable = files
    .filter(({ path }) => !isSystemFile(path))
    .sort((a, b) => a.path.localeCompare(b.path, 'en-AU', { numeric: true }));

  // Only files of the same size can be exact copies, so nothing else needs to be read
  const sizes = new Map<number, number>();
  for (const { sizeBytes } of existing) sizes.set(sizeBytes, 1);
  for (const { file } of usable) sizes.set(file.size, (sizes.get(file.size) ?? 0) + 1);
  const inBundle = new Set(existing.map((ex) => ex.sha256).filter(Boolean));
  const inFolder = new Map<string, string>();

  const sorted: SortedFolderFile[] = [];
  for (const { file, path } of usable) {
    const slash = path.lastIndexOf('/');
    const type = fileTypeFor(file.name);
    const row = { file, path, folder: slash > 0 ? path.slice(0, slash) : '', type };
    const add = (group: FolderFileGroup, reason = '') => sorted.push({ ...row, group, reason });

    if (!type) {
      add('unsupported', unsupportedReason(file.name));
      continue;
    }
    if (file.size === 0) {
      add('unsupported', 'This file is empty');
      continue;
    }
    if ((sizes.get(file.size) ?? 0) > 1) {
      let hash: string;
      try {
        hash = await computeSha256(await file.arrayBuffer());
      } catch {
        add('unsupported', 'This file could not be read');
        continue;
      }
      if (inBundle.has(hash)) {
        add('duplicate', 'Already in this bundle');
        continue;
      }
      const copyOf = inFolder.get(hash);
      if (copyOf) {
        add('duplicate', `Same as ${copyOf}`);
        continue;
      }
      inFolder.set(hash, path);
    }
    const restricted = path.split('/').map(detectRestrictedFilename).find(Boolean);
    if (restricted) add('restricted', restricted);
    else add('ready');
  }
  return sorted;
}

/** Reads dropped files and folders, including every subfolder. */
export async function readDroppedEntries(entries: FileSystemEntry[]): Promise<FolderFile[]> {
  const found: FolderFile[] = [];
  const visit = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      );
      found.push({ file, path: entry.fullPath.replace(/^\//, '') });
      return;
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    for (;;) {
      // Browsers return at most 100 entries per call, then an empty list
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
        reader.readEntries(resolve, reject),
      );
      if (batch.length === 0) return;
      for (const child of batch) await visit(child);
    }
  };
  for (const entry of entries) await visit(entry);
  return found;
}

/** Phones and older browsers may only be able to pick single files. */
export function canPickFolder(): boolean {
  return typeof HTMLInputElement !== 'undefined' && 'webkitdirectory' in HTMLInputElement.prototype;
}
