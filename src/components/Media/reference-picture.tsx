import {
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import type { Reference } from "@/payload-types";
import { formatMatchScore, getMatchCrests } from "@/utilities/match";
import { Media } from ".";
import type { MediaFrame } from "./fit";
import { ImageMedia } from "./ImageMedia";

interface ReferencePictureProps {
  frame: MediaFrame;
  loading?: "lazy" | "eager";
  priority?: boolean;
  reference: Reference | null | undefined;
  /** The picture's `sizes`. */
  size: string;
}

/** A crest is drawn at a third of the plate's width at most. */
const CREST_IMAGE_SIZE = "160px";

/** Placed in turn by the plate's grid, not in a picture's usual one cell. */
const CREST_CLASS_NAME = "match-plate-crest col-start-auto row-start-auto";

/** Whether `ReferencePicture` has something to draw. */
export function hasReferencePicture(reference: Reference | null | undefined) {
  return Boolean(
    (reference?.image && typeof reference.image === "object") ||
      getMatchCrests(reference)
  );
}

/**
 * A match drawn in the site's own type: the two crests with the final score
 * between them ("v" before full time) and what decided it ("4–3 pens")
 * beneath. It names the teams and the score, so a card that carries it
 * needn't repeat them.
 */
function MatchPlate({
  crests: { away, home },
  priority,
  reference,
}: {
  crests: NonNullable<ReturnType<typeof getMatchCrests>>;
  priority?: boolean;
  reference: Reference;
}) {
  const score = formatMatchScore(reference);
  const note = score ? reference.scoreNote?.trim() : null;
  const label = score
    ? `${home.title} ${reference.scoreHome}, ${away.title} ${reference.scoreAway}${note ? ` (${note})` : ""}, final`
    : `${home.title} v ${away.title}`;

  return (
    <div aria-label={label} className="media-frame match-plate" role="img">
      <div className="match-plate-field">
        <ImageMedia
          alt=""
          pictureClassName={CREST_CLASS_NAME}
          priority={priority}
          resource={home.crest}
          size={CREST_IMAGE_SIZE}
        />
        <p className="match-plate-score">
          {score ? (
            <>
              <span>{reference.scoreHome}</span>
              <span className="match-plate-dash">–</span>
              <span>{reference.scoreAway}</span>
            </>
          ) : (
            <i>v</i>
          )}
        </p>
        <ImageMedia
          alt=""
          pictureClassName={CREST_CLASS_NAME}
          priority={priority}
          resource={away.crest}
          size={CREST_IMAGE_SIZE}
        />
        {note ? <p className="match-plate-note">{note}</p> : null}
      </div>
    </div>
  );
}

/**
 * A reference's picture in its frame: a match with both crests as a plate,
 * anything else its cover, logo or photograph by the fit rule (`fit.ts`).
 */
export function ReferencePicture({
  frame,
  loading,
  priority,
  reference,
  size,
}: ReferencePictureProps) {
  const crests = getMatchCrests(reference);
  if (reference && crests) {
    return (
      <MatchPlate crests={crests} priority={priority} reference={reference} />
    );
  }
  if (!(reference?.image && typeof reference.image === "object")) {
    return null;
  }
  return (
    <Media
      className="media-frame flex h-full items-center justify-center"
      frame={frame}
      logo={showsLogo(reference.type)}
      resource={reference.image}
      size={size}
      subject={referenceMediaSubject(reference.type)}
      {...(loading ? { loading } : {})}
      {...(priority ? { priority } : {})}
    />
  );
}
