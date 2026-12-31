import { describe, expect, it } from 'vitest';
import { isConvertibleFormat } from './converters';
import { fileTypeFor, readDroppedEntries, sortFolderFiles } from './folderFiles';
import { computeSha256 } from './safety';

const item = (path: string, body = path) => ({
  path,
  file: new File([body], path.split('/').pop()!),
});
const groups = (rows: Array<{ path: string; group: string }>) =>
  Object.fromEntries(rows.map((r) => [r.path, r.group]));

describe('sorting files from a folder', () => {
  it('finds usable files in every subfolder, in natural order', async () => {
    const rows = await sortFolderFiles(
      [item('Case/b/deep/er/still/10.pdf'), item('Case/b/deep/er/still/2.PDF'), item('Case/a.eml')],
      [],
    );
    expect(rows.map((r) => r.path)).toEqual([
      'Case/a.eml',
      'Case/b/deep/er/still/2.PDF',
      'Case/b/deep/er/still/10.pdf',
    ]);
    expect(rows.every((r) => r.group === 'ready')).toBe(true);
    expect(rows[1]).toMatchObject({ folder: 'Case/b/deep/er/still', type: 'pdf' });
  });

  it('explains files it cannot use, and leaves out system files', async () => {
    const rows = await sortFolderFiles(
      [
        item('Case/letter.docx'),
        item('Case/video.mp4'),
        item('Case/empty.pdf', ''),
        item('Case/.DS_Store'),
        item('Case/Thumbs.db'),
        item('Case/~$letter.docx'),
        item('Case/.git/notes.txt'),
      ],
      [],
    );
    expect(rows.map((r) => [r.path, r.group])).toEqual([
      ['Case/empty.pdf', 'unsupported'],
      ['Case/letter.docx', 'unsupported'],
      ['Case/video.mp4', 'unsupported'],
    ]);
    expect(rows[0].reason).toMatch(/empty/i);
    expect(rows[1].reason).toMatch(/PDF/);
  });

  it('flags restricted files by file or folder name', async () => {
    const rows = await sortFolderFiles(
      [item('Case/Child Impact Report.pdf'), item('Case/Child Impact Report/page 1.png'), item('Case/ok.pdf')],
      [],
    );
    expect(groups(rows)).toEqual({
      'Case/Child Impact Report.pdf': 'restricted',
      'Case/Child Impact Report/page 1.png': 'restricted',
      'Case/ok.pdf': 'ready',
    });
  });

  it('spots exact copies in the folder and in the bundle, but not files of the same size', async () => {
    const sha256 = await computeSha256(await new Blob(['in bundle']).arrayBuffer());
    const rows = await sortFolderFiles(
      [
        item('Case/1.pdf', 'same'),
        item('Case/2.pdf', 'same'),
        item('Case/3.pdf', 'diff'),
        item('Case/4.pdf', 'in bundle'),
      ],
      [{ sha256, sizeBytes: 9 }],
    );
    expect(groups(rows)).toEqual({
      'Case/1.pdf': 'ready',
      'Case/2.pdf': 'duplicate',
      'Case/3.pdf': 'ready',
      'Case/4.pdf': 'duplicate',
    });
  });

  it('keeps going when one file cannot be read', async () => {
    const bad = item('Case/bad.pdf', 'same');
    bad.file.arrayBuffer = () => Promise.reject(new Error('gone'));
    const rows = await sortFolderFiles([bad, item('Case/good.pdf', 'same')], []);
    expect(groups(rows)).toEqual({ 'Case/bad.pdf': 'unsupported', 'Case/good.pdf': 'ready' });
  });

  it('accepts the same text, email and WEBP files as the file picker', () => {
    for (const ext of ['txt', 'md', 'csv', 'eml', 'webp', 'docx', 'zip']) {
      expect(fileTypeFor(`a.${ext}`) !== null).toBe(isConvertibleFormat(`a.${ext}`));
    }
  });
});

describe('reading a dropped folder', () => {
  const fileEntry = (path: string) => ({
    isFile: true,
    isDirectory: false,
    name: path.split('/').pop(),
    fullPath: `/${path}`,
    file: (ok: (f: File) => void) => ok(item(path).file),
  });
  const folder = (path: string, children: unknown[]) => ({
    isFile: false,
    isDirectory: true,
    name: path.split('/').pop(),
    fullPath: `/${path}`,
    createReader: () => {
      // Browsers hand back at most 100 entries at a time
      let at = 0;
      return { readEntries: (ok: (e: unknown[]) => void) => ok(children.slice(at, (at += 100))) };
    },
  });

  it('reads every batch and every subfolder', async () => {
    const many = Array.from({ length: 250 }, (_, i) => fileEntry(`Case/many/${i}.pdf`));
    const root = folder('Case', [folder('Case/many', many), fileEntry('Case/top.pdf')]);
    const found = await readDroppedEntries([root] as unknown as FileSystemEntry[]);
    expect(found).toHaveLength(251);
    expect(found.some((f) => f.path === 'Case/many/249.pdf')).toBe(true);
  });
});
