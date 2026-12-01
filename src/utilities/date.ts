// Every date on the site is the stored UTC day. Pages are cached for days, so
// labels stay absolute (no "3 days ago") and the year has four digits so
// "01 Dec 2026" can't be read as 26 December.
const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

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
  return date ? SHORT_DATE_FORMATTER.format(date) : null;
}

/**
 * { dayMonth: "01 Dec", year: "2026" }, for the narrow card meta panels, where
 * the year sits under the day as a small label instead of wrapping by chance.
 */
export function formatShortDateParts(value?: string | Date | null) {
  const date = parseDate(value);
  if (!date) {
    return null;
  }
  const parts = SHORT_DATE_FORMATTER.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return { dayMonth: `${part("day")} ${part("month")}`, year: part("year") };
}

/** "Dec 2026" */
export function formatMonthYear(value?: string | Date | null) {
  const date = parseDate(value);
  return date ? MONTH_YEAR_FORMATTER.format(date) : null;
}
