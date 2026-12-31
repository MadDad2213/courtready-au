import { useMemo, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AlertTriangle, Download, Plus, Trash2, Upload } from 'lucide-react';

type Kind =
  | 'Trust Deposit'
  | 'Drawn Invoice'
  | 'Direct Third-Party Payment'
  | 'Fee Estimate'
  | 'Refund';

interface Entry {
  id: string;
  date: string;
  kind: Kind;
  description: string;
  amount: number;
}

const KINDS: Kind[] = [
  'Trust Deposit',
  'Drawn Invoice',
  'Direct Third-Party Payment',
  'Fee Estimate',
  'Refund',
];

const STORAGE_KEY = 'courtready-ledger';

function loadEntries(): Entry[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Entry[];
  } catch {
    return [];
  }
}

const audFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmtAud(n: number): string {
  return audFormatter.format(n);
}

const auDateFormatter = new Intl.DateTimeFormat('en-AU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function formatAUDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? isoDate : auDateFormatter.format(parsed);
}

export function LedgerTab() {
  const [entries, setEntries] = useState<Entry[]>(loadEntries);
  const [draft, setDraft] = useState(() => ({
    date: new Date().toISOString().slice(0, 10),
    kind: 'Trust Deposit' as Kind,
    description: '',
    amount: '',
  }));
  const [gstRate, setGstRate] = useState(10);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const save = (next: Entry[]) => {
    setEntries(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const sorted = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );

  const totals = useMemo(() => {
    let trustIn = 0;
    let drawn = 0;
    let direct = 0;
    let estimates = 0;
    let refunds = 0;
    for (const e of entries) {
      if (e.kind === 'Trust Deposit') trustIn += e.amount;
      else if (e.kind === 'Drawn Invoice') drawn += e.amount;
      else if (e.kind === 'Direct Third-Party Payment') direct += e.amount;
      else if (e.kind === 'Fee Estimate') estimates += e.amount;
      else if (e.kind === 'Refund') refunds += e.amount;
    }
    const trustBalance = trustIn + refunds - drawn;
    const exGst = drawn / (1 + gstRate / 100);
    const gstAmount = drawn - exGst;
    const estimateGap = drawn - estimates;
    return { trustIn, drawn, direct, estimates, refunds, trustBalance, exGst, gstAmount, estimateGap };
  }, [entries, gstRate]);

  const duplicateIds = useMemo(() => {
    return new Set(
      entries
        .filter((x, i) =>
          entries.some(
            (y, j) =>
              i !== j &&
              x.date === y.date &&
              x.amount === y.amount &&
              x.description.trim().toLowerCase() === y.description.trim().toLowerCase(),
          ),
        )
        .map((x) => x.id),
    );
  }, [entries]);

  const add = () => {
    const amount = Number(draft.amount);
    if (!draft.date || !draft.description.trim() || !Number.isFinite(amount) || amount <= 0) return;
    save([
      ...entries,
      {
        id: crypto.randomUUID(),
        date: draft.date,
        kind: draft.kind,
        description: draft.description.trim(),
        amount,
      },
    ]);
    setDraft({ ...draft, description: '', amount: '' });
  };

  const exportCsv = () => {
    const rows = [
      ['Date', 'Category', 'Description', 'Amount_AUD'],
      ...sorted.map((e) => [
        e.date,
        e.kind,
        `"${e.description.replace(/"/g, '""')}"`,
        e.amount.toFixed(2),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'costs-trust-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const imported: Entry[] = [];
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((s) => s.replace(/^"|"$/g, '').trim());
      if (parts.length < 4) continue;
      const [date, kindRaw, description, amtStr] = parts;
      const amount = Number(amtStr);
      const kind = KINDS.includes(kindRaw as Kind) ? (kindRaw as Kind) : 'Drawn Invoice';
      if (date && description && Number.isFinite(amount) && amount > 0) {
        imported.push({ id: crypto.randomUUID(), date, kind, description, amount });
      }
    }
    if (imported.length > 0) save([...entries, ...imported]);
  };

  const exportPdf = async () => {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const page = pdf.addPage([595.28, 841.89]);

    page.drawText('Costs & Trust Account Reconciliation', { x: 40, y: 796, size: 15, font: bold });
    page.drawText(
      `Trust Balance: ${fmtAud(totals.trustBalance)} | Drawn Invoices: ${fmtAud(totals.drawn)} | Estimates: ${fmtAud(totals.estimates)}`,
      { x: 40, y: 776, size: 9.5, font },
    );
    page.drawText(
      `Ex-GST: ${fmtAud(totals.exGst)} | GST (${gstRate}%): ${fmtAud(totals.gstAmount)} | Estimate vs Billed Gap: ${fmtAud(totals.estimateGap)}`,
      { x: 40, y: 761, size: 9, font, color: rgb(0.35, 0.4, 0.45) },
    );
    page.drawText('Reference tool only — not legal or financial advice.', {
      x: 40,
      y: 746,
      size: 8.5,
      font,
      color: rgb(0.45, 0.45, 0.5),
    });

    const xs = [40, 114, 240, 470];
    ['Date', 'Category', 'Description', 'Amount'].forEach((h, i) =>
      page.drawText(h, { x: xs[i], y: 718, size: 9, font: bold }),
    );
    sorted.slice(0, 32).forEach((e, idx) => {
      const y = 698 - idx * 19;
      page.drawText(e.date, { x: xs[0], y, size: 8.5, font });
      page.drawText(e.kind.slice(0, 22), { x: xs[1], y, size: 8.5, font });
      page.drawText(e.description.slice(0, 40), { x: xs[2], y, size: 8.5, font });
      page.drawText(fmtAud(e.amount), { x: xs[3], y, size: 8.5, font });
    });

    const bytes = await pdf.save();
    const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ledger-reconciliation.pdf';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page-stack">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Costs &amp; Trust Ledger</h2>
            <p className="panel-subtitle">
              Track trust deposits, drawn invoices, estimates, and refunds. Reference tool only —
              not legal or financial advice.
            </p>
          </div>
          <div className="actions">
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                void importCsv(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button type="button" className="btn" onClick={() => csvInputRef.current?.click()}>
              <Upload size={14} /> Import CSV
            </button>
            <button
              type="button"
              className="btn"
              onClick={exportCsv}
              disabled={entries.length === 0}
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void exportPdf()}
              disabled={entries.length === 0}
            >
              <Download size={14} /> Export Reconciliation PDF
            </button>
          </div>
        </header>

        <div className="ledger-stats-grid tabular-nums">
          <div className="stat-box">
            <span className="stat-label">Trust Balance</span>
            <strong className="stat-value">{fmtAud(totals.trustBalance)}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">Drawn Invoices (inc-GST)</span>
            <strong className="stat-value">{fmtAud(totals.drawn)}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">Ex-GST / GST ({gstRate}%)</span>
            <strong className="stat-value">
              {fmtAud(totals.exGst)} / {fmtAud(totals.gstAmount)}
            </strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">Estimate vs Billed Gap</span>
            <strong className="stat-value">
              {totals.estimateGap > 0 ? '+' : ''}
              {fmtAud(totals.estimateGap)}
            </strong>
          </div>
        </div>

        {duplicateIds.size > 0 && (
          <div className="banner banner-warn" style={{ marginTop: 12, marginBottom: 0 }}>
            <span>
              <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              {duplicateIds.size} potential duplicate charge(s) detected (matching date, amount, and
              description).
            </span>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="tool-form-grid">
          <div className="field">
            <label htmlFor="ledger-date">Date</label>
            <input
              id="ledger-date"
              type="date"
              className="input input-mono"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="ledger-kind">Category</label>
            <select
              id="ledger-kind"
              className="select"
              value={draft.kind}
              onChange={(e) => setDraft({ ...draft, kind: e.target.value as Kind })}
            >
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="ledger-desc">Description</label>
            <input
              id="ledger-desc"
              className="input"
              placeholder="e.g. Initial trust deposit / Invoice #1042…"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="ledger-amt">Amount (AUD)</label>
            <input
              id="ledger-amt"
              type="number"
              step="0.01"
              min="0"
              className="input input-mono"
              placeholder="0.00…"
              value={draft.amount}
              onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="ledger-gst">GST %</label>
            <input
              id="ledger-gst"
              type="number"
              min="0"
              max="25"
              className="input input-mono"
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value) || 0)}
            />
          </div>
        </div>
        <div className="actions" style={{ marginTop: 10 }}>
          <button type="button" className="btn btn-primary" onClick={add}>
            <Plus size={14} /> Add Entry
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '7rem' }}>Date</th>
                <th style={{ width: '11.875rem' }}>Category</th>
                <th>Description</th>
                <th style={{ width: '8.125rem' }}>Amount</th>
                <th style={{ width: '4rem' }}></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => (
                <tr key={e.id}>
                  <td className="input-mono tabular-nums">{formatAUDate(e.date)}</td>
                  <td>
                    <span className="badge badge-neutral">{e.kind}</span>
                  </td>
                  <td>
                    {e.description}{' '}
                    {duplicateIds.has(e.id) && <span className="badge badge-warn">Duplicate</span>}
                  </td>
                  <td className="input-mono tabular-nums">{fmtAud(e.amount)}</td>
                  <td>
                    {confirmDeleteId === e.id ? (
                      <div className="actions" style={{ gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-danger"
                          aria-label={`Confirm remove ${e.description || e.kind}`}
                          onClick={() => {
                            save(entries.filter((x) => x.id !== e.id));
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-icon btn-danger"
                        aria-label={`Remove ${e.description || e.kind}`}
                        title="Remove entry"
                        onClick={() => setConfirmDeleteId(e.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sorted.length === 0 && (
            <div className="empty-state">
              Add trust deposits, invoices, or estimates above to reconcile your matter costs.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
