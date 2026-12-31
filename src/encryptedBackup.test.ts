import { describe, expect, it } from 'vitest';
import { createDefaultMatter } from './db';
import {
  assignNewIds,
  exportEncryptedArchive,
  importEncryptedArchive,
  type RestoredArchive,
} from './encryptedBackup';
import type { ExhibitItem, ReminderItem } from './types';

const exhibit: ExhibitItem = {
  id: 'file-1',
  matterId: 'case-1',
  order: 0,
  code: 'EX-1',
  date: '',
  description: 'School letter',
  fileName: 'letter.pdf',
  mimeType: 'application/pdf',
  kind: 'pdf',
  pageCount: 1,
  sizeBytes: 3,
  sha256: 'abc',
  excluded: false,
  restrictedReason: null,
  restrictedConfirmed: false,
  data: new Uint8Array([1, 2, 3]).buffer,
  addedAt: 1,
};

const reminder: ReminderItem = {
  id: 'reminder-1',
  matterId: 'case-1',
  title: 'Hearing',
  dueDate: '2027-02-03',
  dueTime: '',
  dueAt: 1,
  category: 'Hearing / Interview',
  priority: 'High',
  linkedExhibitId: 'file-1',
  notes: '',
  completed: false,
  createdAt: 1,
};

const backup = (): RestoredArchive => ({
  matter: createDefaultMatter('case-1'),
  exhibits: [exhibit],
  reminders: [reminder, { ...reminder, id: 'reminder-2', linkedExhibitId: '' }],
  localData: {
    'courtready-chronology':
      '[{"id":"e1","exhibitId":"file-1"},{"id":"e2","exhibitId":"other-case-file"}]',
    'courtready-prep-pins': '[{"exhibitId":"file-1","note":"Ask about this"}]',
    'courtready-ledger': '[{"id":"l1"}]',
  },
});

const counter = () => {
  let n = 0;
  return () => `new-${++n}`;
};

describe('restoring a backup', () => {
  it('gives the case, files and reminders new ids so an existing case is not overwritten', () => {
    const restored = assignNewIds(backup(), counter());
    const ids = [
      restored.matter.id,
      ...restored.exhibits.map((e) => e.id),
      ...restored.reminders.map((r) => r.id),
    ];
    expect(new Set(ids).size).toBe(4);
    expect(ids.every((id) => id.startsWith('new-'))).toBe(true);
    for (const row of [...restored.exhibits, ...restored.reminders]) {
      expect(row.matterId).toBe(restored.matter.id);
    }
  });

  it('keeps links from reminders, the timeline and pinned files to the restored files', () => {
    const restored = assignNewIds(backup(), counter());
    const fileId = restored.exhibits[0].id;
    expect(restored.reminders.map((r) => r.linkedExhibitId)).toEqual([fileId, '']);
    expect(JSON.parse(restored.localData!['courtready-chronology']!)).toEqual([
      { id: 'e1', exhibitId: fileId },
      { id: 'e2', exhibitId: 'other-case-file' },
    ]);
    expect(JSON.parse(restored.localData!['courtready-prep-pins']!)).toEqual([
      { exhibitId: fileId, note: 'Ask about this' },
    ]);
    expect(restored.localData!['courtready-ledger']).toBe('[{"id":"l1"}]');
  });

  it('keeps file contents, and copes with damaged or missing tool data', () => {
    const damaged = { ...backup(), localData: { 'courtready-chronology': '{bad' } };
    const restored = assignNewIds(damaged, counter());
    expect([...new Uint8Array(restored.exhibits[0].data)]).toEqual([1, 2, 3]);
    expect(restored.localData).toEqual({ 'courtready-chronology': '{bad' });
    expect(assignNewIds({ ...backup(), localData: undefined }).localData).toBeUndefined();
  });

  it('survives a full encrypted round trip', async () => {
    const b = backup();
    const bytes = await exportEncryptedArchive(
      b.matter, b.exhibits, b.reminders, 'made-up-password', b.localData,
    );
    const opened = await importEncryptedArchive(bytes.slice().buffer, 'made-up-password');
    const restored = assignNewIds(opened, counter());
    expect(restored.exhibits[0].id).not.toBe('file-1');
    expect(restored.reminders[0].linkedExhibitId).toBe(restored.exhibits[0].id);
    expect([...new Uint8Array(restored.exhibits[0].data)]).toEqual([1, 2, 3]);
  });
});
