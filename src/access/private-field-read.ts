import type { FieldAccess } from "payload";
import { isLyovson } from "./is-lyovson";

/**
 * Request-context flag for server routes that have already authorized the
 * caller (admin session or CRON_SECRET) but read with `overrideAccess: false`
 * to keep document-level publication rules.
 */
export const TRUSTED_EMBEDDING_READ = "trustedEmbeddingRead";

/** Embedding and search-text fields: Lyovsons or trusted routes. */
export const embeddingFieldRead: FieldAccess = ({ req }) =>
  isLyovson(req.user) || req.context?.[TRUSTED_EMBEDDING_READ] === true;
