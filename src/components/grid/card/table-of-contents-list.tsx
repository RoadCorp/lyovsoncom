"use client";

import { useEffect, useState } from "react";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { LexicalHeading } from "@/utilities/extract-lexical-headings";

const MIN_ACTIVE_HEADING_TOP_PX = 140;
const MAX_ACTIVE_HEADING_TOP_PX = 320;
const ACTIVE_HEADING_VIEWPORT_RATIO = 0.35;
const BOTTOM_THRESHOLD_PX = 40;

function getActiveHeadingThreshold(): number {
  return Math.max(
    MIN_ACTIVE_HEADING_TOP_PX,
    Math.min(
      Math.round(window.innerHeight * ACTIVE_HEADING_VIEWPORT_RATIO),
      MAX_ACTIVE_HEADING_TOP_PX
    )
  );
}

function scrollToHeading(id: string) {
  const target = document.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  if (!target) {
    return;
  }
  target.scrollIntoView({
    behavior: "instant",
    block: "start",
  });
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus({ preventScroll: true });
}

export function TableOfContentsList({
  closeParentDisclosure = false,
  headings,
}: {
  closeParentDisclosure?: boolean;
  headings: LexicalHeading[];
}) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  useEffect(() => {
    const elements = headings
      .map((heading) =>
        document.querySelector<HTMLElement>(`#${CSS.escape(heading.id)}`)
      )
      .filter((element): element is HTMLElement => element !== null);

    if (elements.length === 0) {
      return;
    }

    let rafId = 0;

    const pickActive = () => {
      rafId = 0;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - BOTTOM_THRESHOLD_PX;
      if (atBottom) {
        const last = elements.at(-1);
        if (last) {
          setActiveId(last.id);
        }
        return;
      }

      const threshold = getActiveHeadingThreshold();
      let current = elements[0]?.id ?? "";
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= threshold) {
          current = element.id;
        }
      }
      if (current) {
        setActiveId(current);
      }
    };

    const schedulePick = () => {
      if (rafId === 0) {
        rafId = requestAnimationFrame(pickActive);
      }
    };

    pickActive();
    window.addEventListener("scroll", schedulePick, { passive: true });
    window.addEventListener("resize", schedulePick, { passive: true });

    return () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", schedulePick);
      window.removeEventListener("resize", schedulePick);
    };
  }, [headings]);

  return (
    <ol className="toc-list">
      {headings.map((heading) => {
        const isActive = activeId === heading.id;

        return (
          <li className={cn(heading.level === 3 && "pl-4")} key={heading.id}>
            <a
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "toc-link ui-meta-link items-start gap-2.5 leading-snug",
                heading.level === 2
                  ? "tone-heading text-sm font-medium"
                  : "tone-muted text-xs",
                isActive && "toc-link--active"
              )}
              href={`#${heading.id}`}
              onClick={(event) => {
                event.preventDefault();
                setActiveId(heading.id);
                window.history.replaceState(null, "", `#${heading.id}`);
                if (closeParentDisclosure) {
                  const disclosure = event.currentTarget.closest("details");
                  disclosure?.removeAttribute("open");
                  // Force layout collapse and land cleanly on the heading in
                  // one frame without multi-second smooth-scroll lag on mobile.
                  requestAnimationFrame(() => {
                    scrollToHeading(heading.id);
                  });
                } else {
                  scrollToHeading(heading.id);
                }
              }}
            >
              {heading.level === 2 ? (
                <Lozenge
                  className={cn(
                    "mt-1.5",
                    isActive ? "ornament-gilt" : "ornament-ink"
                  )}
                  size={6}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-2 inline-block h-0.5 w-2 shrink-0 bg-current",
                    isActive ? "ornament-gilt" : "ornament-ink"
                  )}
                />
              )}
              <span className="min-w-0 break-words">{heading.text}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
