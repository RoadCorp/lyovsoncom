import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getActivityYearMetadata,
  getActivityYearStaticParams,
  renderActivityYearArchive,
} from "@/utilities/create-kind-archive-page";

export const prefetch = "partial";

interface Args {
  params: Promise<{
    year: string;
  }>;
}

async function PageContent({ params }: Args) {
  const { year } = await params;
  return renderActivityYearArchive({ rawYear: year });
}

export function generateStaticParams() {
  return getActivityYearStaticParams();
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { year } = await params;
  return getActivityYearMetadata({ rawYear: year });
}

export default function Page(props: Args) {
  return (
    <PublicPageBoundary skeleton="listing">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
