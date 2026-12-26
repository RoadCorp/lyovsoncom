import { AppLink } from "@/components/app-link";
import { Logo } from "@/components/Logo/logo";
import { Lozenge } from "@/components/ornaments";
import { transitionTypes } from "@/utilities/routes";
import { GridCardSection } from "../section";
import { currentFor } from "./current-for";

interface SiteTitleSectionProps {
  href: string;
  /** Home introduces the site under its name. */
  intro?: boolean;
  /** The archives, a click away without the menu (hidden on a phone). */
  links?: readonly { href: string; label: string }[];
  pathname?: string;
}

export const SiteTitleSection = ({
  href,
  intro = false,
  links = [],
  pathname = "",
}: SiteTitleSectionProps) => (
  <GridCardSection
    className="surface-nav-stage surface-plate nav-plate col-start-1 col-end-4 row-start-1 row-end-3"
    flush={true}
  >
    <AppLink
      className="nav-plate-home fill-link ui-crest-link"
      href={href}
      pendingHintClassName="absolute top-3 left-1/2 -translate-x-1/2"
      prefetch={null}
      scroll={false}
      showPendingHint={true}
      transitionTypes={[transitionTypes.section]}
    >
      <Logo className="nav-crest nav-plate-crest" />
      <span className="tone-heading text-center font-serif text-xl font-semibold sm:text-2xl">
        Lyóvson.com
      </span>
    </AppLink>
    {intro ? (
      <p className="nav-plate-intro">
        Essays and projects by Rafa &amp; Jess Lyóvson, and a diary of what we
        read, watch and play.
      </p>
    ) : null}
    {links.length > 0 ? (
      <ul className="nav-plate-links">
        {links.map((link, index) => (
          <li key={link.href}>
            {index > 0 ? <Lozenge className="ornament-gilt" size={5} /> : null}
            <AppLink
              aria-current={currentFor(link.href, pathname)}
              className="ui-meta-link"
              href={link.href}
              prefetch={null}
              scroll={false}
              transitionTypes={[transitionTypes.section]}
            >
              <span>{link.label}</span>
            </AppLink>
          </li>
        ))}
      </ul>
    ) : null}
  </GridCardSection>
);
