import { BlockPreview } from "@/components/admin/block-preview";
import { BlockPreviewCaption } from "@/components/admin/block-preview-caption";
import type { XPostBlock } from "@/payload-types";
import { getXPost } from "./x-post";
import { XPostText } from "./x-post-text";

export async function XPostPreview({
  siblingData,
}: {
  siblingData?: Partial<XPostBlock>;
}) {
  const postId = siblingData?.postId;
  const post = postId ? await getXPost(postId) : null;

  let body = <p className="block-preview__empty">Add an X post ID.</p>;
  if (post) {
    body = (
      <blockquote className="block-preview__quote">
        <div className="block-preview__post">
          <XPostText post={post} />
        </div>
        <footer>
          {post.name} @{post.handle}
          {post.postedAt && ` · ${post.postedAt}`}
        </footer>
      </blockquote>
    );
  } else if (postId) {
    body = (
      <p className="block-preview__empty">
        X has no public post with this ID, or can’t be reached.
      </p>
    );
  }

  return (
    <BlockPreview>
      {body}
      <BlockPreviewCaption content={siblingData?.caption} />
    </BlockPreview>
  );
}
