import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
} from "payload";
import type { PublicCollection } from "@/utilities/revalidate-public-content";
import {
  isDraftOnlySave,
  resolveFullDocForRevalidation,
  revalidatePublicContent,
} from "@/utilities/revalidate-public-content";

/** Invalidates a public collection's cached pages when a document changes. */
export const revalidateContentHooks = (collection: PublicCollection) => {
  const afterChange: CollectionAfterChangeHook = ({
    doc,
    previousDoc,
    context,
    req,
    select,
  }) => {
    if (context?.skipRevalidation || req?.context?.draftSave === true) {
      return doc;
    }

    const revalidate = (resolvedDoc: typeof doc) => {
      // Draft saves and autosaves don't change the published page.
      if (!isDraftOnlySave(req, resolvedDoc)) {
        revalidatePublicContent(collection, resolvedDoc, previousDoc);
      }
      return doc;
    };

    if (!select) {
      return revalidate(doc);
    }

    return resolveFullDocForRevalidation({
      collection,
      doc,
      req,
      select,
      trash: true,
    }).then(revalidate);
  };

  const afterDelete: CollectionAfterDeleteHook = ({ doc, context }) => {
    if (!context?.skipRevalidation) {
      revalidatePublicContent(collection, null, doc);
    }
    return doc;
  };

  return { afterChange, afterDelete };
};
