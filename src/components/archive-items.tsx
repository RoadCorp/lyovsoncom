import { ViewTransition } from "react";
import { GridCardActivityFull, GridCardPostFull } from "@/components/grid";
import type { Activity } from "@/payload-types";
import type { PostSummary } from "@/utilities/post-summary";
import {
  frontendViewTransitionClasses,
  getArchiveCardTransitionName,
} from "@/utilities/view-transitions";

export type ArchiveItem =
  | { type: "activity"; data: Activity }
  | { type: "post"; data: PostSummary };

interface ArchiveItemsProps {
  items: ArchiveItem[];
  /**
   * The first item is the page's main card and wears the crest frame. Set
   * where the archive is the page's content, not under a hero.
   */
  lead?: boolean;
}

export function toArchiveItems(
  items: Activity[],
  type: "activity"
): ArchiveItem[];
export function toArchiveItems(
  items: PostSummary[],
  type: "post"
): ArchiveItem[];
export function toArchiveItems(
  items: Array<Activity | PostSummary>,
  type: ArchiveItem["type"]
) {
  return items.flatMap((item) =>
    typeof item === "object" && item !== null ? [{ type, data: item }] : []
  );
}

function ArchiveCard({
  crest,
  item,
  morph,
  priority,
}: {
  crest: boolean;
  item: ArchiveItem;
  morph: boolean;
  priority: boolean;
}) {
  switch (item.type) {
    case "post":
      return (
        <GridCardPostFull crest={crest} post={item.data} priority={priority} />
      );
    case "activity":
      return (
        <GridCardActivityFull
          activity={item.data}
          crest={crest}
          morph={morph}
          priority={priority}
        />
      );
    default:
      return null;
  }
}

export function ArchiveItems({ items, lead = false }: ArchiveItemsProps) {
  // Activities share their reference's transition names, which must be unique
  // on a page, so only the first activity of each reference morphs.
  const seenReferences = new Set<number>();

  return items.map((item, index) => {
    let morph = true;
    if (item.type === "activity") {
      const reference = item.data.reference;
      const referenceId =
        typeof reference === "object" ? reference?.id : reference;
      if (referenceId) {
        morph = !seenReferences.has(referenceId);
        seenReferences.add(referenceId);
      }
    }

    return (
      <ViewTransition
        key={`${item.type}-${item.data.id}`}
        name={getArchiveCardTransitionName(item.type, item.data.id)}
        {...frontendViewTransitionClasses.archiveCard}
      >
        <ArchiveCard
          crest={lead && index === 0}
          item={item}
          morph={morph}
          priority={index === 0}
        />
      </ViewTransition>
    );
  });
}
