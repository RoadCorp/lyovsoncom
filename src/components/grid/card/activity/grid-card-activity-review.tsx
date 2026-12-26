import { Quote, Star, StarHalf } from "lucide-react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { Lyovson } from "@/payload-types";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
import { lyovsonRoute } from "@/utilities/routes";

interface ActivityReview {
  lyovson: number | Lyovson;
  note?: string | null;
  rating?: number | null;
}

interface GridCardActivityReviewProps {
  className?: string;
  review: ActivityReview;
}

const RATING_MAX = 10;
const STAR_COUNT = 5;
const POINTS_PER_STAR = RATING_MAX / STAR_COUNT;
// A review is set as large as its length lets it sit in the square card;
// past the last step it keeps the reading size and the card grows.
const REVIEW_VOICES = [
  { className: "text-xl", maxChars: 130 },
  { className: "text-lg", maxChars: 280 },
  { className: "text-base", maxChars: Number.POSITIVE_INFINITY },
] as const;

function buildStarKeys(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`);
}

// Ten points on five stars (with halves): two rows of five used to show
// 5/10 as a full first row, which read as five out of five. Stacked at the
// centre of a review with no note, in a line in its signature otherwise.
function renderRating(rating: number, stacked: boolean) {
  const fullStars = Math.floor(rating / POINTS_PER_STAR);
  const halfStars = rating % POINTS_PER_STAR === 0 ? 0 : 1;
  const emptyStars = STAR_COUNT - fullStars - halfStars;

  return (
    <div
      aria-label={`${rating} out of ${RATING_MAX}`}
      className={cn(
        "flex items-center",
        stacked ? "flex-col gap-1.5" : "gap-2.5"
      )}
      role="img"
    >
      <div className="flex items-baseline gap-0.5">
        <span
          className={cn(
            "review-score-value font-serif leading-none font-semibold tabular-nums",
            stacked ? "text-2xl" : "text-lg"
          )}
        >
          {rating}
        </span>
        <span className="tone-muted text-xs">/{RATING_MAX}</span>
      </div>
      {stacked ? (
        <Lozenge className="ornament-gilt mx-auto block" size={6} />
      ) : null}
      <div className="flex items-center justify-center gap-0.5">
        {buildStarKeys("full", fullStars).map((starKey) => (
          <Star
            aria-hidden="true"
            className="review-score-star h-3.5 w-3.5 fill-current"
            key={starKey}
          />
        ))}
        {halfStars ? (
          <span aria-hidden="true" className="relative h-3.5 w-3.5">
            <Star className="review-score-star-empty absolute inset-0 h-3.5 w-3.5 opacity-35" />
            <StarHalf className="review-score-star absolute inset-0 h-3.5 w-3.5 fill-current" />
          </span>
        ) : null}
        {buildStarKeys("empty", emptyStars).map((starKey) => (
          <Star
            aria-hidden="true"
            className="review-score-star-empty h-3.5 w-3.5 opacity-35"
            key={starKey}
          />
        ))}
      </div>
    </div>
  );
}

export function GridCardActivityReview({
  review,
  className,
}: GridCardActivityReviewProps) {
  const lyovson =
    typeof review.lyovson === "object" && review.lyovson !== null
      ? (review.lyovson as Lyovson)
      : null;

  const name = lyovson?.name || "Unknown";
  const firstName = getLyovsonFirstName(name);
  const username = lyovson?.username;
  const note = review.note?.trim() ?? "";
  const hasNote = note.length > 0;
  const rating: number | null =
    typeof review.rating === "number" ? review.rating : null;

  const voice = REVIEW_VOICES.find(({ maxChars }) => note.length <= maxChars);

  // A review is a quotation signed by its reviewer: the note on the well,
  // the signature and the score beneath it on the card's paper.
  return (
    <GridCard
      aria-label={`${firstName}'s review`}
      as="article"
      // Square from g2, taller for a long review, its own height on a phone.
      className={cn(
        "grid-card--review g2:min-h-(--grid-card-1x1) min-h-72",
        className
      )}
      variant="content"
    >
      <GridCardSection
        className={cn(
          "review-note-panel flex h-full flex-col",
          hasNote && "ornament-braid-rail"
        )}
        flush={true}
      >
        {hasNote ? (
          <blockquote className="flex flex-1 flex-col justify-center gap-3 py-6 ps-8 pe-6">
            <Quote
              aria-hidden="true"
              className="review-quote-mark h-5 w-5 shrink-0 rotate-180"
            />
            <p
              className={cn(
                "review-note-copy text-pretty break-words whitespace-pre-line",
                voice?.className
              )}
            >
              {note}
            </p>
          </blockquote>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-6">
            {rating === null ? (
              <p className="review-note-empty text-sm italic">No note</p>
            ) : (
              renderRating(rating, true)
            )}
          </div>
        )}
      </GridCardSection>

      <footer className="review-signature">
        <p className="review-signature-name">
          <span aria-hidden="true">— </span>
          {username ? (
            <AppLink
              className="card-byline-link"
              href={lyovsonRoute(username)}
              prefetch={false}
            >
              {firstName}
            </AppLink>
          ) : (
            firstName
          )}
        </p>
        {hasNote && rating !== null ? renderRating(rating, false) : null}
      </footer>
    </GridCard>
  );
}
