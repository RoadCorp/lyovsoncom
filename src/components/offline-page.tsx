"use client";

import { Home, RefreshCcw } from "lucide-react";
import Link from "next/link";
import { GridCardEmptyState } from "@/components/grid";
import { buttonVariants } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <GridCardEmptyState
      crest={true}
      description="Previously visited pages may still be available. Reconnect and refresh when you are ready."
      eyebrow="Offline"
      slot="wideTop"
      title="You are offline"
      titleAs="h1"
      variant="content"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <Link
          className={buttonVariants({ variant: "raised", size: "pill" })}
          href="/"
        >
          <Home aria-hidden="true" className="h-4 w-4" />
          Home
        </Link>
        <button
          className={buttonVariants({ variant: "raised", size: "pill" })}
          onClick={() => window.location.reload()}
          type="button"
        >
          <RefreshCcw aria-hidden="true" className="h-4 w-4" />
          Refresh
        </button>
      </div>
    </GridCardEmptyState>
  );
}
