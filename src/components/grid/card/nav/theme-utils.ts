export type ResolvedTheme = "dark" | "light";

export const THEME_LABELS: Record<ResolvedTheme, string> = {
  light: "Light",
  dark: "Dark",
};

/**
 * Resolves what is currently shown on screen: an explicit light/dark choice,
 * or the device's preference while the visitor hasn't toggled yet.
 */
export function resolveCurrentTheme(
  theme: string | undefined,
  systemTheme: string | undefined
): ResolvedTheme {
  if (theme === "dark" || theme === "light") {
    return theme;
  }
  return systemTheme === "dark" ? "dark" : "light";
}

/**
 * Every press flips directly between Light and Dark — first visit follows the
 * device, and once toggled there is never a dead click back to system.
 */
export function getNextTheme(current: ResolvedTheme): ResolvedTheme {
  return current === "dark" ? "light" : "dark";
}
