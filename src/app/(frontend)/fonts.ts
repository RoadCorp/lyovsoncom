import localFont from "next/font/local";
import { cn } from "@/lib/utils";

// Shared by the root layout and app/global-not-found.tsx, which renders its
// own <html> outside the layout. globals.css composes these faces into the
// type roles (--font-sans, --font-serif, --font-display, --font-mono).
// Sources, subsets and licences: fonts/README.md.

const fontMono = localFont({
  src: [
    {
      path: "./fonts/ibm-plex-mono-400-latin.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/ibm-plex-mono-500-latin.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/ibm-plex-mono-600-latin.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Monaco",
    "Consolas",
    "Liberation Mono",
    "Courier New",
    "monospace",
  ],
  // Labels and code only; not worth three preloads on every page.
  preload: false,
});

// Newsreader sets titles, display and essays. Each file is variable in
// weight (400–700) and optical size (18–72), so headings get the display cut
// and body text the text cut from one file. next/font preloads every file of
// a family call or none, so the roman and italic are two calls joined into
// one CSS family by their font-family declaration (written out in each,
// as next/font takes only literals): the roman, which sets the
// titles on every first screen, is preloaded (74 KB); the italic (83 KB) is
// not, and loads only where a page sets italic. The declaration renames
// both faces' family to "Newsreader", so next/font's own variable names a
// family with no faces: globals.css composes --font-serif from the declared
// "Newsreader" first, then --font-newsreader for the roman's
// metric-matched fallback.
const fontSerif = localFont({
  src: "./fonts/newsreader-roman-variable-latin.woff2",
  weight: "400 700",
  style: "normal",
  declarations: [{ prop: "font-family", value: "Newsreader" }],
  variable: "--font-newsreader",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  fallback: ["ui-serif", "Georgia", "Cambria", "Times New Roman", "serif"],
  preload: true,
});

const fontSerifItalic = localFont({
  src: "./fonts/newsreader-italic-variable-latin.woff2",
  weight: "400 700",
  style: "italic",
  declarations: [{ prop: "font-family", value: "Newsreader" }],
  variable: "--font-newsreader-italic",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
});

// IBM Plex Sans ships as one variable file, cut to the weights in use.
// Declaring it once loads it once and gives real bold instead of synthesized
// weights.
const fontPlexSans = localFont({
  src: "./fonts/ibm-plex-sans-variable-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-plex-sans",
  display: "swap",
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    "Segoe UI",
    "Roboto",
    "Helvetica Neue",
    "Arial",
    "sans-serif",
  ],
  preload: true,
});

// Armenian appears in image credits, which Plex does not cover. The
// unicode-range keeps this file from loading unless a page has Armenian.
const fontArmenian = localFont({
  src: "./fonts/noto-sans-armenian-variable-armenian.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-armenian",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0530-058F, U+FB13-FB17" }],
  adjustFontFallback: false,
  preload: false,
});

export const fontVariables = cn(
  fontMono.variable,
  fontSerif.variable,
  fontSerifItalic.variable,
  fontPlexSans.variable,
  fontArmenian.variable
);
