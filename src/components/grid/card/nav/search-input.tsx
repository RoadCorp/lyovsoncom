"use client";

import { LoaderCircle, SearchIcon } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { GridCardNavItem } from "./grid-card-nav-item";

export const SearchInput = ({
  className,
  isPending,
  onSubmit,
  setValue,
  value,
}: {
  className?: string;
  isPending?: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  setValue: (value: string) => void;
  value: string;
}) => {
  const [ready, setReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      inputRef.current?.focus();
    }
  }, [ready]);
  return (
    <GridCardNavItem className={cn(className)} variant="static">
      <form className="flex w-full items-center gap-2" onSubmit={onSubmit}>
        <Label className="sr-only" htmlFor="nav-search">
          Search
        </Label>
        <Input
          aria-busy={isPending}
          autoComplete="off"
          className="nav-search-input border-border bg-background text-fg-heading placeholder:text-fg-muted h-10 rounded-full px-4"
          disabled={!ready}
          id="nav-search"
          maxLength={500}
          name="q"
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search the archive…"
          ref={inputRef}
          type="search"
          value={value}
        />
        <button
          aria-busy={isPending}
          aria-label="Submit search"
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
      <span className="sr-only" role="status">
        {isPending ? "Searching…" : ""}
      </span>
    </GridCardNavItem>
  );
};
