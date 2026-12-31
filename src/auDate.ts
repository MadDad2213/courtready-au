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
