import { cva, type VariantProps } from "class-variance-authority";
import { Slot as SlotPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/utils";

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium text-sm transition-[color,background-color,border-color,box-shadow,scale] active:duration-(--duration-fast) motion-safe:active:scale-(--press-scale) disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "content-link",
        // A raised vellum control: actions, contact rows. Hover darkens its
        // frame line; press sinks it.
        raised:
          "border border-border bg-muted text-fg-heading shadow-[var(--shadow-surface),var(--shadow-emboss)] hover:border-(--line-strong) active:shadow-none",
        // A chip on the code mat (copy code).
        code: "border border-(--line-code) bg-(--surface-code) text-fg-label hover:border-(--line-strong) hover:text-fg-heading",
      },
      // Each size sets its own corners, so a size's radius never fights the
      // base's (buttonVariants is also used without tailwind-merge).
      size: {
        default: "h-9 rounded-md px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9 rounded-md",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-10 rounded-md",
        // A rounded action (Retry, Copy email, Visit site).
        pill: "min-h-10 rounded-full px-4 py-2",
        // A row in a list of links: icon and label, wrapping if it must.
        row: "min-h-10 justify-start gap-3 whitespace-normal rounded-sm px-3.5 py-2.5 text-left",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? SlotPrimitive.Slot : "button";

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      data-slot="button"
      {...props}
    />
  );
}

export { Button, buttonVariants };
