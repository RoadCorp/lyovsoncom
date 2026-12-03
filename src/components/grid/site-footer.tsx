import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { Logo } from "@/components/Logo/logo";
import { LinkLine } from "@/components/link-line";
import { EternityKnot } from "@/components/ornaments";
import {
  aboutRoute,
  contactRoute,
  homeRoute,
  nowRoute,
  privacyPolicyRoute,
  referencesRoute,
  topicsRoute,
  transitionTypes,
} from "@/utilities/routes";

const FOOTER_LINKS = [
  { href: aboutRoute(), text: "About" },
  { href: nowRoute(), text: "Now" },
  { href: referencesRoute(), text: "References" },
  { href: topicsRoute(), text: "Topics" },
  { href: contactRoute(), text: "Contact" },
  { href: "/feed.xml", text: "RSS" },
  { href: privacyPolicyRoute(), text: "Privacy" },
] as const;

export function SiteFooter() {
  return (
    <GridCard
      as="footer"
      className="site-footer print-hide"
      interactive={false}
      variant="content"
    >
      <GridCardSection className="surface-plate site-footer-stage">
        <AppLink
          className="site-footer-brand ui-crest-link"
          href={homeRoute()}
          transitionTypes={[transitionTypes.section]}
        >
          <Logo className="nav-crest h-8 w-7 shrink-0" />
          <span className="tone-heading font-serif text-lg font-semibold">
            Lyóvson.com
          </span>
        </AppLink>

        <LinkLine label="Footer navigation" links={[...FOOTER_LINKS]} />

        <p className="site-footer-imprint type-eyebrow tone-muted">
          <EternityKnot className="ornament-gilt" />
          <span>Rafa &amp; Jess Lyóvson</span>
        </p>
      </GridCardSection>
    </GridCard>
  );
}
