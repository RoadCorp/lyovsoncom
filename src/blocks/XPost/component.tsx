import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { EmbeddedTweet, TweetNotFound } from "react-tweet";
import type { Tweet } from "react-tweet/api";
import { fetchTweet } from "react-tweet/api";
import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import type { XPostBlock as XPostBlockType } from "@/payload-types";
import {
  captionWithText,
  extractLexicalText,
} from "@/utilities/extract-lexical-text";

type TweetLike = Tweet | NonNullable<Tweet["quoted_tweet"]>;
type TweetWithQuotedTweet = Tweet & {
  quoted_tweet: NonNullable<Tweet["quoted_tweet"]>;
};

function getEntityArray<T>(value: T[] | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function getDisplayTextRange(tweet: TweetLike): [number, number] {
  if (Array.isArray(tweet.display_text_range)) {
    return [tweet.display_text_range[0], tweet.display_text_range[1]];
  }

  return [0, Array.from(tweet.text).length];
}

function hasQuotedTweet(tweet: TweetLike): tweet is TweetWithQuotedTweet {
  return "quoted_tweet" in tweet && Boolean(tweet.quoted_tweet);
}

export function normalizeTweetForEmbed<T extends TweetLike>(tweet: T): T {
  const normalizedTweet = {
    ...tweet,
    display_text_range: getDisplayTextRange(tweet),
    entities: {
      hashtags: getEntityArray(tweet.entities?.hashtags),
      media: Array.isArray(tweet.entities?.media)
        ? tweet.entities.media
        : undefined,
      symbols: getEntityArray(tweet.entities?.symbols),
      urls: getEntityArray(tweet.entities?.urls),
      user_mentions: getEntityArray(tweet.entities?.user_mentions),
    },
  };

  return {
    ...normalizedTweet,
    quoted_tweet: hasQuotedTweet(tweet)
      ? normalizeTweetForEmbed(tweet.quoted_tweet)
      : undefined,
  } as T;
}

/**
 * Fetches a post from X's syndication API, cached for a day. Errors aren't
 * cached, so a failed fetch retries on the next render.
 */
export async function getTweet(postId: string) {
  "use cache";
  cacheLife("days");

  const { data } = await fetchTweet(postId);
  return data;
}

/** Renders the post as static HTML with react-tweet, so no X script loads. */
async function XPostContent({ postId, ...block }: XPostBlockType) {
  if (!postId) {
    return null;
  }

  const caption = captionWithText(block.caption);

  const contentPaddingClassName = caption ? "p-3" : "px-4 pt-4 pb-0";
  const tweet = await getTweet(postId).catch(() => undefined);
  const normalizedTweet = tweet ? normalizeTweetForEmbed(tweet) : null;

  const postUrl = `https://x.com/i/status/${postId}`;
  const printTitle =
    (caption ? extractLexicalText(caption).trim() : "") ||
    (normalizedTweet?.user?.screen_name
      ? `Post by @${normalizedTweet.user.screen_name}`
      : "Post on X");

  return (
    <figure className="surface-block content-block flex flex-col overflow-hidden">
      <div
        className={cn(
          "embed-screen flex justify-center",
          contentPaddingClassName
        )}
      >
        <div className="xpost-embed w-full max-w-lg">
          {normalizedTweet ? (
            <EmbeddedTweet tweet={normalizedTweet} />
          ) : (
            <TweetNotFound />
          )}
        </div>
      </div>

      {caption && (
        <figcaption
          className="embed-screen surface-caption sm:px-5 sm:py-3"
          dir="auto"
        >
          <RichText
            className="surface-caption-text"
            content={caption}
            enableGutter={false}
            enableProse={false}
          />
        </figcaption>
      )}

      <div className="embed-print">
        <span className="embed-print-label">Post on X</span>
        <span className="embed-print-title">{printTitle}</span>
        <a className="embed-print-url" href={postUrl}>
          {postUrl}
        </a>
      </div>
    </figure>
  );
}

export function XPostBlock(props: XPostBlockType) {
  if (!props.postId) {
    return null;
  }
  return (
    <Suspense
      fallback={
        <div className="surface-block content-block p-6">
          <p className="tone-muted text-sm" role="status">
            Loading X post…
          </p>
          <a
            className="content-link text-sm"
            href={`https://x.com/i/status/${props.postId}`}
            rel="noopener"
            target="_blank"
          >
            View on X
          </a>
        </div>
      }
    >
      <XPostContent {...props} />
    </Suspense>
  );
}
