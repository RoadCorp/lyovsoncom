import type { Block } from "payload";

export const Code: Block = {
  slug: "code",
  labels: { singular: "Code", plural: "Code blocks" },
  interfaceName: "CodeBlock",
  fields: [
    {
      name: "language",
      type: "select",
      defaultValue: "typescript",
      options: [
        {
          label: "Typescript",
          value: "typescript",
        },
        {
          label: "Javascript",
          value: "javascript",
        },
        {
          label: "CSS",
          value: "css",
        },
      ],
    },
    {
      name: "code",
      type: "code",
      required: true,
      // Payload sets code at 11px. Its height sums 16px lines, so only the
      // type size moves.
      admin: { editorOptions: { fontSize: 13 } },
    },
  ],
};
