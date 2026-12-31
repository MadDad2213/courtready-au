import Dexie, { type Table } from 'dexie';
import type { ExhibitItem, MatterBackupJson, MatterConfig, ReminderItem } from './types';
import { localIsoDate } from './auDate';

class CourtReadyDB extends Dexie {
  matter!: Table<MatterConfig, string>;
  exhibits!: Table<ExhibitItem, string>;
  reminders!: Table<ReminderItem, string>;

  constructor() {
    super('courtready-au');
    this.version(1).stores({
      matter: 'id',
      exhibits: 'id, order, addedAt',
    });
    this.version(2)
      .stores({
        matter: 'id, updatedAt',
        exhibits: 'id, matterId, order, addedAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('matter')
          .toCollection()
          .modify((m: Record<string, unknown>) => {
            m.courtName ??= 'Federal Circuit and Family Court of Australia';
            m.parties ??= '';
            m.bundleDate ??= '';
            m.numberingStyle ??= 'numeric';
            m.includeCoverPage ??= false;
            m.includeAnnexureCerts ??= false;
            m.maxPartMb ??= 0;
            m.stampPosition ??= 'top-right';
            m.stampMargin ??= 24;
            m.stampFontSize ??= 9;
          });
        await tx
          .table('exhibits')
          .toCollection()
          .modify((ex: Record<string, unknown>) => {
            ex.matterId ??= 'active';
            ex.sha256 ??= '';
            ex.excluded ??= false;
            ex.restrictedReason ??= null;
            ex.restrictedConfirmed ??= false;
          });
      });
    this.version(3)
      .stores({
        matter: 'id, updatedAt',
        exhibits: 'id, matterId, order, addedAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('matter')
          .toCollection()
          .modify((m: Record<string, unknown>) => {
            m.filingDivision ??= 'final';
            m.portalParts ??= [];
          });
      });
    this.version(4)
      .stores({
        matter: 'id, updatedAt',
        exhibits: 'id, matterId, order, addedAt',
        reminders: 'id, matterId, dueAt, completed, createdAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('exhibits')
          .toCollection()
          .modify((ex: Record<string, unknown>) => {
            ex.harmanProtected ??= false;
          });
      });
  }
}

export const db = new CourtReadyDB();

export function createDefaultMatter(id = 'active'): MatterConfig {
  return {
    id,
    courtName: 'Federal Circuit and Family Court of Australia',
    fileNumber: '',
    parties: '',
    bundleTitle: 'Index of Annexures',
    bundleDate: localIsoDate(),
    deponent: '',
    exhibitPrefix: 'EX',
    numberingStyle: 'numeric',
    includeCoverPage: false,
    includeAnnexureCerts: false,
    maxPartMb: 0,
    stampPosition: 'top-right',
    stampMargin: 24,
    stampFontSize: 9,
    filingDivision: 'final',
    portalParts: [],
    updatedAt: Date.now(),
  };
}

export const DEFAULT_MATTER: MatterConfig = createDefaultMatter('active');

export async function listMatters(): Promise<MatterConfig[]> {
  const all = await db.matter.orderBy('updatedAt').reverse().toArray();
  if (all.length === 0) {
    const def = createDefaultMatter('active');
    await db.matter.put(def);
    return [def];
  }
  return all;
}

export async function loadMatter(id: string): Promise<MatterConfig> {
  const existing = await db.matter.get(id);
  if (existing) return existing;
  const def = createDefaultMatter(id);
  await db.matter.put(def);
  return def;
}

export async function saveMatter(matter: MatterConfig): Promise<void> {
  await db.matter.put({ ...matter, updatedAt: Date.now() });
}

export async function createNewMatter(bundleTitle = 'New Bundle'): Promise<MatterConfig> {
  const matter: MatterConfig = {
    ...createDefaultMatter(crypto.randomUUID()),
    bundleTitle,
  };
  await db.matter.put(matter);
  return matter;
}

export async function deleteMatter(id: string): Promise<void> {
  await db.transaction('rw', db.matter, db.exhibits, db.reminders, async () => {
    await db.exhibits.where('matterId').equals(id).delete();
    await db.reminders.where('matterId').equals(id).delete();
    await db.matter.delete(id);
  });
}

export async function loadExhibits(matterId: string): Promise<ExhibitItem[]> {
  const rows = await db.exhibits.where('matterId').equals(matterId).toArray();
  return rows.sort((a, b) => a.order - b.order);
}

export async function addExhibits(items: ExhibitItem[]): Promise<void> {
  await db.exhibits.bulkPut(items);
}

export async function updateExhibit(
  id: string,
  patch: Partial<
    Pick<
      ExhibitItem,
      | 'code'
      | 'date'
      | 'description'
      | 'fileName'
      | 'order'
      | 'excluded'
      | 'restrictedConfirmed'
      | 'harmanProtected'
    >
  >,
): Promise<void> {
  await db.exhibits.update(id, patch);
}

export async function removeExhibit(id: string): Promise<void> {
  await db.exhibits.delete(id);
}

export async function resequenceExhibits(items: ExhibitItem[]): Promise<void> {
  await db.transaction('rw', db.exhibits, async () => {
    for (let i = 0; i < items.length; i++) {
      await db.exhibits.update(items[i].id, {
        order: i,
        code: items[i].code,
      });
    }
  });
}

export async function clearMatterExhibits(matterId: string): Promise<void> {
  await db.exhibits.where('matterId').equals(matterId).delete();
}

export function buildMatterBackupJson(
  matter: MatterConfig,
  exhibits: ExhibitItem[],
): MatterBackupJson {
  const { id: _id, updatedAt: _u, ...matterMeta } = matter;
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    note: 'Metadata-only backup (no binary PDF/image payloads). Re-attach source files after import if needed.',
    matter: matterMeta,
    exhibits: exhibits.map((ex) => ({
      order: ex.order,
      code: ex.code,
      date: ex.date,
      description: ex.description,
      fileName: ex.fileName,
      pageCount: ex.pageCount,
      sizeBytes: ex.sizeBytes,
      sha256: ex.sha256,
      excluded: ex.excluded,
      restrictedReason: ex.restrictedReason,
    })),
  };
}

export function parseMatterBackupJson(rawText: string): MatterBackupJson {
  const parsed = JSON.parse(rawText) as Partial<MatterBackupJson>;
  if (!parsed || parsed.schemaVersion !== 1 || !parsed.matter || !Array.isArray(parsed.exhibits)) {
    throw new Error('Invalid CourtReady AU JSON backup format.');
  }
  return parsed as MatterBackupJson;
}

export async function loadReminders(matterId: string): Promise<ReminderItem[]> {
  const rows = await db.reminders.where('matterId').equals(matterId).toArray();
  return rows.sort((a, b) => a.dueAt - b.dueAt);
}

export async function saveReminder(item: ReminderItem): Promise<void> {
  await db.reminders.put(item);
}

export async function saveRemindersBulk(items: ReminderItem[]): Promise<void> {
  await db.reminders.bulkPut(items);
}

export async function deleteReminder(id: string): Promise<void> {
  await db.reminders.delete(id);
}
