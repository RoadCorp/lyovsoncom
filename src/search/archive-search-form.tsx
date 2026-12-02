"use client";

import { LoaderCircle, SearchIcon } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SEARCH_QUERY_LENGTH } from "@/search/query";
import { searchHref, transitionTypes } from "@/utilities/routes";

interface ArchiveSearchFocusState {
  pendingSubmittedQuery: string | null;
  shortcutReturn: { caller: HTMLElement | null; scrollY: number } | null;
}

const ARCHIVE_SEARCH_STATE_KEY = "__lyovsonArchiveSearchFocusState";

/**
 * Single cross-chunk owner for search focus and Escape restoration state.
 * Root navigation and `/search` can land in separate Next.js client chunks,
 * so module-scoped `let` bindings would duplicate state in production.
 */
function getArchiveSearchFocusState(): ArchiveSearchFocusState {
  const host = globalThis as typeof globalThis & {
    [ARCHIVE_SEARCH_STATE_KEY]?: ArchiveSearchFocusState;
  };
  if (!host[ARCHIVE_SEARCH_STATE_KEY]) {
    host[ARCHIVE_SEARCH_STATE_KEY] = {
      pendingSubmittedQuery: null,
      shortcutReturn: null,
    };
  }
  return host[ARCHIVE_SEARCH_STATE_KEY];
}

export function markPendingSearchFocus(query: string) {
  getArchiveSearchFocusState().pendingSubmittedQuery = query.trim();
}

export function focusArchiveSearchFromShortcut(
  caller?: HTMLElement | null,
  savedScrollY?: number
): boolean {
  const heroInput = document.querySelector<HTMLInputElement>(
    "#archive-search-input"
  );
  if (!heroInput) {
    return false;
  }
  const activeCaller =
    caller ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null);
  getArchiveSearchFocusState().shortcutReturn = {
    caller: activeCaller === heroInput ? null : activeCaller,
    scrollY: savedScrollY ?? window.scrollY,
  };
  heroInput.scrollIntoView({ behavior: "instant", block: "center" });
  heroInput.focus({ preventScroll: true });
  heroInput.select();
  return true;
}

function focusSearchHeading(
  fallbackElement?: HTMLElement | null,
  reveal = false
) {
  const heading = document.querySelector<HTMLElement>(
    "#archive-search-heading"
  );
  if (heading) {
    if (reveal) {
      heading.scrollIntoView({ behavior: "instant", block: "center" });
    }
    heading.focus({ preventScroll: true });
    return;
  }
  fallbackElement?.blur();
}

interface ArchiveSearchFormProps {
  initialQuery?: string;
  scopeLabel?: string;
  scopeUsername?: string | null;
}

/**
 * Persistent search form embedded directly in the `/search` title plate so
 * visitors have one consistent input across empty, results, and zero-result states.
 */
export function ArchiveSearchForm({
  initialQuery = "",
  scopeLabel,
  scopeUsername,
}: ArchiveSearchFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setValue(initialQuery);
    const state = getArchiveSearchFocusState();
    if (
      state.pendingSubmittedQuery !== null &&
      state.pendingSubmittedQuery === initialQuery
    ) {
      state.pendingSubmittedQuery = null;
      state.shortcutReturn = null;
      const frame = requestAnimationFrame(() => {
        focusSearchHeading(null, true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [initialQuery]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    const state = getArchiveSearchFocusState();
    state.shortcutReturn = null;
    state.pendingSubmittedQuery = trimmed;
    const href = searchHref(trimmed, { scopeUsername });
    startTransition(() => {
      router.push(href as Route, {
        scroll: false,
        transitionTypes: [transitionTypes.searchSubmit],
      });
    });
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      const state = getArchiveSearchFocusState();
      const saved = state.shortcutReturn;
      state.shortcutReturn = null;
      if (saved) {
        window.scrollTo({ top: saved.scrollY, behavior: "instant" });
        if (saved.caller?.isConnected && saved.caller !== document.body) {
          saved.caller.focus({ preventScroll: true });
          return;
        }
        if (saved.scrollY > 120) {
          event.currentTarget.blur();
          return;
        }
      }
      focusSearchHeading(event.currentTarget, false);
    }
  };

  return (
    <form
      className="archive-search-form mt-2 flex w-full max-w-md items-center gap-2"
      onSubmit={handleSubmit}
    >
      <Label className="sr-only" htmlFor="archive-search-input">
        {scopeLabel ? `Search ${scopeLabel}` : "Search the archive"}
      </Label>
      <Input
        aria-busy={isPending}
        autoComplete="off"
        className="nav-search-input border-border bg-background text-fg-heading placeholder:text-fg-muted h-11 flex-1 rounded-full px-4"
        id="archive-search-input"
        maxLength={MAX_SEARCH_QUERY_LENGTH}
        name="q"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleInputKeyDown}
        placeholder="Search…"
        type="search"
        value={value}
      />
      <button
        aria-busy={isPending}
        aria-label="Submit archive search"
        className="nav-search-submit surface-plate ui-interactive"
        disabled={isPending || !value.trim()}
        title="Submit search"
        type="submit"
      >
        {isPending ? (
          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <SearchIcon aria-hidden="true" className="h-4 w-4" />
        )}
      </button>
    </form>
  );
}
