"use client";

import { LoaderCircle, SearchIcon } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchHref, transitionTypes } from "@/utilities/routes";

interface ArchiveSearchFormProps {
  initialQuery?: string;
  scopeLabel?: string;
  scopeUsername?: string | null;
}

/**
 * Generous search form embedded directly in the `/search` hero plate so
 * visitors and zero-result retries never have to hunt for the sidebar pill.
 */
export function ArchiveSearchForm({
  initialQuery = "",
  scopeLabel,
  scopeUsername,
}: ArchiveSearchFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    const href = searchHref(trimmed, { scopeUsername });
    startTransition(() => {
      router.push(href as Route, {
        scroll: false,
        transitionTypes: [transitionTypes.searchSubmit],
      });
    });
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
        maxLength={500}
        name="q"
        onChange={(event) => setValue(event.target.value)}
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
