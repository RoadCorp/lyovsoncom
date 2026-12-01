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
          <p>
            A future section for Armenian articles and writing published on
            Lyóvson.com.
          </p>
          <p>
            The page exists now so the main menu links to a real destination
            while the content model and publishing flow are prepared.
          </p>
        </>
      }
      eyebrow="AM"
      slot="wideTop"
      title="Armenian Articles"
      titleAs="h1"
      variant="content"
    />
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "AM",
    description: "Future Armenian articles section on Lyóvson.com.",
    canonicalPath: "/am",
    // Placeholder until written: reachable, but kept out of search.
    robots: { index: false, follow: true },
  }),
};
