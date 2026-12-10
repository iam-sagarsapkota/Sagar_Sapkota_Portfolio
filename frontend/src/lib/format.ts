const fmt = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" });

export function monthYear(iso: string | null | undefined): string {
  if (!iso) return "";
  return fmt.format(new Date(`${iso.slice(0, 10)}T00:00:00`));
}

export function dateRange(start: string | null, end: string | null): string {
  const s = monthYear(start);
  const e = end ? monthYear(end) : "Present";
  return s ? `${s} – ${e}` : e;
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "3 days ago", "yesterday", "just now". */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const seconds = (new Date(iso).getTime() - now) / 1000;
  if (Number.isNaN(seconds)) return "";
  for (const [unit, size] of UNITS) {
    // 0.95: 23.5 hours reads as "yesterday", not "24 hours ago".
    if (Math.abs(seconds) >= size * 0.95) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
