"use client";

import { LoaderCircle, SearchIcon } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchHref, transitionTypes } from "@/utilities/routes";

/** Tracks a submitted search query across the SearchResults remount so focus
 *  moves to the updated results heading instead of falling back to body. */
let pendingSubmittedQuery: string | null = null;

export function markPendingSearchFocus(query: string) {
  pendingSubmittedQuery = query.trim();
}

function focusSearchHeading(fallbackElement?: HTMLElement | null) {
  const heading = document.querySelector<HTMLElement>(
    "#archive-search-heading"
  );
  if (heading) {
    heading.focus({ preventScroll: true });
    return;
  }
  fallbackElement?.blur();
}

interface ArchiveSearchFormProps {
  compact?: boolean;
  initialQuery?: string;
  scopeLabel?: string;
  scopeUsername?: string | null;
}

/**
 * Persistent search form embedded directly in the `/search` hero/header plate
 * so visitors have one clear input across empty, results, and zero-result states.
 */
export function ArchiveSearchForm({
  compact = false,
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
      const frame = requestAnimationFrame(() => {
        focusSearchHeading();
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
      focusSearchHeading(event.currentTarget);
    }
  };

  return (
    <form
      className={
        compact
          ? "archive-search-form archive-search-form--compact g3:max-w-xs g3:gap-1.5 flex w-full max-w-md items-center gap-2"
          : "archive-search-form mt-2 flex w-full max-w-md items-center gap-2"
      }
      onSubmit={handleSubmit}
    >
      <Label className="sr-only" htmlFor="archive-search-input">
        {scopeLabel ? `Search ${scopeLabel}` : "Search the archive"}
      </Label>
      <Input
        aria-busy={isPending}
        autoComplete="off"
        className={
          compact
            ? "nav-search-input border-border bg-background text-fg-heading placeholder:text-fg-muted g3:h-8 g3:px-3 g3:text-sm h-11 flex-1 rounded-full px-4"
            : "nav-search-input border-border bg-background text-fg-heading placeholder:text-fg-muted h-11 flex-1 rounded-full px-4"
        }
        id="archive-search-input"
        maxLength={500}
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
        className={
          compact
            ? "nav-search-submit nav-search-submit--compact surface-plate ui-interactive"
            : "nav-search-submit surface-plate ui-interactive"
        }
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
