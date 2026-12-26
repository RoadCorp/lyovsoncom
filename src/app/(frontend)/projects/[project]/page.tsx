import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { CollectionArchive } from "@/components/CollectionArchive";
import { GRID_SLOTS, GridCardProjectHero } from "@/components/grid";
import {
  GridCardProjectFacts,
  GridCardProjectHighlights,
  GridCardProjectStack,
  GridCardRelatedProjects,
  ProjectCaseStudy,
  ProjectGallery,
} from "@/components/grid/card/project/details";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import type { Lyovson, Media, Project } from "@/payload-types";
import { publishedProjectsWhere } from "@/utilities/content-queries";
import { ensureStaticParams } from "@/utilities/ensure-static-params";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import { getProject } from "@/utilities/get-project";
import { getProjectPosts } from "@/utilities/get-project-posts";
import { getMoreWork } from "@/utilities/get-projects";
import { resolveHighlights } from "@/utilities/live-metrics";
import { getLyovsonPersonInput } from "@/utilities/lyovson-person";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import { getPayloadClient } from "@/utilities/payload-client";
import { getRelationId } from "@/utilities/relations";
import {
  absoluteUrl,
  postRoute,
  projectPageRoute,
  projectRoute,
  projectsRoute,
} from "@/utilities/routes";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";
import { siteConfig } from "@/utilities/site-config";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{
    project: string;
  }>;
}

type ProjectWithSeo = Project & {
  seo?: {
    title?: string | null;
    description?: string | null;
    image?: Media | number | null;
  };
};

function getProjectSeoImage(project: ProjectWithSeo) {
  if (project.seo?.image && typeof project.seo.image === "object") {
    return project.seo.image as Media;
  }

  if (project.image && typeof project.image === "object") {
    return project.image as Media;
  }

  return null;
}

function getCasePeople(project: Project) {
  return (project.people ?? []).filter(
    (person): person is Lyovson => typeof person === "object" && person !== null
  );
}

async function CaseStudyContent({
  project,
  posts,
}: {
  posts: NonNullable<Awaited<ReturnType<typeof getProjectPosts>>>;
  project: Project & { slug: string };
}) {
  const people = getCasePeople(project);
  const [moreWork, highlights] = await Promise.all([
    getMoreWork(
      project.id,
      people.map((person) => person.id)
    ),
    resolveHighlights(project.highlights ?? []),
  ]);
  const seoImage = getProjectSeoImage(project as ProjectWithSeo);
  const creators = people
    .map((person) => getLyovsonPersonInput(person))
    .filter((person) => person !== null);
  const sections = project.caseStudy ?? [];
  const gallery = project.gallery ?? [];
  const hasGallery = gallery.some(
    (item) => typeof item.image === "object" && item.image !== null
  );

  const articleSchema = generateArticleSchema({
    title: project.name,
    description: project.description || undefined,
    slug: project.slug,
    url: absoluteUrl(projectRoute(project.slug)),
    publishedAt: project.publishedAt || undefined,
    updatedAt: project.updatedAt || undefined,
    imageUrl: seoImage?.url ? absoluteUrl(seoImage.url) : undefined,
    imageWidth: seoImage?.width || undefined,
    imageHeight: seoImage?.height || undefined,
    authors: creators,
    keywords: project.stack ?? undefined,
    about:
      project.kind === "website" && project.url
        ? {
            name: project.name,
            url: project.url,
            creators,
            dateCreated: project.startedAt || undefined,
            keywords: project.stack ?? undefined,
          }
        : undefined,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl("/") },
    { name: "Projects", url: absoluteUrl(projectsRoute()) },
    { name: project.name },
  ]);

  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      <GridCardProjectHero project={project} />

      <ProjectCaseStudy
        className={GRID_SLOTS.caseStudyBody}
        sections={sections}
      />

      {hasGallery ? (
        <ProjectGallery
          className={GRID_SLOTS.caseStudyGallery}
          items={gallery}
        />
      ) : null}

      <aside
        aria-label={`About ${project.name}`}
        className={
          hasGallery
            ? GRID_SLOTS.caseStudyRail
            : GRID_SLOTS.caseStudyRailNoGallery
        }
      >
        <GridCardProjectFacts project={project} />
        <GridCardProjectStack stack={project.stack ?? []} />
        <GridCardProjectHighlights highlights={highlights} />
        <GridCardRelatedProjects projects={moreWork} />
      </aside>

      {posts.docs.length > 0 ? <CollectionArchive posts={posts.docs} /> : null}
      {posts.totalPages > 1 && posts.page ? (
        <Pagination
          getPageHref={(pageNumber) =>
            projectPageRoute(project.slug, pageNumber)
          }
          page={posts.page}
          totalPages={posts.totalPages}
        />
      ) : null}
    </>
  );
}

