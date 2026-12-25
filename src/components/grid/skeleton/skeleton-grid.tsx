import {
  SkeletonArchiveHead,
  SkeletonCard,
  SkeletonLead,
} from "./skeleton-card";

interface SkeletonGridProps {
  count?: number;
  /** A listing names itself on its title plate; Home and search don't. */
  head?: boolean;
  /** A listing opens on its lead spread, as `ArchiveItems` with `lead`. */
  lead?: boolean;
}

export function SkeletonGrid({
  count = 6,
  head = false,
  lead = false,
}: SkeletonGridProps) {
  const slots = Array.from({ length: count }, (_, slotIndex) => slotIndex + 1);

  return (
    <>
      {head ? <SkeletonArchiveHead /> : null}
      {lead ? <SkeletonLead /> : null}
      {slots.map((slot) => (
        <SkeletonCard key={slot} />
      ))}
    </>
  );
}
