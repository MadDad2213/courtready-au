import { loadJsZip } from './heavyModules';
import type { ExhibitItem, MatterConfig, ReminderItem } from './types';

const MAGIC_HEADER = 'CRDY_ENC_V1';
const SALT_LEN = 16;
const IV_LEN = 12;

export const BACKUP_LOCAL_STORAGE_KEYS = [
  'courtready-chronology',
  'courtready-ledger',
  'courtready-prep-pins',
  'courtready-prep-checklist',
  'courtready-law-pins',
  'courtready-start-progress',
] as const;

export type BackupLocalData = Partial<Record<(typeof BACKUP_LOCAL_STORAGE_KEYS)[number], string>>;

export function collectBackupLocalData(
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof localStorage !== 'undefined' ? localStorage : undefined,
): BackupLocalData {
  const out: BackupLocalData = {};
  if (!storage) return out;
  for (const key of BACKUP_LOCAL_STORAGE_KEYS) {
    try {
      const value = storage.getItem(key);
      if (value !== null) {
        out[key] = value;
      }
    } catch {
      // Ignore unavailable storage keys
    }
  }
  return out;
}

export function restoreBackupLocalData(
  localData: BackupLocalData | undefined,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof localStorage !== 'undefined' ? localStorage : undefined,
): number {
  if (!localData || !storage) return 0;
  let restoredCount = 0;
  for (const key of BACKUP_LOCAL_STORAGE_KEYS) {
    const value = localData[key];
    if (typeof value === 'string') {
      try {
        storage.setItem(key, value);
        restoredCount += 1;
      } catch {
        // Ignore quota or unavailable storage errors
      }
    }
  }
  return restoredCount;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.slice().buffer,
      iterations: 150_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

interface ArchiveManifest {
  schemaVersion: 1 | 2;
  exportedAt: string;
  matter: MatterConfig;
  exhibits: Array<Omit<ExhibitItem, 'data'> & { archivePath: string }>;
  reminders: ReminderItem[];
  localData?: BackupLocalData;
}

export async function exportEncryptedArchive(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
  reminders: ReminderItem[],
  password: string,
  localData: BackupLocalData = collectBackupLocalData(),
): Promise<Uint8Array> {
  if (password.length < 4) {
    throw new Error('Choose a backup password of at least 4 characters.');
  }

  const JSZip = await loadJsZip();
  const zip = new JSZip();
  const manifestExhibits: ArchiveManifest['exhibits'] = [];

  for (const ex of exhibits) {
    const archivePath = `files/${ex.id}_${ex.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    zip.file(archivePath, new Uint8Array(ex.data));
    const { data: _d, ...meta } = ex;
    manifestExhibits.push({ ...meta, archivePath });
  }

  const manifest: ArchiveManifest = {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    matter,
    exhibits: manifestExhibits,
    reminders,
    localData,
  };

  zip.file('manifest.json', JSON.stringify(manifest));
  const plainZip = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveKey(password, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plainZip.slice().buffer,
  );

  const magicBytes = new TextEncoder().encode(MAGIC_HEADER);
  const cipherBytes = new Uint8Array(cipherBuf);
  const out = new Uint8Array(magicBytes.length + SALT_LEN + IV_LEN + cipherBytes.length);
  out.set(magicBytes, 0);
  out.set(salt, magicBytes.length);
  out.set(iv, magicBytes.length + SALT_LEN);
  out.set(cipherBytes, magicBytes.length + SALT_LEN + IV_LEN);
  return out;
}

export interface RestoredArchive {
  matter: MatterConfig;
  exhibits: ExhibitItem[];
  reminders: ReminderItem[];
  localData?: BackupLocalData;
}

/** Points saved timeline events and pinned files at the restored copies of their files. */
function relinkExhibits(raw: string, fileIds: Map<string, string>): string {
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return raw;
    return JSON.stringify(
      rows.map((row) => {
        const newId = fileIds.get(row?.exhibitId);
        return newId ? { ...row, exhibitId: newId } : row;
      }),
    );
  } catch {
    return raw;
  }
}

/**
 * Gives everything in a backup a new id. The case it came from may still be in this browser,
 * and saving rows under their old ids would move them out of that case.
 */
export function assignNewIds(
  restored: RestoredArchive,
  newId: () => string = () => crypto.randomUUID(),
): RestoredArchive {
  const matterId = newId();
  const fileIds = new Map(restored.exhibits.map((ex) => [ex.id, newId()]));
  const localData = restored.localData && { ...restored.localData };
  for (const key of ['courtready-chronology', 'courtready-prep-pins'] as const) {
    const raw = localData?.[key];
    if (localData && typeof raw === 'string') localData[key] = relinkExhibits(raw, fileIds);
  }
  return {
    matter: { ...restored.matter, id: matterId },
    exhibits: restored.exhibits.map((ex) => ({ ...ex, id: fileIds.get(ex.id) ?? newId(), matterId })),
    reminders: restored.reminders.map((r) => ({
      ...r,
      id: newId(),
      matterId,
      linkedExhibitId: fileIds.get(r.linkedExhibitId) ?? '',
    })),
    localData,
  };
}

export async function importEncryptedArchive(
  rawBytes: ArrayBuffer,
  password: string,
): Promise<RestoredArchive> {
  const bytes = new Uint8Array(rawBytes);
  const magicBytes = new TextEncoder().encode(MAGIC_HEADER);
  const header = new TextDecoder().decode(bytes.slice(0, magicBytes.length));
  if (header !== MAGIC_HEADER) {
    throw new Error('Not a valid .courtready encrypted archive.');
  }

  const saltStart = magicBytes.length;
  const ivStart = saltStart + SALT_LEN;
  const dataStart = ivStart + IV_LEN;
  const salt = bytes.slice(saltStart, ivStart);
  const iv = bytes.slice(ivStart, dataStart);
  const cipher = bytes.slice(dataStart);

  const key = await deriveKey(password, salt);
  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher.slice().buffer);
  } catch {
    throw new Error('Incorrect password or corrupted .courtready archive.');
  }

  const JSZip = await loadJsZip();
  const zip = await JSZip.loadAsync(plainBuf);
  const manifestText = await zip.file('manifest.json')?.async('string');
  if (!manifestText) {
    throw new Error('Archive is missing manifest.json.');
  }
  const manifest = JSON.parse(manifestText) as ArchiveManifest;
  const restoredExhibits: ExhibitItem[] = [];

  for (const meta of manifest.exhibits) {
    const fileEntry = zip.file(meta.archivePath);
    if (!fileEntry) continue;
    const data = await fileEntry.async('arraybuffer');
    const { archivePath: _ap, ...exFields } = meta;
    restoredExhibits.push({ ...exFields, data });
  }

  return {
    matter: manifest.matter,
    exhibits: restoredExhibits,
    reminders: manifest.reminders ?? [],
    localData: manifest.localData,
  };
}
