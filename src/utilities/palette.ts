import { oklchToHex } from "./oklch";

// The identity colours that code outside CSS needs (Satori OG images and
// browser chrome cannot read custom properties). Values must equal the
// tokens in src/app/(frontend)/globals.css; contrast.test.ts enforces it.
export const palette = {
  light: {
    "--paper": "oklch(0.925 0.015 82)",
    "--foam": "oklch(0.97 0.009 86)",
    "--burgundy": "oklch(0.38 0.115 13)",
  },
  dark: {
    "--background": "oklch(0.18 0.042 14)",
    "--foam": "oklch(0.925 0.018 84)",
    "--gold": "oklch(0.78 0.1 84)",
    "--blush": "oklch(0.82 0.04 22)",
  },
} as const;

// Keep these browser chrome colours aligned with the `--background` tokens.
export const browserTheme = {
  light: oklchToHex(palette.light["--paper"]),
  dark: oklchToHex(palette.dark["--background"]),
  manifest: oklchToHex(palette.dark["--background"]),
} as const;
