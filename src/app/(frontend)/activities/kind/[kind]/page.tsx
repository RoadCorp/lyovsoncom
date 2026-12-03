import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getActivityKindMetadata,
  renderActivityKindArchive,
} from "@/utilities/create-kind-archive-page";
import {
  ACTIVITY_KIND_TYPES,
  getReferenceKindSlug,
} from "@/utilities/reference-taxonomy";

export const prefetch = "partial";

interface Args {
  params: Promise<{
    kind: string;
  }>;
}

async function PageContent({ params }: Args) {
  const { kind } = await params;
  return renderActivityKindArchive({ kindSlug: kind });
}

export function generateStaticParams() {
  return ACTIVITY_KIND_TYPES.map((type) => ({
    kind: getReferenceKindSlug(type),
  }));
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { kind } = await params;
  return getActivityKindMetadata({ kindSlug: kind });
}

export default function Page(props: Args) {
  return (
    <PublicPageBoundary skeleton="listing">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
