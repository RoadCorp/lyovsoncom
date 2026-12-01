"use client";

import type { ErrorInfo } from "next/error";
import { GridCardEmptyState } from "@/components/grid";
import { buttonVariants } from "@/components/ui/button";

export default function FrontendError({ error, retry }: ErrorInfo) {
  return (
    <GridCardEmptyState
      crest={true}
      description={
        error instanceof Error && error.message
          ? error.message
          : "The page failed to render."
      }
      slot="hero"
      title="Something went wrong"
      titleAs="h1"
    >
      <button
        className={buttonVariants({ variant: "raised", size: "pill" })}
        onClick={retry}
        type="button"
      >
        Try again
      </button>
    </GridCardEmptyState>
  );
}
