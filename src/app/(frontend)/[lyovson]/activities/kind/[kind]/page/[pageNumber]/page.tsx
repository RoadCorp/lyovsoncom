import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getLyovsonActivityKindMetadata,
  getLyovsonActivityKindPaginatedStaticParams,
  renderLyovsonActivityKindArchive,
} from "@/utilities/create-kind-archive-page";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "../../../../../_utilities/metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ kind: string; lyovson: string; pageNumber: string }>;
}

async function PageContent({ params }: PageProps) {
  const { kind, lyovson: username, pageNumber } = await params;
  return renderLyovsonActivityKindArchive({
    kindSlug: kind,
    rawPageNumber: pageNumber,
    username,
  });
}

export function generateStaticParams() {
  return getLyovsonActivityKindPaginatedStaticParams();
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { kind, lyovson: username, pageNumber } = await params;
  return getLyovsonActivityKindMetadata({
    buildMetadata: buildLyovsonMetadata,
    buildNotFound: buildLyovsonNotFoundMetadata,
    kindSlug: kind,
    rawPageNumber: pageNumber,
    username,
  });
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary>
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
