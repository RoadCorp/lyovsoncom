import type React from "react";
import { ArchiveItems, toArchiveItems } from "@/components/archive-items";
import type { PostSummary } from "@/utilities/post-summary";

export interface Props {
  /** The first post is the page's main card (no hero above it). */
  lead?: boolean;
  posts: PostSummary[];
}

export const CollectionArchive: React.FC<Props> = (props) => {
  const { lead, posts } = props;

  return <ArchiveItems items={toArchiveItems(posts, "post")} lead={lead} />;
};
