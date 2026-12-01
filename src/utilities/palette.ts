import { oklchToHex } from "./oklch";

// The identity colours that code outside CSS needs (Satori OG images and
// browser chrome cannot read custom properties). Values must equal the
// tokens in src/app/(frontend)/globals.css; contrast.test.ts enforces it.
export const palette = {
  light: {
    "--paper": "oklch(0.905 0.04 75)",
    "--foam": "oklch(0.958 0.02 85)",
    "--wave-blue": "oklch(0.45 0.075 350)",
  },
  dark: {
    "--background": "oklch(0.15 0.02 315)",
    "--foam": "oklch(0.917 0.028 89)",
    "--cedar-gold": "oklch(0.76 0.07 72)",
    "--river-blue": "oklch(0.79 0.05 5)",
  },
} as const;

// Keep these browser chrome colours aligned with the `--background` tokens.
export const browserTheme = {
  light: oklchToHex(palette.light["--paper"]),
  dark: oklchToHex(palette.dark["--background"]),
  manifest: oklchToHex(palette.dark["--background"]),
} as const;
