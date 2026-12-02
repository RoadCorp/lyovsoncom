// Every date on the site is the stored UTC day. Pages are cached for days, so
// labels stay absolute (no "3 days ago"), the year has four digits so
// "01 Dec 2026" can't be read as 26 December, and every month has a fixed
// three-letter abbreviation (avoiding ICU's four-letter "Sept" in en-GB).
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function parseDate(value?: string | Date | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "01 Dec 2026" */
export function formatShortDate(value?: string | Date | null) {
  const date = parseDate(value);
  if (!date) {
    return null;
  }
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${day} ${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "Dec 2026" */
export function formatMonthYear(value?: string | Date | null) {
  const date = parseDate(value);
  if (!date) {
    return null;
  }
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
