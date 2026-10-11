import { EXPOSE_GUIDE } from "./guides/expose-erstellen";

/**
 * Real content-change dates of the indexable pages (ISO dates), used as `lastmod` in the sitemap.
 * Search engines ignore a lastmod that changes on every deploy, so update the entry of a page when its content
 * really changes (the guide reads its date from the guide file).
 */
export const PAGE_MODIFIED = {
  home: "2026-10-11",
  examples: "2026-10-11",
  guide: EXPOSE_GUIDE.dateModified,
} as const;
