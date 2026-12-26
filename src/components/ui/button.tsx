import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants>;

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium text-sm transition-[color,background-color,border-color,box-shadow,scale] active:duration-(--duration-fast) motion-safe:active:scale-(--press-scale) disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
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
        // The copy button on a code block.
        "icon-sm": "size-8 rounded-md",
        // A rounded action (Retry, Copy email, Visit site).
        pill: "min-h-10 rounded-full px-4 py-2",
        // A row in a list of links: icon and label, wrapping if it must.
        row: "min-h-10 justify-start gap-3 whitespace-normal rounded-sm px-3.5 py-2.5 text-left",
      },
    },
    defaultVariants: {
      variant: "raised",
      size: "pill",
    },
  }
);

function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      className={cn(buttonVariants({ variant, size, className }))}
      data-slot="button"
      {...props}
    />
  );
}

export { Button, buttonVariants };
