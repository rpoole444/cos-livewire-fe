import { slugify } from './slugify';

export type ProfileType = 'artist' | 'venue' | 'promoter';
export type SignupQuery = Record<string, string | string[] | undefined>;
const validTypes: ProfileType[] = ['artist', 'venue', 'promoter'];
const reservedSlugs = new Set(['public-list', 'pending', 'mine', 'admin', 'trial', 'profile-claims', 'user']);

export function profileSlug(value: string): string {
  return slugify(value.trim());
}

export function isValidProfileSlug(value: string): boolean {
  return value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && !reservedSlugs.has(value);
}

export function signupType(query: SignupQuery, fallback: ProfileType): ProfileType {
  const candidate = query.type || query.profile_type;
  return validTypes.includes(candidate as ProfileType) ? candidate as ProfileType : fallback;
}

/** Only an actual local event detail URL can resume an event-claim journey. */
export function eventClaimReturn(value: unknown): string {
  return typeof value === 'string' && /^\/eventRouter\/[a-zA-Z0-9_-]+(?:#claim-listing)?$/.test(value)
    ? value
    : '';
}

export function claimTargetSlug(query: SignupQuery): string {
  return typeof query.slug === 'string' && isValidProfileSlug(query.slug) &&
    (query.source === 'shell-venue' || query.source === 'profile-claim')
    ? query.slug
    : '';
}

/** Preserve known prefills and the original event claim, never arbitrary redirect targets. */
export function signupResumePath(query: SignupQuery, fallback: ProfileType): string {
  const params = new URLSearchParams({ type: signupType(query, fallback) });
  const displayName = query.displayName || query.display_name;
  if (typeof displayName === 'string') params.set('displayName', displayName);
  if (typeof query.slug === 'string' && isValidProfileSlug(query.slug)) params.set('slug', query.slug);
  if (typeof query.source === 'string' && ['shell-venue', 'profile-claim', 'event-claim'].includes(query.source)) {
    params.set('source', query.source);
  }
  const redirect = eventClaimReturn(query.redirect);
  if (redirect) params.set('redirect', redirect);
  return `/artist-signup?${params.toString()}`;
}

export function signupAfterCreate(query: SignupQuery): string {
  const redirect = eventClaimReturn(query.redirect);
  return redirect
    ? `${redirect.split('#')[0]}#claim-listing`
    : '/UserProfile?submitted=true';
}
