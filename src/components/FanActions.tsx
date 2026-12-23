import { Bookmark, Heart } from 'lucide-react';
import {
  FollowedProfile, SavedShow, normalizeFollow, normalizeShow,
  toggleFollowedProfile, toggleSavedShow, useFanLibrary,
} from '@/util/fanLibrary';

const baseClass = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-foreground transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60';

export function SaveShowButton({ show, compact = false }: { show: SavedShow; compact?: boolean }) {
  const { shows, loaded } = useFanLibrary();
  if (!normalizeShow(show)) return null;
  const saved = shows.some(item => item.id === show.id);
  return (
    <button type="button" disabled={!loaded}
      onClick={event => { event.stopPropagation(); toggleSavedShow(show); }}
      aria-pressed={saved} aria-label={`${saved ? 'Remove saved show' : 'Save show'}: ${show.title}`}
      title={saved ? 'Remove from saved shows' : 'Save on this browser'}
      className={`${baseClass} ${compact ? '!px-0' : ''} ${saved ? 'border-accent text-accent' : ''}`}>
      <Bookmark aria-hidden="true" size={19} fill={saved ? 'currentColor' : 'none'} />
      {!compact && (saved ? 'Saved' : 'Save show')}
    </button>
  );
}

export function FollowProfileButton({ profile }: { profile: FollowedProfile }) {
  const { follows, loaded } = useFanLibrary();
  if (!normalizeFollow(profile)) return null;
  const followed = follows.some(item => item.id === profile.id);
  return (
    <button type="button" disabled={!loaded}
      onClick={() => toggleFollowedProfile(profile)}
      aria-pressed={followed} aria-label={`${followed ? 'Unfollow' : 'Follow'} ${profile.name}`}
      title={followed ? 'Remove from followed profiles' : 'Follow on this browser'}
      className={`${baseClass} ${followed ? 'border-accent text-accent' : ''}`}>
      <Heart aria-hidden="true" size={19} fill={followed ? 'currentColor' : 'none'} />
      {followed ? 'Following' : `Follow ${profile.type}`}
    </button>
  );
}
