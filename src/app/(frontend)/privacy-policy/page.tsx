import type { Metadata } from "next";
import {
  GRID_SLOTS,
  GridCard,
  GridCardArchiveTitle,
  GridCardSection,
  GridCardTableOfContents,
} from "@/components/grid";
import { Finis } from "@/components/ornaments";
import type { LexicalHeading } from "@/utilities/extract-lexical-headings";
import { buildSeoMetadata } from "@/utilities/seo-metadata";
import { PUBLIC_CONTACT_EMAIL } from "@/utilities/site-config";

export const prefetch = "partial";

const SECTIONS = [
  { id: "what-we-collect", level: 2, text: "1. What We Collect" },
  { id: "embedded-content", level: 2, text: "2. Embedded Content" },
  { id: "sharing", level: 2, text: "3. Sharing" },
  { id: "your-rights", level: 2, text: "4. Your Rights" },
  { id: "changes", level: 2, text: "5. Changes to This Policy" },
  { id: "contact-us", level: 2, text: "6. Contact Us" },
] as const satisfies LexicalHeading[];

function SectionHeading({ index }: { index: number }) {
  const { id, text } = SECTIONS[index];
  return (
    <h2 className="scroll-mt-24" id={id}>
      {text}
    </h2>
  );
}

export default function PrivacyPolicy() {
  return (
    <>
      <GridCardArchiveTitle
        crest={true}
        description="What Lyóvson.com collects, why, and who else sees it."
        eyebrow="Policy"
        slot="docTitle"
        status="Updated 02 Oct 2026"
        title="Privacy Policy"
      />
      <GridCardTableOfContents
        className={GRID_SLOTS.docRail}
        headings={[...SECTIONS]}
      />
      <div className={GRID_SLOTS.docBody}>
        <GridCard interactive={false} variant="content">
          <GridCardSection>
            <article
              aria-label="Privacy Policy for Lyóvson.com"
              className="docs-shell content-prose"
            >
              <section className="surface-panel surface-docs-panel px-5 py-4">
                <p>
                  <strong>Lyóvson.com</strong> is the personal website of Rafa
                  and Jess Lyóvson. We collect as little as we can: there are no
                  accounts for readers, no sign-up forms, no advertising and no
                  tracking cookies.
                </p>
              </section>

              <section>
                <SectionHeading index={0} />

                <h3>1.1 Analytics</h3>
                <p>
                  We use <strong>Vercel Web Analytics</strong> to count page
                  views. It does not use cookies or store anything on your
                  device. It records the page you visit, the referring site,
                  your browser, operating system, device type and country.
                  Visits are grouped with a hash of the request that changes
                  every day, so you are not identified or followed across days
                  or sites.
                </p>

                <h3>1.2 Server Logs</h3>
                <p>
                  Our host, <strong>Vercel</strong>, processes your IP address
                  and request details (such as the page requested and your
                  browser) to deliver the site, keep it secure and diagnose
                  errors. These logs are kept for a short period by Vercel.
                </p>

                <h3>1.3 Search</h3>
                <p>
                  When you use the site search, the text you search for is sent
                  to <strong>OpenAI</strong> to find related content. It is not
                  linked to you, and we do not use it for anything else.
                </p>

                <h3>1.4 Your Device</h3>
                <p>
                  Your light or dark theme and keyboard-shortcut preferences are
                  saved in your browser&rsquo;s local storage. They never leave
                  your device.
                </p>

                <h3>1.5 Emails You Send Us</h3>
                <p>
                  If you email us, we keep your message and address only to
                  reply to you. Newsletter sign-ups are closed; if you
                  subscribed in the past, email us and we will delete your
                  address.
                </p>
              </section>

              <section>
                <SectionHeading index={1} />
                <p>
                  Some posts include content from other services. Your browser
                  contacts them directly, and their own privacy policies apply:
                </p>
                <ul>
                  <li>
                    <strong>YouTube</strong> videos load from YouTube&rsquo;s
                    privacy-enhanced domain, and only after you press play.
                  </li>
                  <li>
                    <strong>X (Twitter)</strong> posts load their images and
                    videos from X.
                  </li>
                  <li>
                    <strong>GIFs</strong> picked from GIPHY load from GIPHY.
                  </li>
                </ul>
              </section>

              <section>
                <SectionHeading index={2} />
                <p>
                  We do <strong>not</strong> sell, rent or trade personal data.
                  The only services that process it are Vercel (hosting and
                  analytics), Neon (our database host, which stores site
                  content, not visitor data) and OpenAI (search queries), plus
                  the embedded services above. We may disclose information if
                  the law requires it.
                </p>
              </section>

              <section>
                <SectionHeading index={3} />
                <p>
                  Depending on where you live, including under the GDPR and
                  CCPA, you may have the right to access, correct, delete,
                  restrict or object to the processing of your personal data,
                  and to complain to a data protection authority. Because we do
                  not identify visitors, we usually hold nothing that can be
                  linked to you. To ask anyway, email us.
                </p>
              </section>

              <section>
                <SectionHeading index={4} />
                <p>
                  If we change how the site handles data, we will update this
                  page and the date above.
                </p>
              </section>

              <section>
                <SectionHeading index={5} />
                <p>
                  <strong>Email:</strong>{" "}
                  <a href={`mailto:${PUBLIC_CONTACT_EMAIL}`}>
                    {PUBLIC_CONTACT_EMAIL}
                  </a>
                </p>
              </section>
              <Finis />
            </article>
          </GridCardSection>
        </GridCard>
      </div>
    </>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Privacy Policy",
    description:
      "How Lyovson.com handles data: cookieless analytics, no sign-ups or tracking, and what embedded content and search share with other services.",
    canonicalPath: "/privacy-policy",
    keywords: [
      "privacy policy",
      "data protection",
      "GDPR",
      "CCPA",
      "personal information",
      "cookies",
      "terms",
    ],
    twitterCard: "summary",
    robots: {
      index: true,
      follow: true,
    },
    other: {
      "document:type": "legal",
      "document:category": "privacy-policy",
      "document:last-updated": "2026-10-02",
    },
  }),
};
