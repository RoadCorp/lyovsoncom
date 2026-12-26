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
  | "home"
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
  // Home and its archive pages: the lead spread, with no title plate.
  home: () => <SkeletonGrid lead={true} />,
  // An index of its own (topics, references): title plate and index cards.
  index: IndexSkeleton,
  // A listing that opens on its title plate and lead spread.
  listing: () => <SkeletonGrid head={true} lead={true} />,
  // A page of its own (about, now, contact): hero and text cards.
  page: PageSkeleton,
  post: PostDetailSkeleton,
  // A profile's bio or contact page: title plate and text.
  profile: ProfilePageSkeleton,
};

/**
 * A public page's loading state, in the shape the page lands in. Each page
 * wraps its own content: a `loading.tsx` also wraps every route nested below
 * it, and the outermost boundary is the one a direct visit paints first.
 */
export function PublicPageBoundary({
  children,
  skeleton = "archive",
}: {
  children: ReactNode;
  skeleton?: PublicPageSkeleton;
}) {
  const Skeleton = SKELETONS[skeleton];
  return (
    <Suspense
      fallback={
        <LoadingTransition>
          <Skeleton />
        </LoadingTransition>
      }
    >
      {children}
    </Suspense>
  );
}