async function PageContent({ params: paramsPromise }: PageProps) {
  const { project: projectSlug } = await paramsPromise;

  const [project, response] = await Promise.all([
    getProject(projectSlug),
    getProjectPosts(projectSlug),
  ]);
  if (!(project && response)) {
    return notFound();
  }

  if (project.caseStudy?.length && project.slug) {
    return (
      <CaseStudyContent
        posts={response}
        project={project as Project & { slug: string }}
      />
    );
  }

  const { docs, page, totalPages } = response;
  const collectionPageSchema = generateCollectionPageSchema({
    about:
      project.kind === "series"
        ? {
            name: project.name,
            creators: getCasePeople(project)
              .map((person) => getLyovsonPersonInput(person))
              .filter((person) => person !== null),
            startDate: project.startedAt || undefined,
            endDate: project.endedAt || undefined,
          }
        : undefined,
    name: project.name,
    description: project.description || `Posts from ${project.name}`,
    url: absoluteUrl(projectRoute(projectSlug)),
    itemCount: response.totalDocs,
    items: docs
      .filter((post) => post.slug)
      .map((post) => ({
        url: absoluteUrl(postRoute(post.slug as string)),
      })),
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl("/") },
    { name: "Projects", url: absoluteUrl(projectsRoute()) },
    { name: project.name },
  ]);

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      <GridCardProjectHero project={project} />
      <CollectionArchive posts={docs} />
      {totalPages > 1 && page ? (
        <Pagination
          getPageHref={(pageNumber) =>
            projectPageRoute(projectSlug, pageNumber)
          }
          page={page}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export async function generateMetadata({
  params: paramsPromise,
}: PageProps): Promise<Metadata> {
  const { project: projectSlug } = await paramsPromise;

  const project = await getProject(projectSlug);
  if (!project) {
    return buildNotFoundMetadata({
      title: "Project Not Found",
      description: "The requested project could not be found",
    });
  }
  const projectWithSeo = project as ProjectWithSeo;

  const isCaseStudy = Boolean(project.caseStudy?.length);
  const description =
    projectWithSeo.seo?.description ||
    project.description ||
    (isCaseStudy
      ? `${project.name}: how it was designed and built`
      : `Posts and content from the ${project.name} project`);
  const defaultTitle =
    project.name === siteConfig.name
      ? `${project.name} ${isCaseStudy ? "Case Study" : "Project"}`
      : project.name;
  const title = projectWithSeo.seo?.title || defaultTitle;
  // A case study is shared as its screenshot, uncropped; a series, like its
  // posts, as the site's card.
  const seoImage =
    projectWithSeo.seo?.image || (isCaseStudy ? project.image : null);
  const chosenImage = typeof seoImage === "object" ? seoImage : null;
  const peopleNames = getCasePeople(project)
    .map((person) => person.name)
    .filter(Boolean)
    .join(" & ");
  const dynamicOgUrl = buildDynamicOgImageUrl({
    eyebrow: isCaseStudy ? "Case Study" : "Project",
    title,
    imageId: getRelationId(project.image),
    meta:
      [peopleNames || "Lyóvson Studio", project.role]
        .filter(Boolean)
        .join(" · ") || "Lyóvson Studio",
  });

  return buildSeoMetadata({
    title,
    description,
    canonicalPath: projectRoute(projectSlug),
    keywords: isCaseStudy
      ? [project.name, "case study", ...(project.stack ?? []), "Lyóvson"]
      : [project.name, "project", "collection", "posts", "articles", "Lyóvson"],
    image: chosenImage?.url
      ? {
          url: absoluteUrl(chosenImage.url),
          width: chosenImage.width || undefined,
          height: chosenImage.height || undefined,
          alt: title,
        }
      : {
          url: dynamicOgUrl,
          width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
          height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
          alt: title,
        },
  });
}

export async function generateStaticParams() {
  "use cache";
  cacheTag("projects");
  cacheLife("static");

  const payload = await getPayloadClient();
  const response = await payload.find({
    collection: "projects",
    depth: 0,
    limit: 1000,
    select: { slug: true },
    where: publishedProjectsWhere(),
  });

  return ensureStaticParams(
    response.docs
      .filter(
        (doc): doc is Project =>
          typeof doc === "object" && "slug" in doc && !!doc.slug
      )
      .map(({ slug }) => ({
        project: slug as string,
      })),
    { project: "__placeholder__" }
  );
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary skeleton="post">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
