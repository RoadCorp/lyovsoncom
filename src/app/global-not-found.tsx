import type { Metadata } from "next";
import { Grid, GridCardNav, GridCardNotFound } from "@/components/grid";
import { Providers } from "@/providers";
import { buildNotFoundMetadata } from "@/utilities/seo-metadata";
import { getSocialTitle } from "@/utilities/site-config";
import { fontVariables } from "./(frontend)/fonts";
import "./(frontend)/globals.css";

// Unmatched URLs render outside the frontend layout, so this applies the
// site's title template directly.
export const metadata: Metadata = {
  ...buildNotFoundMetadata({
    title: getSocialTitle("Page Not Found (404)"),
    description: "The requested page could not be found.",
  }),
};

// Unmatched URLs render outside the root layout, so this rebuilds the same
// shell: fonts, theme, the grid and the nav card.
export default function GlobalNotFound() {
  return (
    <html className={fontVariables} lang="en" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Providers>
          <Grid nav={<GridCardNav />}>
            <GridCardNotFound />
          </Grid>
        </Providers>
      </body>
    </html>
  );
}
