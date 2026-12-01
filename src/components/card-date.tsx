import { formatShortDateParts } from "@/utilities/date";

/**
 * A card's date in its narrow meta panel: the day and month, with the year
 * set beneath as a small label, so "22 Oct 2026" never wraps mid-date.
 */
export function CardDate({
  dateTime,
  value,
}: {
  dateTime?: string | null;
  value?: string | Date | null;
}) {
  const parts = formatShortDateParts(value);
  if (!parts) {
    return null;
  }

  return (
    <time className="flex flex-col" dateTime={dateTime ?? undefined}>
      <span>{parts.dayMonth}</span>{" "}
      <span className="text-label tracking-label">{parts.year}</span>
    </time>
  );
}
