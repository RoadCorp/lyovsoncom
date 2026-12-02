"use client";

import { useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  areCharacterShortcutsDisabled,
  setCharacterShortcutsDisabled,
  subscribeCharacterShortcuts,
} from "@/utilities/keyboard-shortcuts";

const getServerSnapshot = () => false;

/**
 * WCAG 2.1.4 opt-out for single-character shortcuts (`/`, `M`, `T`).
 * Cmd/Ctrl+K and Escape remain active.
 */
export function ShortcutsToggle() {
  const disabled = useSyncExternalStore(
    subscribeCharacterShortcuts,
    areCharacterShortcutsDisabled,
    getServerSnapshot
  );

  return (
    <button
      aria-pressed={!disabled}
      className={buttonVariants({
        variant: "raised",
        size: "pill",
        className: "type-eyebrow h-8 px-3",
      })}
      onClick={() => setCharacterShortcutsDisabled(!disabled)}
      type="button"
    >
      {disabled ? "Single-key shortcuts: Off" : "Single-key shortcuts: On"}
    </button>
  );
}
