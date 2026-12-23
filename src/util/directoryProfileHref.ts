import { isMusicRegionSlug, normalizeRegionFilter } from '@/constants/regions';

type ProfileLink = {
  slug?: string | null;
  display_name?: string | null;
  home_region?: string | null;
};

/** Reject slugs that cannot safely resolve as a single AGG artist route segment.
 * Never reinterpret a malformed database slug as an external URL or pretend a
 * canonical replacement exists. Visitors can still search the live calendar. */
export function directoryProfileHref(profile: ProfileLink): { href: string; valid: boolean } {
  const slug = profile.slug;
  if (slug && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(slug) && !isMusicRegionSlug(slug)) {
    return { href: `/artists/${encodeURIComponent(slug)}`, valid: true };
  }
  const params = new URLSearchParams({
    view: 'all',
    region: normalizeRegionFilter(profile.home_region),
    q: profile.display_name?.trim() || '',
  });
  return { href: `/?${params}`, valid: false };
}
