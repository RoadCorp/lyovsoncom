import type { Metadata } from "next/types";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  getLyovsonActivityKindMetadata,
  renderLyovsonActivityKindArchive,
} from "@/utilities/create-kind-archive-page";
import {
  ACTIVITY_KIND_TYPES,
  getReferenceKindSlug,
} from "@/utilities/reference-taxonomy";
import { PRIMARY_LYOVSONS } from "@/utilities/routes";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "../../../_utilities/metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ kind: string; lyovson: string }>;
}

async function PageContent({ params }: PageProps) {
  const { kind, lyovson: username } = await params;
  return renderLyovsonActivityKindArchive({ kindSlug: kind, username });
}

export function generateStaticParams() {
  return PRIMARY_LYOVSONS.flatMap((lyovson) =>
    ACTIVITY_KIND_TYPES.map((type) => ({
      kind: getReferenceKindSlug(type),
      lyovson,
    }))
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { kind, lyovson: username } = await params;
  return getLyovsonActivityKindMetadata({
    buildMetadata: buildLyovsonMetadata,
    buildNotFound: buildLyovsonNotFoundMetadata,
    kindSlug: kind,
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
