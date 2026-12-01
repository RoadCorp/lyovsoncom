import type { ReactNode } from "react";
import { Suspense } from "react";
import { SkeletonGrid } from "@/components/grid/skeleton";
import {
  DocumentSkeleton,
  IndexSkeleton,
  PageSkeleton,
  PostDetailSkeleton,
  ProfilePageSkeleton,
  ReferenceDetailSkeleton,
} from "@/components/grid/skeleton/detail-skeletons";
import { LoadingTransition } from "@/components/loading-transition";

export type PublicPageSkeleton =
  | "archive"
  | "document"
  | "index"
  | "listing"
  | "page"
  | "post"
  | "profile"
  | "reference";

const SKELETONS: Record<PublicPageSkeleton, () => ReactNode> = {
  reference: ReferenceDetailSkeleton,
  archive: () => <SkeletonGrid />,
  // A document page: title plate, contents, text.
  document: DocumentSkeleton,
  // An index of its own (topics): title plate and index cards.
  index: IndexSkeleton,
  // A listing that opens on its lead spread.
  listing: () => <SkeletonGrid lead={true} />,
  // A page of its own (about, now, contact): hero and text cards.
  page: PageSkeleton,
  post: PostDetailSkeleton,
  // A profile's bio or contact page: title plate and text.
  profile: ProfilePageSkeleton,
};

/**
 * Fallback for a public page. A route's loading.tsx should render the same
 * `PublicPageSkeleton`, so the two fallbacks never swap shapes.
 */
export function PublicPageFallback({
  skeleton = "archive",
}: {
  skeleton?: PublicPageSkeleton;
}) {
  const Skeleton = SKELETONS[skeleton];
  return (
    <LoadingTransition>
      <Skeleton />
    </LoadingTransition>
  );
}

export function PublicPageBoundary({
  children,
  skeleton = "archive",
}: {
  children: ReactNode;
  skeleton?: PublicPageSkeleton;
}) {
  return (
    <Suspense fallback={<PublicPageFallback skeleton={skeleton} />}>
      {children}
    </Suspense>
  );
}
