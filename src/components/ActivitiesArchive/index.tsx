import type React from "react";
import { ArchiveItems, toArchiveItems } from "@/components/archive-items";
import type { Activity } from "@/payload-types";

export interface Props {
  activities: Activity[];
  /** The first activity is the page's main card (no hero above it). */
  lead?: boolean;
}

export const ActivitiesArchive: React.FC<Props> = (props) => {
  const { activities, lead } = props;

  return (
    <ArchiveItems items={toArchiveItems(activities, "activity")} lead={lead} />
  );
};
