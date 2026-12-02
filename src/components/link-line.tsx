import { AppLink } from "@/components/app-link";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";

export interface LinkLineItem {
  current?: boolean;
  href: string;
  text: string;
}

/** Links set in a line of small capitals, parted by gilt lozenges. */
export function LinkLine({
  label,
  links,
}: {
  /** The nav's accessible name. */
  label: string;
  links: LinkLineItem[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="link-line">
        {links.map((link, index) => (
          <li className="flex items-center gap-3" key={link.href}>
            {index > 0 ? (
              <Lozenge className="link-line-sep ornament-gilt" size={6} />
            ) : null}
            <AppLink
              aria-current={link.current ? "page" : undefined}
              className={cn(
                "ui-meta-link type-eyebrow",
                link.current && "link-line-current"
              )}
              href={link.href}
              prefetch={false}
            >
              <span>{link.text}</span>
            </AppLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
