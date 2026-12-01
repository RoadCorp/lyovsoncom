"use client";

import type { ErrorInfo } from "next/error";
import { catchError } from "next/error";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";

function OptionalErrorBoundaryImpl(
  props: {
    children: ReactNode;
    title?: string;
  },
  { retry }: ErrorInfo
) {
  const title = props.title || "Unable to load this section right now.";

  return (
    <div className="surface-panel flex h-(--grid-card-1x1) w-(--grid-card-1x1) flex-col items-center justify-center gap-4 rounded-xl p-6 text-center">
      <p className="tone-muted text-sm">{title}</p>
      <button
        className={buttonVariants({ variant: "raised", size: "pill" })}
        onClick={retry}
        type="button"
      >
        Retry
      </button>
    </div>
  );
}

export const OptionalErrorBoundary = catchError(OptionalErrorBoundaryImpl);
