import type {
  ComponentPropsWithoutRef,
  MouseEventHandler,
  ReactNode,
} from "react";
import { AppLink } from "@/components/app-link";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { transitionTypes } from "@/utilities/routes";

import { GridCardSection } from "../section";

interface GridCardNavItemBaseProps {
  children: ReactNode;
  className?: string;
  id?: string;
  shortcut?: string;
}

type GridCardNavItemLinkProps = GridCardNavItemBaseProps & {
  variant: "link";
  href: string;
  /** The tile for the page shown ("page") or the section it sits in. */
  current?: "page" | "true";
};

type GridCardNavItemButtonProps = GridCardNavItemBaseProps &
  Pick<
    ComponentPropsWithoutRef<"button">,
    | "aria-controls"
    | "aria-expanded"
    | "aria-keyshortcuts"
    | "aria-label"
    | "aria-pressed"
  > & {
    variant: "button";
    onClick: MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
  };

type GridCardNavItemStaticProps = GridCardNavItemBaseProps & {
  variant?: "static";
};

type GridCardNavItemProps =
  | GridCardNavItemLinkProps
  | GridCardNavItemButtonProps
  | GridCardNavItemStaticProps;

export const GridCardNavItem = ({
  children,
  className,
  ...props
}: GridCardNavItemProps) => {
  if (props.variant === "link") {
    return (
      // Flush: the link fills the tile, so the whole tile is the target.
      // The current tile is framed at the mark stroke and pointed with a
      // gilt lozenge, as pagination's current page.
      <GridCardSection
        className={cn(
          "group ui-interactive",
          props.current && "nav-tile--current",
          className
        )}
        flush={true}
      >
        <AppLink
          aria-current={props.current}
          className="fill-link tone-heading relative flex h-full w-full items-center justify-center"
          href={props.href}
          id={props.id}
          pendingHintClassName="absolute top-2 left-1/2 -translate-x-1/2"
          prefetch={null}
          scroll={false}
          showPendingHint={true}
          transitionTypes={[transitionTypes.section]}
        >
          <span className="nav-tile-content">{children}</span>
          {props.current ? (
            <Lozenge
              className="ornament-gilt absolute bottom-2.5 left-1/2 -translate-x-1/2"
              size={7}
            />
          ) : null}
        </AppLink>
      </GridCardSection>
    );
  }

  if (props.variant === "button") {
    return (
      <GridCardSection
        aria-controls={props["aria-controls"]}
        aria-expanded={props["aria-expanded"]}
        aria-keyshortcuts={props["aria-keyshortcuts"]}
        aria-label={props["aria-label"]}
        aria-pressed={props["aria-pressed"]}
        className={cn(
          "tone-heading flex h-full flex-col items-center justify-center gap-2",
          className
        )}
        disabled={props.disabled}
        id={props.id}
        mode="button"
        onClick={props.onClick}
      >
        {props.shortcut ? (
          <span aria-hidden="true" className="nav-kbd hidden sm:inline-flex">
            {props.shortcut}
          </span>
        ) : null}
        <span className="nav-tile-content">{children}</span>
      </GridCardSection>
    );
  }

  return (
    <GridCardSection
      className={cn(
        "group tone-heading flex h-full flex-col items-center justify-center gap-2",
        className
      )}
    >
      {children}
    </GridCardSection>
  );
};
