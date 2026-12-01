"use client";

import { SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { revealTheme } from "@/utilities/theme-reveal";
import { GridCardNavItem } from "./grid-card-nav-item";
import type { ResolvedTheme } from "./theme-utils";
import { getNextTheme, THEME_LABELS, toThemeChoice } from "./theme-utils";

interface ThemeSwitcherProps {
  className?: string;
  /**
   * A tile with its label (the compact phone menu), or the seal on the
   * nav card's corner, icon-only with the same accessible name.
   */
  variant?: "seal" | "tile";
}

// Says which mode is active, and keeps "follow the device" one press away.
export const ThemeSwitcher = ({
  className,
  variant = "tile",
}: ThemeSwitcherProps) => {
  const { theme, setTheme, systemTheme } = useTheme();
  // The stored choice is only known in the browser; render the neutral
  // label on the server and first client render to avoid a mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = toThemeChoice(theme);
  const resolvedSystem: ResolvedTheme =
    systemTheme === "dark" ? "dark" : "light";
  const next = getNextTheme(current, resolvedSystem);
  const label = mounted
    ? `Theme: ${THEME_LABELS[current]}. Switch to ${THEME_LABELS[next]}`
    : "Theme";
  const switchTheme = (origin: HTMLElement) =>
    revealTheme({
      apply: () => setTheme(next),
      origin,
      resolvedNext: next === "system" ? resolvedSystem : next,
    });

  if (variant === "seal") {
    return (
      <button
        aria-keyshortcuts="T"
        aria-label={label}
        className={cn("nav-theme-seal ui-interactive", className)}
        onClick={(event) => switchTheme(event.currentTarget)}
        title={label}
        type="button"
      >
        <SunMoon aria-hidden="true" className="h-4 w-4" />
      </button>
    );
  }

  return (
    <GridCardNavItem
      aria-keyshortcuts="T"
      aria-label={label}
      className={className}
      onClick={(event) => switchTheme(event.currentTarget)}
      shortcut="T"
      variant="button"
    >
      <SunMoon aria-hidden="true" className="h-7 w-7" />
      <span className="text-sm">
        {mounted ? THEME_LABELS[current] : "Theme"}
      </span>
    </GridCardNavItem>
  );
};
