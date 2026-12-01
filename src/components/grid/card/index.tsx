import type {
  AriaRole,
  ComponentPropsWithoutRef,
  CSSProperties,
  ElementType,
  ReactNode,
} from "react";
import type { GridSlot } from "@/components/grid/layout";
import { GRID_SLOTS } from "@/components/grid/layout";
import { Lozenge } from "@/components/ornaments";
import { CrestFrame } from "@/components/ornaments/crest-frame";
import { cn } from "@/lib/utils";

interface GridCardBaseProps<T extends ElementType> {
  as?: T;
  children: ReactNode;
  className?: string;
  /** Override internal grid column count (`--grid-internal-cols`). */
  cols?: number;
  /**
   * The crest's frame: for the page's main card only, once per page (the
   * post, project or profile hero, or an archive's lead item).
   */
  crest?: boolean;
  frameLabel?: ReactNode;
  interactive?: boolean;
  role?: AriaRole;
  /** Override internal grid row count (`--grid-internal-rows`). */
  rows?: number;
  /** Canonical responsive grid placement slot from `GRID_SLOTS`. */
  slot?: GridSlot;
  style?: CSSProperties;
  variant?: "default" | "content";
}

type GridCardProps<T extends ElementType> = GridCardBaseProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof GridCardBaseProps<T>>;

function resolveCardStyle(
  cols: number | undefined,
  rows: number | undefined,
  style: CSSProperties | undefined
): CSSProperties | undefined {
  if (cols === undefined && rows === undefined && style === undefined) {
    return undefined;
  }

  return {
    ...(cols === undefined
      ? undefined
      : ({ "--grid-internal-cols": cols } as CSSProperties)),
    ...(rows === undefined
      ? undefined
      : ({ "--grid-internal-rows": rows } as CSSProperties)),
    ...style,
  };
}

export const GridCard = <T extends ElementType = "div">({
  as,
  children,
  className,
  cols,
  crest,
  frameLabel,
  interactive = false,
  role,
  rows,
  slot,
  style,
  variant = "default",
  ...rest
}: GridCardProps<T>) => {
  const Component = (as ?? "div") as ElementType;
  const resolvedStyle = resolveCardStyle(cols, rows, style);

  const cardClassName = cn(
    "surface-card grid-card",
    variant === "default" ? "grid-card--default" : "grid-card--content",
    frameLabel && "surface-card-framed",
    crest && "grid-card--crest",
    interactive && "ui-interactive",
    slot && GRID_SLOTS[slot],
    className
  );

  return (
    <Component
      className={cardClassName}
      role={role}
      style={resolvedStyle}
      {...(rest as ComponentPropsWithoutRef<T>)}
    >
      {crest ? <CrestFrame /> : null}
      {frameLabel ? (
        <div className="surface-card-legend surface-plate">
          <Lozenge className="ornament-gilt" size={6} />
          <span className="min-w-0 truncate">{frameLabel}</span>
          <Lozenge className="ornament-gilt" size={6} />
        </div>
      ) : null}
      {children}
    </Component>
  );
};
