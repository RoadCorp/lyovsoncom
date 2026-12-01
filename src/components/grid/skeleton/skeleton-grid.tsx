import { SkeletonCard, SkeletonLead } from "./skeleton-card";

interface SkeletonGridProps {
  count?: number;
  /** A listing opens on its lead spread, as `ArchiveItems` with `lead`. */
  lead?: boolean;
}

export function SkeletonGrid({ count = 6, lead = false }: SkeletonGridProps) {
  const slots = Array.from({ length: count }, (_, slotIndex) => slotIndex + 1);

  return (
    <>
      {lead ? <SkeletonLead /> : null}
      {slots.map((slot) => (
        <SkeletonCard key={slot} />
      ))}
    </>
  );
}
