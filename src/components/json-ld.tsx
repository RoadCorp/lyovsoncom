// Reusable JSON-LD component for structured data
// Handles hydration issues in Next.js App Router and escapes `<` per Next.js
// JSON-LD XSS hardening guidance.

import type { JsonLdProps } from "@/types/schema";

export function JsonLd({ data }: JsonLdProps) {
  const serialized = JSON.stringify(data).replaceAll("<", "\\u003c");
  return (
    <script suppressHydrationWarning type="application/ld+json">
      {serialized}
    </script>
  );
}
