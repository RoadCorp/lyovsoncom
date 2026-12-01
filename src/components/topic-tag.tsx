import type { CSSProperties, ReactNode } from "react";
import { AppLink } from "@/components/app-link";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { topicRoute } from "@/utilities/routes";

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu;

/**
 * The jewel before a rubric tag's label: a small woodcut diamond, the one
 * place a topic's or a tool's own colour shows. Only the colour's hue is
 * kept, cut at the palette's jewel lightness and chroma (`.rubric-jewel`),
 * so any colour an editor picks sits in the palette. Without a colour the
 * jewel is gilt. Decorative.
 */
export function RubricJewel({
  children,
  color,
}: {
  /** A mark of its own, such as a tool's logo, in place of the diamond. */
  children?: ReactNode;
  color?: string | null;
}) {
  const tinted = Boolean(color && HEX_COLOR.test(color));
  return (
    <span
      aria-hidden="true"
      className="rubric-jewel"
      data-mark={children ? "" : undefined}
      data-tinted={tinted ? "" : undefined}
      style={tinted ? ({ "--topic": color } as CSSProperties) : undefined}
    >
      {children ?? <Lozenge size={6} />}
    </span>
  );
}

interface TopicTagProps {
  children: ReactNode;
  className?: string;
  /** The topic's CMS colour, shown only on the jewel. */
  color?: string | null;
  /** The "+N" overflow tag is a plain rubric, with no jewel. */
  jewel?: boolean;
}

/**
 * A topic set as a rubric: small capitals in a hairline frame, ink by day
 * and gilt by night, led by its jewel.
 */
function TopicTag({ children, className, color, jewel = true }: TopicTagProps) {
  return (
    <span className={cn("rubric-tag", className)}>
      {jewel ? <RubricJewel color={color} /> : null}
      {children}
    </span>
  );
}

interface TopicLinkData {
  color?: string | null;
  id: number | string;
  name?: string | null;
  slug?: string | null;
}

interface TopicTagListProps {
  /** Used in link labels: "View posts about …". */
  itemLabel: "posts";
  /** Tags shown before the rest fold into "+N". */
  max?: number;
  topics: TopicLinkData[];
}

const DEFAULT_MAX_TOPICS = 3;

/** A row of topic tags, as a hero's or a lead's footer sets them. */
export function TopicTagList({
  itemLabel,
  max = DEFAULT_MAX_TOPICS,
  topics,
}: TopicTagListProps) {
  const linkable = topics.filter(
    (topic): topic is TopicLinkData & { slug: string } => Boolean(topic.slug)
  );
  // Leave room for the "+N" tag instead of clipping the last topic.
  const visible = linkable.length > max ? linkable.slice(0, max - 1) : linkable;
  const hiddenCount = linkable.length - visible.length;

  return (
    <>
      {visible.map((topic) => (
        <AppLink
          aria-label={`View ${itemLabel} about ${topic.name}`}
          className="rubric-tag-link shrink-0"
          href={topicRoute(topic.slug)}
          key={topic.id}
          prefetch={false}
        >
          <TopicTag color={topic.color}>{topic.name}</TopicTag>
        </AppLink>
      ))}
      {hiddenCount > 0 ? (
        <TopicTag jewel={false}>
          <span aria-hidden="true">+{hiddenCount}</span>
          <span className="sr-only">
            Also about{" "}
            {linkable
              .slice(visible.length)
              .map((topic) => topic.name)
              .join(", ")}
          </span>
        </TopicTag>
      ) : null}
    </>
  );
}
