import { DEFAULT_EVENT_POSTER } from '@/constants/media';
import { isLikelyDirectImageUrl } from './getEventImageSrc';

const SITE_ORIGIN = 'https://app.alpinegrooveguide.com';
const POSTER_ORIGIN = 'https://alpinegg-posters.s3.us-east-2.amazonaws.com';
const LEGACY_VENUE_ORIGIN = 'https://s3.amazonaws.com';
const LEGACY_VENUE_PATH = '/files.venuepilot.com/attachments/';
const LEGACY_DEFAULTS = new Set(['/alpine_groove_guide_favicon.png', '/images/event-placeholder.png']);

/** Restrict browser-direct images to the site's own assets and known poster stores. */
export function getDisplayPosterSrc(value?: string | null): string {
  const src = value?.trim() || '';
  if (!isLikelyDirectImageUrl(src) || src.startsWith('//') || src.includes('\\')) return DEFAULT_EVENT_POSTER;

  const parsed = new URL(src, SITE_ORIGIN);
  if (parsed.username || parsed.password) return DEFAULT_EVENT_POSTER;

  if (parsed.origin === SITE_ORIGIN) {
    if (parsed.pathname.startsWith('//') || LEGACY_DEFAULTS.has(parsed.pathname)) return DEFAULT_EVENT_POSTER;
    return `${parsed.pathname}${parsed.search}`;
  }
  if (parsed.origin === POSTER_ORIGIN) return src;
  if (parsed.origin === LEGACY_VENUE_ORIGIN && parsed.pathname.startsWith(LEGACY_VENUE_PATH)) return src;
  return DEFAULT_EVENT_POSTER;
}
