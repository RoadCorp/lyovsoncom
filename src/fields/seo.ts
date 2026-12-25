import type { GroupField } from "payload";

export const seoField: GroupField = {
  name: "seo",
  type: "group",
  label: "SEO",
  admin: {
    position: "sidebar",
    description:
      "Search results and share cards already use this page's own title, text and picture. Fill these in only to say something different.",
  },
  fields: [
    {
      name: "title",
      type: "text",
      admin: {
        description: "The site name is added for you",
      },
    },
    {
      name: "description",
      type: "textarea",
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
    },
  ],
};
