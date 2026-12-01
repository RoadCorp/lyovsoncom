import { Code2 } from "lucide-react";
import { RubricJewel } from "@/components/topic-tag";
import { cn } from "@/lib/utils";
import type { TechInfo } from "@/utilities/tech-stack";
import { getTechInfo } from "@/utilities/tech-stack";

function TechIcon({ size, tech }: { size: "lg" | "sm"; tech: TechInfo }) {
  const iconClassName =
    size === "lg" ? "h-4 w-4 shrink-0" : "h-3.5 w-3.5 shrink-0";
  if (!tech.icon) {
    return <Code2 aria-hidden="true" className={iconClassName} />;
  }
  return (
    <svg
      aria-hidden="true"
      className={iconClassName}
      fill="currentColor"
      role="img"
      viewBox="0 0 24 24"
    >
      <path d={tech.icon.path} />
    </svg>
  );
}

/**
 * A stack entry as a rubric tag: the tool's mark, in its brand hue cut to
 * the palette's jewel tone, in place of a topic's diamond. `linked` makes
 * it a link to the tool's site.
 */
export function TechTag({
  className,
  linked = false,
  name,
  size = "sm",
}: {
  className?: string;
  linked?: boolean;
  name: string;
  /** `lg` fills a stack card's grid; `sm` matches a lead's topics. */
  size?: "lg" | "sm";
}) {
  const tech = getTechInfo(name);
  const tag = (
    <span
      className={cn(
        "rubric-tag",
        size === "lg" && "rubric-tag--lg w-full justify-start gap-2 text-left",
        className
      )}
    >
      {/* A monochrome brand's mark stays in the label's ink. */}
      {tech.color ? (
        <RubricJewel color={tech.color}>
          <TechIcon size={size} tech={tech} />
        </RubricJewel>
      ) : (
        <TechIcon size={size} tech={tech} />
      )}
      <span>{size === "sm" ? (tech.shortName ?? tech.name) : tech.name}</span>
    </span>
  );

  if (!(linked && tech.url)) {
    return tag;
  }

  return (
    <a
      aria-label={`${tech.name} website (opens in a new tab)`}
      className={cn("ui-interactive rubric-tag-link", size === "lg" && "block")}
      href={tech.url}
      rel="noopener"
      target="_blank"
    >
      {tag}
    </a>
  );
}
