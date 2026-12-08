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
