import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { AppTransitionType } from "@/utilities/routes";
import { transitionTypes as appTransitionTypes } from "@/utilities/routes";
import { AppLinkPendingIndicator } from "./app-link-pending-indicator";

type LinkHref = ComponentPropsWithoutRef<typeof Link>["href"];

const INTERNAL_PATH_PATTERN = /^\/(?!\/)/u;
const DEFAULT_INTERNAL_TRANSITION: AppTransitionType[] = [
  appTransitionTypes.section,
];

function resolveTransitionTypes(
  href: LinkHref | string,
  explicit?: AppTransitionType[]
): AppTransitionType[] | undefined {
  if (explicit !== undefined) {
    return explicit;
  }
  const raw = typeof href === "string" ? href : (href.pathname ?? "");
  return INTERNAL_PATH_PATTERN.test(raw)
    ? DEFAULT_INTERNAL_TRANSITION
    : undefined;
}

export interface AppLinkProps
  extends Omit<
    ComponentPropsWithoutRef<typeof Link>,
    "href" | "transitionTypes"
  > {
  children: ReactNode;
  href: LinkHref | string;
  pendingHintClassName?: string;
  showPendingHint?: boolean;
  transitionTypes?: AppTransitionType[];
}

export function AppLink({
  children,
  href,
  pendingHintClassName,
  prefetch = null,
  showPendingHint = false,
  transitionTypes,
  ...props
}: AppLinkProps) {
  return (
    <Link
      {...props}
      href={href as LinkHref}
      prefetch={prefetch}
      transitionTypes={resolveTransitionTypes(href, transitionTypes)}
    >
      {children}
      {showPendingHint ? (
        <AppLinkPendingIndicator className={pendingHintClassName} />
      ) : null}
    </Link>
  );
}
