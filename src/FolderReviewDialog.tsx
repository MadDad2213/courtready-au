import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DialogQuickExit } from './DialogQuickExit';
import type { FolderFileType, SortedFolderFile } from './folderFiles';

const LARGE_BYTES = 500 * 1024 * 1024;

const TYPE_LABELS: Array<[FolderFileType, string]> = [
  ['pdf', 'PDFs'],
  ['image', 'Images'],
  ['text', 'Text and email'],
];

interface FolderReviewDialogProps {
  name: string;
  files: SortedFolderFile[];
  /** Set while files are being added. */
  adding: { done: number; total: number } | null;
  formatBytes: (bytes: number) => string;
  onAdd: (files: SortedFolderFile[]) => void;
  onStop: () => void;
  onCancel: () => void;
}

const plural = (n: number, word = 'file') => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Shows what was found in a folder, so nothing is added until the person chooses it. */
export function FolderReviewDialog({
  name,
  files,
  adding,
  formatBytes,
  onAdd,
  onStop,
  onCancel,
}: FolderReviewDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [type, setType] = useState<'all' | FolderFileType>('all');
  const [chosen, setChosen] = useState<Set<string>>(
    () => new Set(files.filter((f) => f.group === 'ready').map((f) => f.path)),
  );

  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    headingRef.current?.focus();
    return () => el?.close();
  }, []);

  const usable = useMemo(() => files.filter((f) => f.group !== 'unsupported'), [files]);
  const unsupported = useMemo(() => files.filter((f) => f.group === 'unsupported'), [files]);
  const folders = useMemo(() => {
    const map = new Map<string, SortedFolderFile[]>();
    for (const f of usable) {
      if (type !== 'all' && f.type !== type) continue;
      map.set(f.folder, [...(map.get(f.folder) ?? []), f]);
    }
    return [...map];
  }, [usable, type]);
  const [openFolders, setOpenFolders] = useState<Set<string>>(
    () => new Set(usable.length <= 30 ? usable.map((f) => f.folder) : []),
  );

  const count = (group: SortedFolderFile['group']) => files.filter((f) => f.group === group).length;
  const selected = usable.filter((f) => chosen.has(f.path) && (type === 'all' || f.type === type));
  const selectedBytes = selected.reduce((sum, f) => sum + f.file.size, 0);

  const choose = (rows: SortedFolderFile[], on: boolean) => {
    const next = new Set(chosen);
    for (const { path } of rows) {
      if (on) next.add(path);
      else next.delete(path);
    }
    setChosen(next);
  };

  return (
    <dialog
      ref={ref}
      className="confirm-dialog folder-dialog"
      aria-labelledby="folder-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (adding) onStop();
        else onCancel();
      }}
    >
      <div className="confirm-dialog-head">
        <h2 id="folder-dialog-title" ref={headingRef} tabIndex={-1}>
          {name ? `Files in “${name}”` : 'Files found'}
        </h2>
        <DialogQuickExit />
      </div>

      {adding ? (
        <div className="folder-dialog-body">
          <p role="status" className="tabular-nums">
            Adding {adding.done} of {plural(adding.total)}…
          </p>
          <progress value={adding.done} max={adding.total} aria-label="Files added" />
        </div>
      ) : (
        <div className="folder-dialog-body">
          <p className="tabular-nums">
            We found {plural(files.length)}: {count('ready')} ready to add
            {count('restricted') > 0 && `, ${count('restricted')} may be restricted`}
            {count('duplicate') > 0 && `, ${count('duplicate')} exact ${count('duplicate') === 1 ? 'copy' : 'copies'}`}
            {unsupported.length > 0 && `, ${unsupported.length} cannot be added`}.
          </p>
          <p className="text-muted">
            Nothing leaves this device. Possible restricted files and copies are not ticked.
          </p>

          {usable.length > 0 && (
            <label className="folder-dialog-filter">
              Show
              <select
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as 'all' | FolderFileType)}
              >
                <option value="all">All types ({usable.length})</option>
                {TYPE_LABELS.map(([value, label]) => {
                  const n = usable.filter((f) => f.type === value).length;
                  return (
                    <option key={value} value={value} disabled={n === 0}>
                      {label} ({n})
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          {folders.map(([folder, rows]) => {
            const label = folder || 'Files dropped on their own';
            const ready = rows.filter((f) => f.group === 'ready');
            const picked = rows.filter((f) => chosen.has(f.path)).length;
            const open = openFolders.has(folder);
            return (
              <section key={folder} className="folder-group">
                <div className="folder-group-head">
                  <button
                    type="button"
                    className="btn folder-group-toggle"
                    aria-expanded={open}
                    onClick={() => {
                      const next = new Set(openFolders);
                      if (!next.delete(folder)) next.add(folder);
                      setOpenFolders(next);
                    }}
                  >
                    <span className="folder-group-name">{label}</span>
                    <span className="tabular-nums text-muted">
                      {picked} of {rows.length} chosen, {open ? 'hide' : 'show'}
                    </span>
                  </button>
                  {/* Only ready files, so a restricted file is always a deliberate choice */}
                  {ready.length > 0 && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => choose(picked > 0 ? rows : ready, picked === 0)}
                      aria-label={`${picked > 0 ? 'Untick all files' : 'Tick the ready files'} in ${label}`}
                    >
                      {picked > 0 ? 'Untick all' : 'Tick ready'}
                    </button>
                  )}
                </div>
                {open && (
                  <ul>
                    {rows.map((f) => (
                      <li key={f.path}>
                        <label>
                          <input
                            type="checkbox"
                            checked={chosen.has(f.path)}
                            onChange={(e) => choose([f], e.target.checked)}
                          />
                          <span>
                            <span className="folder-file-name">{f.file.name}</span>{' '}
                            <span className="text-muted tabular-nums">{formatBytes(f.file.size)}</span>
                            {f.group === 'restricted' && (
                              <span className="folder-file-note">
                                May be restricted: {f.reason}. Check before you use it.
                              </span>
                            )}
                            {f.group === 'duplicate' && (
                              <span className="folder-file-note">Exact copy. {f.reason}.</span>
                            )}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}

          {unsupported.length > 0 && (
            <section className="folder-group">
              <h3>Cannot be added ({unsupported.length})</h3>
              <ul>
                {unsupported.map((f) => (
                  <li key={f.path}>
                    <span className="folder-file-name">{f.path}</span>
                    <span className="folder-file-note">{f.reason}.</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {!adding && selectedBytes > LARGE_BYTES && (
        <p className="folder-dialog-warn" role="status">
          That is {formatBytes(selectedBytes)}. This much may slow down or fill your browser. Try
          fewer files at a time.
        </p>
      )}
      <div className="confirm-dialog-actions">
        {adding ? (
          <button type="button" className="btn" onClick={onStop}>
            Stop
          </button>
        ) : (
          <>
            <button type="button" className="btn" onClick={onCancel}>
              {usable.length > 0 ? 'Cancel' : 'Close'}
            </button>
            {usable.length > 0 && (
              <button
                type="button"
                className="btn btn-primary tabular-nums"
                disabled={selected.length === 0}
                onClick={() => onAdd(selected)}
              >
                Add {plural(selected.length)}
              </button>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
