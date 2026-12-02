"use client";

import { AlertCircle, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";

const STATUS_RESET_MS = 2500;

type CopyStatus = "idle" | "copied" | "failed";

function copyWithTextareaFallback(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function getCopyLabel(status: CopyStatus) {
  if (status === "copied") {
    return "Copied";
  }
  if (status === "failed") {
    return "Copy unavailable";
  }
  return "Copy address";
}

function getCopyAnnouncement(status: CopyStatus, email: string) {
  if (status === "copied") {
    return `${email} copied to clipboard.`;
  }
  if (status === "failed") {
    return `Unable to copy automatically. Select ${email} directly.`;
  }
  return "";
}

function CopyStatusIcon({ status }: { status: CopyStatus }) {
  if (status === "copied") {
    return <Check aria-hidden="true" className="h-4 w-4" />;
  }
  if (status === "failed") {
    return <AlertCircle aria-hidden="true" className="h-4 w-4" />;
  }
  return <Copy aria-hidden="true" className="h-4 w-4" />;
}

export function CopyEmailButton({
  className,
  email,
}: {
  className?: string;
  email: string;
}) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = (nextStatus: Exclude<CopyStatus, "idle">) => {
    setStatus(nextStatus);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setStatus("idle");
    }, STATUS_RESET_MS);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      scheduleReset("copied");
      return;
    } catch {
      // Fall back to execCommand when Clipboard API is unavailable or denied.
    }

    const fallbackOk = copyWithTextareaFallback(email);
    buttonRef.current?.focus({ preventScroll: true });
    scheduleReset(fallbackOk ? "copied" : "failed");
  };

  return (
    <>
      <button
        className={buttonVariants({
          variant: "raised",
          size: "pill",
          className,
        })}
        onClick={handleCopy}
        ref={buttonRef}
        type="button"
      >
        <CopyStatusIcon status={status} />
        <span>{getCopyLabel(status)}</span>
      </button>
      <span aria-live="polite" className="sr-only">
        {getCopyAnnouncement(status, email)}
      </span>
    </>
  );
}
