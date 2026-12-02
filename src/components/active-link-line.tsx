"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import type { LinkLineItem } from "./link-line";
import { LinkLine } from "./link-line";

function ActiveLinkLineInner({
  label,
  links,
}: {
  label: string;
  links: LinkLineItem[];
}) {
  const pathname = usePathname();
  const annotated = links.map((link) => ({
    ...link,
    current:
      pathname === link.href ||
      (link.href !== "/" && pathname.startsWith(`${link.href}/`)),
  }));
  return <LinkLine label={label} links={annotated} />;
}

/**
 * Client-aware LinkLine that highlights the current route with `aria-current="page"`.
 * Wrapped in Suspense so layouts remain prerender-safe under cacheComponents.
 */
export function ActiveLinkLine(props: {
  label: string;
  links: LinkLineItem[];
}) {
  return (
    <Suspense fallback={<LinkLine {...props} />}>
      <ActiveLinkLineInner {...props} />
    </Suspense>
  );
}
