import type { CollectionConfig } from "payload";
import { actingLyovsonId, lyovsonOrAgent } from "@/access/agents";
import { authenticatedOrPublishedPublic } from "@/access/authenticated-or-published-public";
import { draftSaveGuard } from "@/collections/hooks/draft-save-guard";
import { revalidateContentHooks } from "@/collections/hooks/revalidate-content";
import { draftVersions } from "@/collections/shared";
import { contentTextField, embeddingFields } from "@/fields/embedding";
import { richEditorConfig } from "@/fields/lexical-configs";
import { publishedAtField } from "@/fields/published-at";
import { seoField } from "@/fields/seo";
import { markActivityEmbeddingStaleHook } from "@/utilities/mark-embedding-stale";
import { populateContentTextHook } from "./hooks/populate-content-text";
import { populateSlugSourceHook } from "./hooks/populate-slug-source";

const revalidateActivity = revalidateContentHooks("activities");

export const Activities: CollectionConfig = {
  slug: "activities",
  access: {
    create: lyovsonOrAgent,
    delete: lyovsonOrAgent,
    read: authenticatedOrPublishedPublic,
    // Payload 4 lets versions inherit `read`; keep drafts and history private.
    readVersions: lyovsonOrAgent,
    update: lyovsonOrAgent,
  },
  defaultPopulate: {
    slug: true,
    reference: true,
    activityType: true,
    context: true,
    abandoned: true,
    startedAt: true,
    finishedAt: true,
  },
  admin: {
    group: "Content",
    useAsTitle: "title",
    defaultColumns: ["title", "activityType", "participants", "startedAt"],
    description:
      "Log reading, watching, listening, playing, visiting, and learning activities",
  },
  fields: [
    {
      // The work's own title, resolved on read (no column): it names the
      // entry in lists, breadcrumbs and pickers instead of its ID.
      name: "title",
      type: "text",
      virtual: "reference.title",
      admin: { hidden: true },
    },
    {
      name: "reference",
      type: "relationship",
      relationTo: "references",
      required: true,
      admin: {
        position: "sidebar",
        description: "What are you reading/watching/listening to/playing?",
      },
    },
    {
      name: "activityType",
      type: "select",
      options: [
        { label: "Read", value: "read" },
        { label: "Watch", value: "watch" },
        { label: "Listen", value: "listen" },
        { label: "Play", value: "play" },
        { label: "Visit", value: "visit" },
        { label: "Learn", value: "learn" },
      ],
      required: true,
      admin: {
        position: "sidebar",
        description: "Filled from the reference type; change it if needed",
        components: {
          Field: "@/collections/Activities/admin/fields#ActivityTypeField",
        },
      },
    },
    {
      // A reference is the work; the format is the copy this activity used,
      // so a reread on audio stays on the same hub.
      name: "format",
      type: "select",
      options: [
        { label: "Print", value: "print" },
        { label: "Ebook", value: "ebook" },
        { label: "Audiobook", value: "audiobook" },
        { label: "Full-cast audio", value: "fullCast" },
      ],
      admin: {
        position: "sidebar",
        condition: (data) =>
          data?.activityType === "read" || data?.activityType === "listen",
      },
    },
    {
      name: "context",
      type: "text",
      admin: {
        position: "sidebar",
        placeholder: "Season 3, IMAX, PS5, In person",
        description:
          "Optional edition, season, platform, theater, or attendance detail",
      },
    },
    {
      name: "participants",
      type: "relationship",
      relationTo: "lyovsons",
      hasMany: true,
      // Drafts may leave it empty; publishing needs at least one participant
      // so a stale version with empty participants cannot silently wipe live
      // participants on a partial update (same Jan 2026 burst as Posts.authors).
      required: true,
      defaultValue: ({ user }) => {
        const id = actingLyovsonId(user);
        return id ? [id] : [];
      },
      admin: {
        position: "sidebar",
        description: "Everyone who took part",
      },
    },
    {
      name: "startedAt",
      type: "date",
      admin: {
        position: "sidebar",
        date: {
          pickerAppearance: "dayOnly",
        },
      },
    },
    {
      name: "finishedAt",
      type: "date",
      admin: {
        position: "sidebar",
        description: "Leave empty while it is still in progress",
        date: {
          pickerAppearance: "dayOnly",
        },
        components: {
          Field: "@/collections/Activities/admin/fields#TodayDateField",
        },
      },
    },
    {
      name: "abandoned",
      type: "checkbox",
      label: "Set aside (DNF)",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Started, and decided not to finish",
      },
    },
    {
      name: "visibility",
      type: "select",
      options: [
        { label: "Public", value: "public" },
        { label: "Private", value: "private" },
      ],
      defaultValue: "public",
      admin: {
        position: "sidebar",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Info",
          fields: [
            {
              name: "notes",
              type: "richText",
              editor: richEditorConfig,
              admin: {
                description: "What the activity page says about it",
              },
            },
          ],
        },
        {
          label: "Notes",
          fields: [
            {
              name: "reviews",
              type: "array",
              admin: {
                description:
                  "One per person: a line of their own, a rating, or both",
              },
              fields: [
                {
                  name: "lyovson",
                  type: "relationship",
                  label: "Written by",
                  relationTo: "lyovsons",
                  required: true,
                  defaultValue: ({ user }) => actingLyovsonId(user),
                },
                {
                  name: "note",
                  type: "text",
                  admin: {
                    description: "Plain text",
                  },
                },
                {
                  name: "rating",
                  type: "number",
                  min: 1,
                  max: 10,
                  admin: {
                    description: "Out of 10",
                  },
                },
              ],
            },
          ],
        },
        {
          label: "Metadata",
          fields: [
            publishedAtField({
              description: "When this activity should be published",
            }),
            { ...seoField, admin: { ...seoField.admin, position: undefined } },
          ],
        },
      ],
    },
    {
      name: "slugSource",
      type: "text",
      admin: {
        hidden: true,
      },
      hooks: {
        beforeValidate: [populateSlugSourceHook],
      },
    },
    // Set by populateSlugSourceHook from the referenced work. Not Payload's
    // unique slug field: the URL is scoped by date, so repeats are expected.
    {
      name: "slug",
      type: "text",
      index: true,
      admin: {
        hidden: true,
      },
    },
    ...embeddingFields(),
    contentTextField("activity content"),
  ],
  hooks: {
    beforeOperation: [draftSaveGuard],
    beforeChange: [populateContentTextHook, markActivityEmbeddingStaleHook],
    afterChange: [revalidateActivity.afterChange],
    afterDelete: [revalidateActivity.afterDelete],
  },
  // Deleting moves a document to the trash, where it can be restored.
  trash: true,
  versions: draftVersions(),
};
