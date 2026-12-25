import type React from "react";
import { AppLink } from "@/components/app-link";
import { postReferenceRoute } from "@/utilities/routes";

type LinkReferenceValue =
  | number
  | string
  | {
      id?: number | string | null;
      slug?: string | null;
      [key: string]: unknown;
    };

interface CMSLinkType {
  children?: React.ReactNode;
  className?: string;
  label?: string | null;
  newTab?: boolean | null;
  reference?: {
    relationTo: string;
    value: LinkReferenceValue;
  } | null;
  type?: "custom" | "reference" | null;
  url?: string | null;
}

function getReferenceSlug(
  value: LinkReferenceValue | null | undefined
): string | null {
  if (!(value && typeof value === "object" && "slug" in value)) {
    return null;
  }

  return typeof value.slug === "string" ? value.slug : null;
}

export const CMSLink: React.FC<CMSLinkType> = ({
  type,
  children,
  className,
  label,
  newTab,
  reference,
  url,
}) => {
  const referenceHref =
    type === "reference" && reference
      ? postReferenceRoute(
          reference.relationTo,
          getReferenceSlug(reference.value) || ""
        )
      : null;

  const href = referenceHref || url;
  if (!href) {
    return null;
  }

  const isInternalHref = href.startsWith("/");
  const newTabProps = newTab
    ? { rel: "noopener noreferrer", target: "_blank" as const }
    : {};
  const content = (
    <>
      {label || null}
      {children || null}
    </>
  );

  if (referenceHref || isInternalHref) {
    return (
      <AppLink className={className} href={href} {...newTabProps}>
        {content}
      </AppLink>
    );
  }

  return (
    <a className={className} href={href} {...newTabProps}>
      {content}
    </a>
  );
};
