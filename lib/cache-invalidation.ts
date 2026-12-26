import { revalidateTag } from "next/cache";

/**
 * Immediately expires cached public course catalog and optional course detail tags
 * from Route Handlers after Admin mutations.
 */
export function invalidateCourseCatalogCache(slug?: string | null) {
  try {
    revalidateTag("courses", { expire: 0 });
    if (slug && slug.trim().length > 0) {
      revalidateTag(`course:${slug.trim()}`, { expire: 0 });
    }
  } catch {
    // Safe no-op outside Next.js request context (e.g. unit tests)
  }
}
