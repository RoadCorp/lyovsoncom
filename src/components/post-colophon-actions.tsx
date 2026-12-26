"use client";

import { Check, Link2, Mail, Rss, Share2 } from "lucide-react";
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { LinkedInIcon } from "@/components/linked-in-icon";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { subscribeRoute } from "@/utilities/routes";
import { XIcon } from "@/utilities/social-icons";

const COPIED_RESET_MS = 2000;

/**
 * Plain share-intent links: no third-party scripts, nothing loaded until a
 * reader chooses one.
 */
function shareLinks(url: string, title: string) {
  const encodedUrl = encodeURIComponent(url);
  return [
    {
      href: `https://x.com/intent/post?url=${encodedUrl}&text=${encodeURIComponent(title)}`,
      icon: "x",
      label: "Share on X",
    },
    {
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: "linkedin",
      label: "LinkedIn",
    },
    {
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodedUrl}`,
      icon: "email",
      label: "Email",
    },
  ] as const;
}

const ACTION_CLASS =
  "ui-meta-link inline-flex min-h-6 cursor-pointer items-center gap-1.5 px-1.5 py-0.5";
const ICON_CLASS = "h-3.5 w-3.5";
// The row fits one line, system sheet included, from a 46rem column. Narrower,
// it wraps, and a lozenge would be left hanging at a line's end, so the
// actions stand apart on space alone and Subscribe takes its own line.
const SEPARATOR_CLASS = "ornament-gilt @max-[46rem]:hidden";

function ShareIcon({ icon }: { icon: "email" | "linkedin" | "x" }) {
  if (icon === "x") {
    return <XIcon className={ICON_CLASS} size={14} />;
  }
  if (icon === "linkedin") {
    return <LinkedInIcon aria-hidden="true" className={ICON_CLASS} size={14} />;
  }
  return <Mail aria-hidden="true" className={ICON_CLASS} />;
}

const subscribeToNothing = () => () => undefined;

/** Whether the system share sheet exists (phones, mostly); false on the server. */
function useCanShare() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => typeof navigator.share === "function",
    () => false
  );
}

/**
 * The end of an article: copy the link, share it on X, LinkedIn or by email,
 * or through the system sheet where there is one, and a quiet way to
 * subscribe.
 */
export function PostColophonActions({
  className,
  title,
  url,
}: {
  className?: string;
  title: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canShare = useCanShare();

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, COPIED_RESET_MS);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // Dismissing the sheet rejects; there is nothing to do.
    }
  };

  return (
    <div
      className={cn(
        "post-colophon-actions type-eyebrow mt-3 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-2 print:hidden",
        className
      )}
    >
      {/* From the line's start, so the sheet's button, which only the browser
          can add, takes the free end and moves nothing. */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 @max-[46rem]:basis-full @max-[46rem]:gap-x-5">
        <button className={ACTION_CLASS} onClick={handleCopy} type="button">
          {copied ? (
            <Check aria-hidden="true" className={ICON_CLASS} />
          ) : (
            <Link2 aria-hidden="true" className={ICON_CLASS} />
          )}
          <span>{copied ? "Link copied" : "Copy link"}</span>
        </button>
        <span aria-live="polite" className="sr-only">
          {copied ? "Post link copied to clipboard." : ""}
        </span>

        {shareLinks(url, title).map((link) => (
          <Fragment key={link.icon}>
            <Lozenge className={SEPARATOR_CLASS} size={6} />
            <a
              className={ACTION_CLASS}
              href={link.href}
              rel="noopener noreferrer"
              {...(link.icon === "email" ? {} : { target: "_blank" })}
            >
              <ShareIcon icon={link.icon} />
              <span>{link.label}</span>
              {link.icon === "email" ? null : (
                <span className="sr-only">(opens in a new tab)</span>
              )}
            </a>
          </Fragment>
        ))}

        {canShare ? (
          <>
            <Lozenge className={SEPARATOR_CLASS} size={6} />
            <button
              className={ACTION_CLASS}
              onClick={handleShare}
              type="button"
            >
              <Share2 aria-hidden="true" className={ICON_CLASS} />
              <span>Share…</span>
            </button>
          </>
        ) : null}
      </div>

      <a className={ACTION_CLASS} href={subscribeRoute()}>
        <Rss aria-hidden="true" className="h-3 w-3" />
        <span>Subscribe</span>
      </a>
    </div>
  );
}
