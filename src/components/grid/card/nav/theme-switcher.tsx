"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { revealTheme } from "@/utilities/theme-reveal";
import { getNextTheme, resolveCurrentTheme, THEME_LABELS } from "./theme-utils";

interface ThemeSwitcherProps {
  className?: string;
}

// The gilt theme seal on the masthead corner and compact bar: follows the
// device until pressed, then toggles directly between Light and Dark.
export const ThemeSwitcher = ({ className }: ThemeSwitcherProps) => {
  const { theme, setTheme, systemTheme } = useTheme();
  // The stored choice is only known in the browser; render the neutral
  // label on the server and first client render to avoid a mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = resolveCurrentTheme(theme, systemTheme);
  const next = getNextTheme(current);
  const label = mounted
    ? `Theme: ${THEME_LABELS[current]}. Switch to ${THEME_LABELS[next]}`
    : "Theme";
  const switchTheme = (origin: HTMLElement) =>
    revealTheme({
      apply: () => setTheme(next),
      origin,
      resolvedNext: next,
    });

  let Icon = SunMoon;
  if (mounted) {
    Icon = current === "dark" ? Sun : Moon;
  }

  return (
    <button
      aria-keyshortcuts="T"
      aria-label={label}
      className={cn("nav-theme-seal surface-plate ui-interactive", className)}
      onClick={(event) => switchTheme(event.currentTarget)}
      title={label}
      type="button"
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  );
};
