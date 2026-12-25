import { revalidatePath, revalidateTag } from "next/cache";
import type { CollectionConfig } from "payload";
import { authenticated } from "@/access/authenticated";
import { bioEditorConfig } from "@/fields/lexical-configs";
import {
  hasPublicChanges,
  resolveFullDocForRevalidation,
  revalidatePublicDependencies,
} from "@/utilities/revalidate-public-content";

// Auth bookkeeping that never appears on the public site.
const PRIVATE_AUTH_FIELDS = [
  "email",
  "hash",
  "lockUntil",
  "loginAttempts",
  "resetPasswordExpiration",
  "resetPasswordRequestedAt",
  "resetPasswordToken",
  "salt",
  "sessions",
] as const;

export const Lyovsons: CollectionConfig = {
  slug: "lyovsons",
  labels: { singular: "Lyóvson", plural: "Lyóvsons" },
  // Fields returned when another document references this one.
  defaultPopulate: {
    name: true,
    username: true,
    avatar: true,
    quote: true,
    socialLinks: true,
  },
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    group: "People",
    defaultColumns: ["name", "username", "email", "updatedAt"],
    useAsTitle: "name",
    description: "The people who write here",
  },
  auth: {
    loginWithUsername: {
      allowEmailLogin: true, // default: false
      requireEmail: false, // default: false
    },
  },
  fields: [
    {
      name: "avatar",
      type: "upload",
      relationTo: "media",
      required: false,
      admin: {
        position: "sidebar",
        description: "The portrait on your profile page",
      },
    },
    {
      name: "font",
      type: "select",
      required: false,
      defaultValue: "sans",
      options: [
        { label: "Sans Serif", value: "sans" },
        { label: "Serif", value: "serif" },
        { label: "Monospace", value: "mono" },
      ],
      admin: {
        position: "sidebar",
        description: "The voice of your profile card and bio",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Profile",
          fields: [
            {
              name: "name",
              type: "text",
              saveToJWT: true,
              required: true,
            },
            {
              name: "username",
              type: "text",
              unique: true,
              required: true,
              admin: {
                // Payload's own login field above edits the same value.
                disabled: true,
              },
            },
            {
              name: "quote",
              type: "text",
              required: false,
              maxLength: 150,
              admin: {
                description: "One line under your name, up to 150 characters",
              },
            },
          ],
        },
        {
          label: "Social",
          fields: [
            {
              name: "bio",
              type: "richText",
              required: false,
              editor: bioEditorConfig,
            },
            {
              name: "socialLinks",
              type: "array",
              required: false,
              fields: [
                {
                  name: "platform",
                  type: "select",
                  required: true,
                  options: [
                    { label: "X", value: "x" },
                    { label: "LinkedIn", value: "linkedin" },
                    { label: "GitHub", value: "github" },
                    { label: "Instagram", value: "instagram" },
                    { label: "Facebook", value: "facebook" },
                    { label: "YouTube", value: "youtube" },
                    { label: "Website", value: "website" },
                  ],
                },
                {
                  name: "url",
                  type: "text",
                  required: true,
                  admin: {
                    placeholder: "https://...",
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    afterChange: [
      ({ context, doc, previousDoc, req, select }) => {
        if (context?.skipRevalidation) {
          return doc;
        }
        const revalidate = (resolvedDoc: typeof doc) => {
          // Password resets and other auth changes never render publicly.
          if (
            !(
              resolvedDoc.username &&
              hasPublicChanges(resolvedDoc, previousDoc, PRIVATE_AUTH_FIELDS)
            )
          ) {
            return doc;
          }
          req.payload.logger.info(
            `Updating cache for author: ${resolvedDoc.username}`
          );

          // Author names and avatars are populated across the site.
          revalidatePublicDependencies();
          revalidateTag(`lyovson-${resolvedDoc.username}`, { expire: 0 });

          // Revalidate author page path
          revalidatePath(`/${resolvedDoc.username}`);
          return doc;
        };

        if (!select) {
          return revalidate(doc);
        }

        return resolveFullDocForRevalidation({
          collection: "lyovsons",
          doc,
          req,
          select,
        }).then(revalidate);
      },
    ],
    afterDelete: [
      ({ context, doc, req }) => {
        if (doc?.username && !context?.skipRevalidation) {
          req.payload.logger.info(
            `Updating cache after user deletion: ${doc.username}`
          );

          // Revalidate lyovson-related cache tags
          revalidatePublicDependencies();
          revalidateTag(`lyovson-${doc.username}`, { expire: 0 });
          revalidateTag("posts", { expire: 0 }); // Posts may reference this author
          revalidateTag("sitemap", { expire: 0 });

          // Revalidate author page path
          revalidatePath(`/${doc.username}`);
        }
      },
    ],
  },
  timestamps: true,
  versions: false,
};
