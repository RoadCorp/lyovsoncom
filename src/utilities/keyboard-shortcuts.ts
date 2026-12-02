import { useSyncExternalStore } from "react";

const SHORTCUTS_DISABLED_KEY = "lyovson:shortcuts-disabled";
const SHORTCUTS_CHANGE_EVENT = "lyovson:shortcuts-change";

export function areCharacterShortcutsDisabled(): boolean {
  try {
    return window.localStorage.getItem(SHORTCUTS_DISABLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setCharacterShortcutsDisabled(disabled: boolean): void {
  try {
    if (disabled) {
      window.localStorage.setItem(SHORTCUTS_DISABLED_KEY, "1");
    } else {
      window.localStorage.removeItem(SHORTCUTS_DISABLED_KEY);
    }
  } catch {
    // Ignore storage unavailability in private/restricted browsers.
  }
  window.dispatchEvent(new Event(SHORTCUTS_CHANGE_EVENT));
}

export function subscribeCharacterShortcuts(onChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SHORTCUTS_DISABLED_KEY) {
      onChange();
    }
  };
  window.addEventListener(SHORTCUTS_CHANGE_EVENT, onChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(SHORTCUTS_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useCharacterShortcutsDisabled(): boolean {
  return useSyncExternalStore(
    subscribeCharacterShortcuts,
    areCharacterShortcutsDisabled,
    () => false
  );
}
