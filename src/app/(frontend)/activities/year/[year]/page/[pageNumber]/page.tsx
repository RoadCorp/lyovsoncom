import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getActivityYearMetadata,
  getActivityYearPaginatedStaticParams,
  renderActivityYearArchive,
} from "@/utilities/create-kind-archive-page";

export const prefetch = "partial";

interface Args {
  params: Promise<{
    pageNumber: string;
    year: string;
  }>;
}

async function PageContent({ params }: Args) {
  const { pageNumber, year } = await params;
  return renderActivityYearArchive({
    rawPageNumber: pageNumber,
    rawYear: year,
  });
}

export function generateStaticParams() {
  return getActivityYearPaginatedStaticParams();
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { pageNumber, year } = await params;
  return getActivityYearMetadata({
    rawPageNumber: pageNumber,
    rawYear: year,
  });
}

export default function Page(props: Args) {
  return (
    <PublicPageBoundary skeleton="listing">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
