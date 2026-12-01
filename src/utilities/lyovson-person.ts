import type { Lyovson, Media } from "@/payload-types";
import { absoluteUrl } from "./routes";
import { getKnownAuthor, getKnownLyovsonContactEmail } from "./site-config";

type PersonRecord =
  | Pick<Lyovson, "avatar" | "name" | "quote" | "socialLinks" | "username">
  | null
  | undefined;

function getLyovsonAvatarUrl(person: PersonRecord) {
  const avatar =
    person?.avatar && typeof person.avatar === "object"
      ? (person.avatar as Media)
      : null;

  return avatar?.url ? absoluteUrl(avatar.url) : undefined;
}

export function getLyovsonSameAs(person: PersonRecord) {
  const links =
    person?.socialLinks
      ?.map((link) => link.url)
      .filter((url): url is string => Boolean(url)) ?? [];

  if (links.length > 0) {
    return links;
  }

  const knownAuthor = person?.username ? getKnownAuthor(person.username) : null;

  return knownAuthor ? [...knownAuthor.sameAs] : undefined;
}

export function getLyovsonDisplayName(
  person: PersonRecord,
  fallbackName?: string | null
) {
  const knownAuthor = person?.username ? getKnownAuthor(person.username) : null;

  return knownAuthor?.name || person?.name || fallbackName || "Lyovson";
}

export function getLyovsonPersonInput(person: PersonRecord) {
  const username = person?.username || null;

  if (!username) {
    return null;
  }

  return {
    name: getLyovsonDisplayName(person, username),
    username,
    email: getKnownLyovsonContactEmail(username),
    avatarUrl: getLyovsonAvatarUrl(person),
    bio: person?.quote || undefined,
    sameAs: getLyovsonSameAs(person),
  };
}

const WHITESPACE_RE = /\s+/u;

/**
 * The given name alone, for places that sit beside the family name already.
 * Taking the first word works for both spellings of the surname (Lyovson,
 * Lyóvson) and for any accent encoding.
 */
export function getLyovsonFirstName(name?: string | null) {
  return name?.trim().split(WHITESPACE_RE)[0] ?? "";
}

/**
 * A person's own voice, set on their profile card's name and intro and on
 * their bio, never on the listings in their section (cards.css, prose.css):
 * serif is Newsreader italic, a signature, since upright Newsreader is the
 * house's own title face; mono is Plex Mono. The house sans is no voice of
 * its own, so it adds no class.
 */
export function getLyovsonVoiceClass(font?: Lyovson["font"]) {
  if (font === "mono") {
    return "voice-mono";
  }
  return font === "serif" ? "voice-serif" : undefined;
}
