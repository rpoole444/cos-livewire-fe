// pages/artists/index.tsx
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import ProfileImage from '@/components/ProfileImage';
import { directoryProfileHref } from '@/util/directoryProfileHref';
import { COMMUNITY_ARTIST_ACCESS_LABEL, hasArtistProfileAccess, isCommunityArtistAccessActive } from '@/util/communityAccess';
import {
  REGION_ALL,
  REGION_FILTER_OPTIONS,
  RegionFilterValue,
  getRegionLabel,
  normalizeRegionFilter,
} from '@/constants/regions';

interface Artist {
  display_name?: string;
  slug: string;
  profile_image?: string;
  genres?: string[];
  bio?: string;
  access_state?: 'pro' | 'trial' | 'gated' | 'community' | 'shell' | 'none';
  profile_type?: 'artist' | 'venue' | 'promoter';
  is_shell?: boolean;
  home_region?: string;
  venue_city?: string;
  venue_state?: string;
}

type ProfileTypeFilter = 'all' | 'artist' | 'venue' | 'promoter';

type ArtistDirectoryPageProps = {
  initialRegion?: RegionFilterValue;
  initialProfileType?: ProfileTypeFilter;
};

const normalizeProfileTypeFilter = (value: unknown): ProfileTypeFilter => {
  return value === 'artist' || value === 'venue' || value === 'promoter' ? value : 'all';
};

const profileTypeFilters: Array<{ value: ProfileTypeFilter; label: string; description: string }> = [
  { value: 'artist', label: 'Artists', description: 'Bands, solo artists, DJs, and performers' },
  { value: 'venue', label: 'Venues', description: 'Rooms, stages, bars, theaters, and halls' },
  { value: 'promoter', label: 'Promoters', description: 'Series, presenters, and music organizations' },
  { value: 'all', label: 'All', description: 'Every public profile type' },
];

