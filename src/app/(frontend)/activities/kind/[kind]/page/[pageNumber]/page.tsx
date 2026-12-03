import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getActivityKindMetadata,
  getActivityKindPaginatedStaticParams,
  renderActivityKindArchive,
} from "@/utilities/create-kind-archive-page";

export const prefetch = "partial";

interface Args {
  params: Promise<{
    kind: string;
    pageNumber: string;
  }>;
}

async function PageContent({ params }: Args) {
  const { kind, pageNumber } = await params;
  return renderActivityKindArchive({
    kindSlug: kind,
    rawPageNumber: pageNumber,
  });
}

export function generateStaticParams() {
  return getActivityKindPaginatedStaticParams();
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { kind, pageNumber } = await params;
  return getActivityKindMetadata({ kindSlug: kind, rawPageNumber: pageNumber });
}

export default function Page(props: Args) {
  return (
    <PublicPageBoundary skeleton="listing">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
