import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { GridCardArchiveTitle } from "@/components/grid";
import { GridCardProject } from "@/components/grid/card/project";
import { JsonLd } from "@/components/json-ld";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { generateCollectionPageSchema } from "@/utilities/generate-json-ld";
import { getProjects } from "@/utilities/get-projects";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import { absoluteUrl, projectsRoute, projectUrl } from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

async function ProjectsContent() {
  const response = await getProjects();

  if (!response) {
    return notFound();
  }

  const collectionPageSchema = generateCollectionPageSchema({
    name: "Projects & Research",
    description:
      "Explore projects and research covering technology, programming, design, and creative endeavors.",
    url: absoluteUrl(projectsRoute()),
    itemCount: response.length,
    items: response
      .filter((project) => project.slug)
      .map((project) => ({ url: projectUrl(project.slug as string) })),
  });

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <GridCardArchiveTitle
        description="Websites, case studies and ongoing series."
        eyebrow="Studio"
        status={`${response.length} ${response.length === 1 ? "project" : "projects"}`}
        title="Projects & Research"
      />
      {response.map((project, index) => (
        <GridCardProject
          key={project.id}
          lead={index === 0}
          priority={index === 0}
          project={project}
        />
      ))}
    </>
  );
}

export default function Page() {
  return (
    <PublicPageBoundary skeleton="listing">
      <ProjectsContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Projects & Research",
    description:
      "Explore projects and research by Rafa and Jess Lyóvson covering technology, programming, design, and creative endeavors.",
    canonicalPath: projectsRoute(),
    keywords: [
      "projects",
      "research",
      "technology",
      "programming",
      "design",
      "creative projects",
      "Rafa Lyóvson",
      "Jess Lyóvson",
    ],
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Studio",
        title: "Projects & Research",
        meta: "Websites, case studies, and ongoing series",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "Projects & Research",
    },
    other: {
      "article:section": "Projects",
      "article:author": "Rafa Lyóvson, Jess Lyóvson",
    },
  }),
};
