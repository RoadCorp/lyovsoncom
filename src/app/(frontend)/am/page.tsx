import type { Metadata } from "next";
import { GridCardEmptyState } from "@/components/grid";
import { buildSeoMetadata } from "@/utilities/seo-metadata";

export const prefetch = "partial";

export default function AmPage() {
  return (
    <GridCardEmptyState
      crest={true}
      description={
        <>
          <p lang="hy">
            Այստեղ կլինեն մեր հայերեն հոդվածները։ Դեռ ոչինչ չի հրապարակվել։
          </p>
          <p>
            Our articles in Armenian will be here. Nothing is published yet.
          </p>
        </>
      }
      eyebrow="Armenian"
      slot="wideTop"
      title="In Armenian"
      titleAs="h1"
      variant="content"
    />
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "In Armenian",
    description: "Armenian writing on Lyóvson.com.",
    canonicalPath: "/am",
    // Placeholder until written: reachable, but kept out of search.
    robots: { index: false, follow: true },
  }),
};
