import { X } from "lucide-react";
import type React from "react";
import { ViewTransition } from "react";
import { GridCardNavItem } from "./grid-card-nav-item";
import { SearchInput } from "./search-input";
import { SiteTitleSection } from "./site-title-section";

/**
 * The nav while searching: the masthead (still the way home), Close and
 * the query field. On a compact nav (an inner page below g2) the bar above
 * already holds the masthead and the one Close, so the panel is the query
 * field alone, a single row over the results (grid.css).
 */
export const SearchMode = ({
  isPending,
  logoHref,
  onClose,
  onSubmit,
  query,
  setQuery,
}: {
  isPending?: boolean;
  logoHref: string;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  query: string;
  setQuery: (value: string) => void;
}) => (
  <>
    <div className="nav-search-head">
      <SiteTitleSection href={logoHref} />
      <ViewTransition
        default="none"
        name="nav-close-control"
        share="vt-control"
      >
        <GridCardNavItem
          className="surface-nav-tile col-start-1 col-end-2 row-start-3 row-end-4"
          onClick={onClose}
          variant="button"
        >
          <X aria-hidden="true" className="h-7 w-7" />
          <span>Close</span>
        </GridCardNavItem>
      </ViewTransition>
    </div>
    <SearchInput
      className="nav-search-field surface-nav-tile"
      isPending={isPending}
      onSubmit={onSubmit}
      setValue={setQuery}
      value={query}
    />
  </>
);
