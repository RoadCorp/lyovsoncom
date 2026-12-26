import type { CollectionConfig } from "payload";
import { lyovsonOrAgent } from "@/access/agents";
import { anyone } from "@/access/anyone";
import { captionEditor } from "@/fields/default-lexical";
import type { Media as MediaDoc } from "@/payload-types";
import {
  hasPublicChanges,
  resolveFullDocForRevalidation,
  revalidatePublicDependencies,
} from "@/utilities/revalidate-public-content";

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: lyovsonOrAgent,
    delete: lyovsonOrAgent,
    read: anyone,
    // Payload 4 lets versions inherit `read`; keep history private.
    readVersions: lyovsonOrAgent,
    update: lyovsonOrAgent,
  },
  admin: {
    group: "Library",
    pagination: { defaultLimit: 50 },
  },
  fields: [
    {
      name: "alt",
      type: "text",
      admin: {
        description: "What the picture shows, for people who can't see it",
      },
    },
    {
      name: "credit",
      type: "text",
      admin: {
        description:
          "Attribution the image's licence asks for. Shown with the image.",
      },
    },
    {
      name: "caption",
      type: "richText",
      editor: captionEditor,
    },
  ],
  hooks: {
    afterChange: [
      ({ context, doc, operation, previousDoc, req, select }) => {
        // A new upload isn't rendered until content links to it.
        if (context?.skipRevalidation || operation === "create") {
          return doc;
        }
        const revalidate = (resolvedDoc: typeof doc) => {
          if (!hasPublicChanges(resolvedDoc, previousDoc)) {
            return doc;
          }
          revalidatePublicDependencies();
          return doc;
        };

        if (!select) {
          return revalidate(doc);
        }

        return resolveFullDocForRevalidation({
          collection: "media",
          doc,
          req,
          select,
        }).then(revalidate);
      },
    ],
    afterDelete: [
      ({ doc, context }) => {
        if (!context?.skipRevalidation) {
          revalidatePublicDependencies();
        }
        return doc;
      },
    ],
  },
  upload: {
    // Files live in Vercel Blob (see payload.config.ts); only media the site
    // renders is accepted.
    // A function, not the size's name: for a name, the admin's lists select
    // only that size's filename, and Payload then builds a URL without the
    // file's own Blob folder (404). For a function they select every upload
    // field, so the size's stored URL comes back whole.
    adminThumbnail: ({ doc }) =>
      (doc as Partial<MediaDoc>).variants?.thumbnail?.url ?? null,
    mimeTypes: ["image/*", "video/mp4", "video/webm"],
  },
};
