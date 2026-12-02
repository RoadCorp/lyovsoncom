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

/** Tracks a submitted search query across the SearchResults remount so focus
 *  moves to the updated results heading (and scrolls it into view on mobile)
 *  instead of falling back to body. */
let pendingSubmittedQuery: string | null = null;

/** Preserves caller & scroll position when `/` jumps to `#archive-search-input`
 *  on `/search`, so pressing `Escape` restores the reader's prior location. */
let shortcutReturn: { caller: HTMLElement | null; scrollY: number } | null =
  null;

export function markPendingSearchFocus(query: string) {
  pendingSubmittedQuery = query.trim();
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
  shortcutReturn = {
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
    if (
      pendingSubmittedQuery !== null &&
      pendingSubmittedQuery === initialQuery
    ) {
      pendingSubmittedQuery = null;
      shortcutReturn = null;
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
    shortcutReturn = null;
    pendingSubmittedQuery = trimmed;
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
      const saved = shortcutReturn;
      shortcutReturn = null;
      if (saved) {
        window.scrollTo({ top: saved.scrollY, behavior: "instant" });
        if (saved.caller?.isConnected && saved.caller !== document.body) {
          saved.caller.focus({ preventScroll: true });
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
