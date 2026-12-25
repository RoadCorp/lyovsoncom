import { Suspense } from "react";
import RichText from "@/components/RichText";
import type { XPostBlock as XPostBlockType } from "@/payload-types";
import {
  captionWithText,
  extractLexicalText,
} from "@/utilities/extract-lexical-text";
import { XIcon } from "@/utilities/social-icons";
import { getXPost } from "./x-post";
import { XPostText } from "./x-post-text";

function XPostFallback({
  message,
  postUrl,
}: {
  message: string;
  postUrl: string;
}) {
  return (
    <>
      <p className="tone-muted text-sm" role="status">
        {message}
      </p>
      <a
        className="content-link text-sm"
        href={postUrl}
        rel="noopener"
        target="_blank"
      >
        View on X
      </a>
    </>
  );
}

/** Renders the post as our own static card, so nothing loads from X. */
async function XPostContent({
  caption: storedCaption,
  postId,
  postUrl,
}: XPostBlockType & { postUrl: string }) {
  const caption = captionWithText(storedCaption);
  const post = await getXPost(postId);
  const printTitle =
    (caption ? extractLexicalText(caption).trim() : "") ||
    (post ? `Post by @${post.handle}` : "Post on X");

  return (
    <figure className="surface-block content-block flex flex-col overflow-hidden">
      <div className="embed-screen p-4 sm:p-5">
        {post ? (
          <>
            <header className="flex items-center justify-between gap-4">
              <p className="min-w-0 [overflow-wrap:anywhere]">
                <span className="tone-heading font-semibold">{post.name}</span>{" "}
                <span className="tone-muted font-sans text-sm">
                  @{post.handle}
                </span>
              </p>
              <XIcon className="tone-muted shrink-0" size={16} />
            </header>
            <blockquote className="tone-body mx-0 mt-3 mb-4 text-base leading-relaxed [overflow-wrap:anywhere]">
              <XPostText linkClassName="content-link" post={post} />
            </blockquote>
            <p className="tone-muted flex flex-wrap gap-x-2 font-sans text-sm">
              {post.postedAt && (
                <>
                  <span>{post.postedAt}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <a
                className="content-link"
                href={post.url}
                rel="noopener"
                target="_blank"
              >
                View on X
              </a>
            </p>
          </>
        ) : (
          <XPostFallback
            message="This post can’t be shown here."
            postUrl={postUrl}
          />
        )}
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
  const postUrl = `https://x.com/i/status/${props.postId}`;

  return (
    <Suspense
      fallback={
        <div className="surface-block content-block p-4 sm:p-5">
          <XPostFallback message="Loading X post…" postUrl={postUrl} />
        </div>
      }
    >
      <XPostContent {...props} postUrl={postUrl} />
    </Suspense>
  );
}