export default function ArtistDirectoryPage({
  initialRegion = REGION_ALL,
  initialProfileType = 'artist',
}: ArtistDirectoryPageProps = {}) {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<RegionFilterValue>(initialRegion);
  const [profileTypeFilter, setProfileTypeFilter] = useState<ProfileTypeFilter>(initialProfileType);
  const router = useRouter();
  const { user } = useAuth()
  const communityAccessActive = isCommunityArtistAccessActive();
  const canCreateArtistPage = hasArtistProfileAccess(user);
  
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const filteredArtists = artists.filter((artist) => {
    const profileType = artist.profile_type || 'artist';
    if (selectedRegion !== REGION_ALL && artist.home_region !== selectedRegion) return false;
    if (profileTypeFilter !== 'all' && profileType !== profileTypeFilter) return false;

    const q = searchQuery.toLowerCase();
    const name = (artist.display_name || '').toLowerCase();
    const genresList = Array.isArray(artist.genres) ? artist.genres : [];
    const location = [artist.venue_city, artist.venue_state].filter(Boolean).join(' ');
    const regionLabel = getRegionLabel(artist.home_region).toLowerCase();
    const matchesQuery =
      name.includes(q) ||
      genresList.join(', ').toLowerCase().includes(q) ||
      location.toLowerCase().includes(q) ||
      regionLabel.includes(q) ||
      profileType.includes(q);
    return matchesQuery;
  });

  useEffect(() => {
    if (!router.isReady) return;
    const queryRegion = Array.isArray(router.query.region)
      ? router.query.region[0]
      : router.query.region;
    const queryType = Array.isArray(router.query.type)
      ? router.query.type[0]
      : router.query.type;

    setSelectedRegion(queryRegion ? normalizeRegionFilter(queryRegion) : initialRegion);
    setProfileTypeFilter(queryType ? normalizeProfileTypeFilter(queryType) : initialProfileType);
  }, [router.isReady, router.query.region, router.query.type, initialRegion, initialProfileType]);

  const updateFilters = (nextRegion = selectedRegion, nextProfileType = profileTypeFilter) => {
    setSelectedRegion(nextRegion);
    setProfileTypeFilter(nextProfileType);
    router.replace(
      {
        pathname: '/artists',
        query: {
          ...router.query,
          region: nextRegion,
          type: nextProfileType,
        },
      },
      undefined,
      { shallow: true }
    );
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    const fetchArtists = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/artists/public-list?include_gated=true`, {
          credentials: 'include',
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Directory request failed');
        const data = await res.json();
        const list = Array.isArray(data) ? data : Array.isArray(data?.artists) ? data.artists : null;
        if (!list) throw new Error('Unexpected directory response');
        if (!controller.signal.aborted) setArtists(list);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error fetching artists:', err);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchArtists();
    return () => controller.abort();
  }, [API_BASE_URL, attempt]);


  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <Head>
        <title>Colorado Music Directory – Alpine Groove Guide</title>
        <meta name="description" content="Find artists, venues, and promoters across Colorado’s Front Range" />
      </Head>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 sm:py-10">
        <div className="rounded-3xl bg-gradient-to-br from-subtle via-surface to-subtle p-6 text-center shadow-2xl ring-1 ring-line">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-link">Community Directory</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground sm:text-4xl">Browse the Colorado music community</h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Find artists, venues, and music organizations across Colorado’s Front Range.
            {selectedRegion !== REGION_ALL ? ` Currently showing ${getRegionLabel(selectedRegion)}.` : ''}
          </p>
          {canCreateArtistPage ? (
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link href="/artist-signup" className="rounded-full border border-accent/40 bg-accent/10 px-5 py-2 text-sm font-semibold text-link transition hover:border-accent">
                {communityAccessActive ? 'Create a free artist page →' : 'Create an artist page →'}
              </Link>
              <Link href="/venue-signup" className="rounded-full border border-warning/50 bg-warning/10 px-5 py-2 text-sm font-semibold text-warning transition hover:border-warning">
                Create a venue page →
              </Link>
              <Link href="/artist-signup?type=promoter" className="rounded-full border border-line bg-subtle px-5 py-2 text-sm font-semibold text-link transition hover:border-accent">
                Create a promoter page →
              </Link>
            </div>
          ) : (
            <Link href="/artist-signup" className="mt-4 inline-block rounded-full border border-accent/40 bg-accent/10 px-5 py-2 text-sm font-semibold text-link transition hover:border-accent">
              Create an artist, venue, or series page →
            </Link>
          )}
          {communityAccessActive && (
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-link">
              {COMMUNITY_ARTIST_ACCESS_LABEL}
            </p>
          )}
        </div>

        <div className="mt-6 rounded-3xl border border-line bg-subtle p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.24em] text-muted">Show me</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {profileTypeFilters.map((filter) => {
              const active = profileTypeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFilters(selectedRegion, filter.value)}
                  className={`rounded-2xl border px-4 py-3 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                    active
                      ? 'border-accent bg-accent/15 text-foreground'
                      : 'border-line bg-surface text-foreground hover:border-accent'
                  }`}
                >
                  <span className="block text-sm font-semibold">{filter.label}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{filter.description}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            aria-label="Filter directory by region"
            value={selectedRegion}
            onChange={(event) => updateFilters(normalizeRegionFilter(event.target.value), profileTypeFilter)}
            className="w-full rounded-full border border-line bg-subtle px-4 py-2 text-sm text-foreground focus:border-accent focus:outline-none sm:max-w-56"
          >
            {REGION_FILTER_OPTIONS.map((region) => (
              <option key={region.slug} value={region.slug}>
                {region.label}
              </option>
            ))}
          </select>
          <div className="relative w-full sm:max-w-md">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">🔍</span>
            <input
              type="text"
              placeholder="Search by name, type, genre, city, or region"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-line bg-subtle py-2 pl-9 pr-4 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <p role="status" className="mt-6 text-muted">Loading directory…</p>
        ) : loadError ? (
          <div role="alert" className="mt-6 rounded-3xl border border-danger/50 bg-subtle p-6 text-center">
            <p className="text-sm text-danger">The directory could not load right now.</p>
            <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-4 rounded-full border border-line px-5 py-2 text-sm font-semibold text-foreground">Try again</button>
          </div>
        ) : filteredArtists.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-line bg-subtle p-6 text-center">
            <p className="text-sm text-foreground">
              No profiles match these filters. Try another name, type or region.
            </p>
            <button type="button" onClick={() => { setSearchQuery(''); updateFilters(REGION_ALL, 'all'); }} className="mt-4 rounded-full border border-accent/40 bg-accent/10 px-5 py-2 text-sm font-semibold text-link transition hover:border-accent">
              Reset filters
            </button>
          </div>
        ) : (
          <>
          <p role="status" className="mt-6 text-sm text-muted">
            {filteredArtists.length} {filteredArtists.length === 1 ? 'listing' : 'listings'}
            {' · '}
            {filteredArtists.filter(artist => artist.is_shell || artist.access_state === 'shell').length} unclaimed
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
            {filteredArtists.map((artist) => {
              const displayName = artist.display_name || 'Untitled Profile';
              const hasImage = Boolean(artist.profile_image);
              const imageSrc = hasImage ? (artist.profile_image as string) : null;
              const initials = displayName
                .split(' ')
                .map((word) => word[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              const truncatedBio =
                artist.bio && artist.bio.length > 100 ? `${artist.bio.slice(0, 97).trim()}…` : artist.bio;
              const genresList = Array.isArray(artist.genres) ? artist.genres : [];
              const accessState = artist.access_state ?? 'none';
              const isLocked = accessState === 'gated';
              const isShell = Boolean(artist.is_shell || accessState === 'shell');
              const profileType = artist.profile_type || 'artist';
              const profileLabel = profileType.charAt(0).toUpperCase() + profileType.slice(1);
              const profileLink = directoryProfileHref(artist);
              const cardClasses = `flex gap-4 rounded-3xl border p-4 text-left transition hover:border-accent focus-visible:ring-2 focus-visible:ring-accent ${
                isLocked ? 'border-warning/40 bg-subtle' : 'border-line bg-surface'
              }`;
              const cardContent = (
                <>
                  <div className="relative h-16 w-16 flex-shrink-0 rounded-2xl border border-line bg-subtle sm:h-20 sm:w-20">
                    {hasImage ? (
                      <ProfileImage
                        src={imageSrc}
                        alt={displayName}
                        fill
                        fallbackSubLabel={profileType === 'venue' ? 'Venue' : profileType === 'promoter' ? 'Promoter' : 'Artist'}
                        className={`rounded-2xl object-cover ${isLocked ? 'opacity-60 blur-[1px]' : ''}`}
                        sizes="80px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-subtle to-subtle text-sm font-semibold text-foreground">
                        {initials}
                      </div>
                    )}
                    {isLocked && (
                      <span className="absolute left-1 top-1 rounded-full border border-warning/50 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning shadow-sm">
                        🔒 Profile locked
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className={`text-base font-semibold sm:text-lg ${isLocked ? 'text-foreground' : 'text-foreground'}`}>
                        {displayName}
                      </h2>
                      <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground">
                        {profileLabel}
                      </span>
                      {isShell && (
                        <span className="rounded-full border border-accent/40 bg-subtle px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-link">
                          Unclaimed
                        </span>
                      )}
                      {artist.home_region && (
                        <span className="rounded-full border border-warning/50 bg-warning/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-warning">
                          {getRegionLabel(artist.home_region)}
                        </span>
                      )}
                      {accessState === 'pro' && (
                        <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold text-link">
                          Alpine Pro
                        </span>
                      )}
                      {accessState === 'trial' && (
                        <span className="rounded-full border border-accent/40 bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-link">
                          Trial
                        </span>
                      )}
                    </div>
                    {truncatedBio && (
                      <p className={`mt-1 text-xs sm:text-sm ${isLocked ? 'text-muted' : 'text-muted'}`}>{truncatedBio}</p>
                    )}
                    {isShell && (
                      <p className="mt-2 text-xs leading-5 text-muted">
                        Community calendar listing. The owner has not verified this profile yet; schedules may be incomplete.
                      </p>
                    )}
                    {profileType === 'venue' && (artist.venue_city || artist.venue_state) && (
                      <p className="mt-1 text-xs text-warning">
                        {[artist.venue_city, artist.venue_state].filter(Boolean).join(', ')}
                      </p>
                    )}
                    {genresList.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {genresList.map((genre) => (
                          <span
                            key={genre}
                            className="rounded-full bg-subtle px-2 py-0.5 text-[11px] text-foreground"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    )}
                    {!profileLink.valid && (
                      <p className="mt-2 text-xs text-muted">This profile’s link needs updating. You can still look for its shows.</p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
                      <span
                        className={`text-xs ${isShell ? 'text-muted' : isLocked ? 'text-warning' : 'text-link'} flex items-center gap-1`}
                      >
                        {!profileLink.valid ? 'Search upcoming shows →' : isShell ? 'View unclaimed listing →' : isLocked ? '🔒 Profile locked' : 'View profile →'}
                      </span>
                    </div>
                  </div>
                </>
              );

              return (
                <Link
                  key={artist.slug}
                  href={profileLink.href}
                  aria-label={!profileLink.valid ? `Search upcoming shows for ${displayName}` : isShell ? `View unclaimed ${profileType} listing for ${displayName}` : `View ${profileType} profile for ${displayName}`}
                  className={cardClasses}
                >
                  {cardContent}
                </Link>
              );
            })}
          </div>
          </>
        )}
      </main>
    </div>
  );
}
