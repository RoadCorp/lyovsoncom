import type { CSSProperties, ReactNode } from "react";
import { AppLink } from "@/components/app-link";
import { cn } from "@/lib/utils";
import { topicRoute } from "@/utilities/routes";

interface TopicPillProps {
  children: ReactNode;
  className?: string;
  /** The topic's CMS colour; only its hue is used (see .topic-pill). */
  color?: string | null;
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu;

export function TopicPill({ children, className, color }: TopicPillProps) {
  return (
    <span
      className={cn(
        "surface-chip topic-pill tone-heading flex w-full items-center justify-center",
        className
      )}
      style={
        color && HEX_COLOR.test(color)
          ? ({ "--topic": color } as CSSProperties)
          : undefined
      }
    >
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

interface TopicPillListProps {
  /** Used in link labels: "View posts about …". */
  itemLabel: "posts";
  /** Pills shown before the rest fold into "+N". */
  max?: number;
  topics: TopicLinkData[];
}

const DEFAULT_MAX_TOPICS = 3;

/** A row of topic pills, as a hero's byline sets them. */
export function TopicPillList({
  itemLabel,
  max = DEFAULT_MAX_TOPICS,
  topics,
}: TopicPillListProps) {
  const linkable = topics.filter(
    (topic): topic is TopicLinkData & { slug: string } => Boolean(topic.slug)
  );
  // Leave room for the "+N" pill instead of clipping the last topic.
  const visible = linkable.length > max ? linkable.slice(0, max - 1) : linkable;
  const hiddenCount = linkable.length - visible.length;

  return (
    <>
      {visible.map((topic) => (
        <AppLink
          aria-label={`View ${itemLabel} about ${topic.name}`}
          className="shrink-0 rounded-full"
          href={topicRoute(topic.slug)}
          key={topic.id}
          prefetch={false}
        >
          <TopicPill className="w-auto" color={topic.color}>
            {topic.name}
          </TopicPill>
        </AppLink>
      ))}
      {hiddenCount > 0 ? (
        <TopicPill className="w-auto">
          <span aria-hidden="true">+{hiddenCount}</span>
          <span className="sr-only">
            Also about{" "}
            {linkable
              .slice(visible.length)
              .map((topic) => topic.name)
              .join(", ")}
          </span>
        </TopicPill>
      ) : null}
    </>
  );
}
