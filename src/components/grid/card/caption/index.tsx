import type { ReactNode } from "react";
import { Fragment } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { cn } from "@/lib/utils";

const WHITESPACE = /\s+/u;

interface GridCardCaptionedProps {
  /** Under the dek: who, then what it is filed under (`CardByline`). */
  byline?: ReactNode;
  className?: string;
  /** One line under the title; the line is left out when there is none. */
  dek?: string | null;
  /** The label line's left: what the item is (Article, Listening, a host). */
  eyebrow: ReactNode;
  /** The picture panel's content, or a `CardInitialPlate`. */
  media: ReactNode;
  /**
   * The card's link: a link with the `card-caption-title` class around
   * an `h2.card-title`.
   */
  title: ReactNode;
  /** The label line's right: the date or the years. */
  when?: ReactNode;
}

/**
 * An archive card set as an entry on a magazine's contents page: the
 * picture across the top two thirds and, beneath it on the card's paper,
 * a label line, the title, a one-line dek and the byline. The title is
 * the card's link; the byline's people and topics are links of their own,
 * each a tab stop, as they go somewhere the title doesn't.
 */
export function GridCardCaptioned({
  byline,
  className,
  dek,
  eyebrow,
  media,
  title,
  when,
}: GridCardCaptionedProps) {
  const trimmedDek = dek?.trim();

  return (
    <GridCard as="article" className={cn("grid-card--captioned", className)}>
      <GridCardSection className="card-caption-media" flush={true}>
        {media}
      </GridCardSection>
      <div className="card-caption">
        <p className="card-caption-label type-eyebrow">
          <span className="card-caption-eyebrow">{eyebrow}</span>
          {when ? <span className="tone-muted shrink-0">{when}</span> : null}
        </p>
        <div className="card-caption-body">
          {title}
          {trimmedDek ? <p className="card-dek">{trimmedDek}</p> : null}
        </div>
        {byline}
      </div>
    </GridCard>
  );
}

/**
 * Text set word by word as atomic boxes, so a line clamp ends on a whole
 * word, never inside one. The spaces stay text, for copying and reading.
 */
export function ClampWords({ text }: { text?: string | null }) {
  return (text?.trim().split(WHITESPACE) ?? []).map((word, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a text's words are static and may repeat.
    <Fragment key={index}>
      {index > 0 ? " " : null}
      <span className="clamp-word">{word}</span>
    </Fragment>
  ));
}

export interface CardBylinePerson {
  /** The given name alone, as a byline sets it. */
  firstName: string;
  href: string;
  id: number | string;
  /** The whole name, for the link's accessible name. */
  name?: string | null;
}

export interface CardBylineItem {
  /** A topic links to its archive; a project's stack is plain text. */
  href?: string;
  key: number | string;
  label: string;
}

/**
 * "by Rafa and Jess ◆ Tech, Programming", or a project's "for RoadCorp ◆
 * Next.js, Payload", on one line. "By" is for a post's authors: an activity
 * names who took part (`byAuthors={false}`), as the work isn't theirs.
 * Whatever doesn't fit wraps out of sight a
 * whole item at a time, never mid-word.
 */
export function CardByline({
  byAuthors = true,
  client,
  items = [],
  people = [],
}: {
  byAuthors?: boolean;
  /** Whom a project was made for, in place of the people. */
  client?: string | null;
  items?: CardBylineItem[];
  people?: CardBylinePerson[];
}) {
  const credited = people.length > 0 || Boolean(client);
  if (!credited && items.length === 0) {
    return null;
  }

  return (
    <p className="card-byline tone-muted text-xs">
      {client ? (
        <span className="card-byline-item">
          for <span className="tone-body font-medium">{client}</span>
        </span>
      ) : null}
      {people.length > 0 ? (
        <span className="card-byline-item">
          {byAuthors ? "by " : null}
          {people.map((person, index) => (
            <span key={person.id}>
              {index > 0 ? " and " : null}
              <AppLink
                aria-label={`View ${person.name || person.firstName}'s profile`}
                className="card-byline-link font-medium"
                href={person.href}
                prefetch={false}
              >
                {person.firstName}
              </AppLink>
            </span>
          ))}
        </span>
      ) : null}
      {credited && items.length > 0 ? (
        <span aria-hidden="true" className="card-byline-sep" />
      ) : null}
      {items.map((item, index) => (
        <span className="card-byline-item" key={item.key}>
          {index > 0 ? (
            <span aria-hidden="true" className="me-1">
              ,
            </span>
          ) : null}
          {item.href ? (
            <AppLink
              className="card-byline-link"
              href={item.href}
              prefetch={false}
            >
              {item.label}
            </AppLink>
          ) : (
            item.label
          )}
        </span>
      ))}
    </p>
  );
}

const INITIAL = /[\p{L}\p{N}]/u;

/**
 * A card's stand-in for a picture: the title's first letter as the
 * essays' woodcut initial, set on the bookplate well. Decorative.
 */
export function CardInitialPlate({ title }: { title?: string | null }) {
  const initial = title?.match(INITIAL)?.[0]?.toLocaleUpperCase() ?? "L";

  return (
    <div
      aria-hidden="true"
      className="media-frame media-fallback card-initial-plate flex h-full w-full items-center justify-center"
    >
      <div className="media-fallback-frame" />
      <span className="woodcut-initial">{initial}</span>
    </div>
  );
}
