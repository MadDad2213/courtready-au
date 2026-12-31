/** `2026-02-28` -> `28/02/2026`. Impossible dates such as `2026-02-30` are returned unchanged. */
export function formatAuDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const isRealDate =
    parsed.getUTCMonth() === Number(month) - 1 && parsed.getUTCDate() === Number(day);
  return isRealDate ? `${day}/${month}/${year}` : isoDate;
}

/** Formats a stored `YYYY-MM-DD[ T]HH:mm` stamp, keeping its clock digits as recorded. */
export function formatAuTimestamp(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?Z?)?$/.exec(value);
  if (!match) return value;
  const [, isoDate, time] = match;
  const date = formatAuDate(isoDate);
  if (date === isoDate) return value;
  return time ? `${date} ${time}` : date;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar date on the user's own clock. `toISOString()` gives the UTC date, which is yesterday until mid-morning in Australia. */
export function localIsoDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD HH:mm` on the user's own clock. */
export function localTimestamp(date: Date = new Date()): string {
  return `${localIsoDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Whole calendar days from `today` to `dueDate` (negative when overdue). Rounding absorbs daylight saving changes. */
export function daysUntil(dueDate: string, today: string = localIsoDate()): number {
  const from = new Date(`${today}T00:00:00`).getTime();
  const to = new Date(`${dueDate}T00:00:00`).getTime();
  return Math.round((to - from) / (24 * 60 * 60 * 1000));
}

/** Wording for a deadline, given `daysUntil()`: "Due today", "Due in 3 days", "Overdue by 1 day". */
export function dueLabel(days: number): string {
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days > 1) return `Due in ${days} days`;
  return days === -1 ? 'Overdue by 1 day' : `Overdue by ${-days} days`;
}
