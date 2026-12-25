import { cacheLife } from "next/cache";
import { formatShortDate } from "@/utilities/date";

interface OEmbedResponse {
  author_name: string;
  author_url: string;
  html: string;
  url: string;
}

interface XPost {
  /** Reading direction and language, as X marks them. */
  dir?: string;
  handle: string;
  lang?: string;
  name: string;
  /** The text in order; line breaks are "\n", and links carry an href. */
  parts: { href?: string; text: string }[];
  postedAt: string | null;
  url: string;
}

const TEXT = /<p(?<attributes>[^>]*)>(?<html>.*?)<\/p>/su;
const DIRECTION = /\bdir="(?<value>ltr|rtl)"/u;
const LANGUAGE = /\blang="(?<value>[\w-]+)"/u;
const DATE = /<a [^>]*>(?<value>[^<]*)<\/a>\s*<\/blockquote>/u;
const LINK = /<a [^>]*?href="(?<href>https:[^"]*)"[^>]*>(?<label>.*?)<\/a>/gsu;
const LINE_BREAK = /<br\s*\/?>/gu;
const TAG = /<[^>]*>/gu;
const ENTITY = /&(?:#(?<code>\d+)|(?<name>amp|lt|gt|quot|apos|nbsp));/gu;
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

function toText(html: string) {
  return html
    .replace(LINE_BREAK, "\n")
    .replace(TAG, "")
    .replace(ENTITY, (_match, code: string | undefined, name: string) =>
      code ? String.fromCodePoint(Number(code)) : NAMED_ENTITIES[name]
    );
}

function toParts(html: string) {
  const parts: XPost["parts"] = [];
  let end = 0;
  for (const match of html.matchAll(LINK)) {
    parts.push({ text: toText(html.slice(end, match.index)) });
    parts.push({
      href: toText(match.groups?.href ?? ""),
      text: toText(match.groups?.label ?? ""),
    });
    end = match.index + match[0].length;
  }
  parts.push({ text: toText(html.slice(end)) });
  return parts.filter(({ text }) => text);
}

/** Reads X's embed markup into plain data, so none of its HTML is rendered. */
export function parseOEmbed({
  author_name: name,
  author_url: authorUrl,
  html,
  url,
}: OEmbedResponse): XPost {
  const { attributes = "", html: text = "" } = html.match(TEXT)?.groups ?? {};
  const date = html.match(DATE)?.groups?.value;

  return {
    dir: attributes.match(DIRECTION)?.groups?.value,
    handle: new URL(authorUrl).pathname.slice(1),
    lang: attributes.match(LANGUAGE)?.groups?.value,
    name,
    parts: toParts(text),
    postedAt: date ? formatShortDate(`${date} UTC`) : null,
    url,
  };
}

async function fetchXPost(postId: string): Promise<XPost | null> {
  const query = new URLSearchParams({
    dnt: "1",
    omit_script: "1",
    url: `https://x.com/i/status/${postId}`,
  });
  const response = await fetch(`https://publish.x.com/oembed?${query}`);
  return response.ok ? parseOEmbed(await response.json()) : null;
}

/**
 * A post from X's public oEmbed endpoint, or null when X has no such post or
 * can't be reached. A found post is kept for good, since posts don't change;
 * a miss is asked for again after a day.
 */
export async function getXPost(postId: string) {
  "use cache";
  const post = await fetchXPost(postId).catch(() => null);
  if (post) {
    cacheLife("max");
  } else {
    cacheLife("days");
  }
  return post;
}
