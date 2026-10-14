/**
 * Real content-change dates of the indexable pages (ISO dates), used as `lastmod` in the sitemap.
 * Search engines ignore a lastmod that changes on every deploy, so update the entry of a page when its content
 * really changes.
 */
export const PAGE_MODIFIED = {
  home: "2026-10-14",
  examples: "2026-10-14",
} as const;
