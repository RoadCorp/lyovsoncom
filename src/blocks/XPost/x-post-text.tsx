import type { getXPost } from "./x-post";

type XPost = NonNullable<Awaited<ReturnType<typeof getXPost>>>;

/** A post's text with its line breaks and links, for the site and the editor. */
export function XPostText({
  linkClassName,
  post,
}: {
  linkClassName?: string;
  post: XPost;
}) {
  return (
    <p className="m-0 whitespace-pre-line" dir={post.dir} lang={post.lang}>
      {post.parts.map(({ href, text }, index) =>
        href ? (
          <a
            className={linkClassName}
            href={href}
            // biome-ignore lint/suspicious/noArrayIndexKey: a post's parts never reorder.
            key={index}
            rel="noopener"
            target="_blank"
          >
            {text}
          </a>
        ) : (
          text
        )
      )}
    </p>
  );
}
