import { AppLink } from "@/components/app-link";
import { Logo } from "@/components/Logo/logo";
import { LinkLine } from "@/components/link-line";
import { EternityKnot } from "@/components/ornaments";
import {
  aboutRoute,
  contactRoute,
  homeRoute,
  nowRoute,
  privacyPolicyRoute,
  transitionTypes,
} from "@/utilities/routes";

const FOOTER_LINKS = [
  { href: aboutRoute(), text: "About" },
  { href: nowRoute(), text: "Now" },
  { href: contactRoute(), text: "Contact" },
  { href: "/feed.xml", text: "RSS" },
  { href: privacyPolicyRoute(), text: "Privacy" },
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer print-hide">
      <div aria-hidden="true" className="site-footer-rule">
        <span className="site-footer-rule-line" />
        <EternityKnot className="ornament-gilt" />
        <span className="site-footer-rule-line" />
      </div>

      <div className="site-footer-inner">
        <AppLink
          className="site-footer-brand ui-crest-link"
          href={homeRoute()}
          transitionTypes={[transitionTypes.section]}
        >
          <Logo className="site-footer-crest nav-crest" />
          <span className="tone-heading font-serif text-lg font-semibold">
            Lyóvson.com
          </span>
        </AppLink>

        <LinkLine label="Footer navigation" links={[...FOOTER_LINKS]} />

        <p className="type-eyebrow tone-muted">Rafa &amp; Jess Lyóvson</p>
      </div>
    </footer>
  );
}
