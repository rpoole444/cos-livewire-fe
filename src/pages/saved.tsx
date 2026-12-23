import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Heart } from 'lucide-react';
import EventCard from '@/components/EventCard';
import { FollowProfileButton } from '@/components/FanActions';
import { Event } from '@/interfaces/interfaces';
import { getEvents } from '@/lib/api';
import { buildEventDateTime } from '@/util/dateHelper';
import { SavedShow, useFanLibrary } from '@/util/fanLibrary';

function coloradoToday(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function fromEvent(event: Event): SavedShow {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    startTime: buildEventDateTime(event.date, event.start_time),
    timeKnown: Boolean(event.start_time),
    venueName: event.venue_profile_display_name || event.venue_name || null,
    city: event.venue_profile_city || event.location || null,
    region: event.region || null,
    imageUrl: event.display_image_url || event.poster || null,
  };
}
function byDate(a: SavedShow, b: SavedShow) {
  return (a.startTime || '9999').localeCompare(b.startTime || '9999') || a.title.localeCompare(b.title);
}

function ShowCard({ show, stale }: { show: SavedShow; stale?: boolean }) {
  return (
    <div>
      <EventCard {...show} />
      {stale && <p className="px-2 pb-2 pt-1 text-xs text-muted">Saved details. Open the listing to check for changes or cancellation.</p>}
    </div>
  );
}

export default function SavedPage() {
  const { loaded, persistent, shows, follows } = useFanLibrary();
  const [feed, setFeed] = useState<Event[]>([]);
  const [feedStatus, setFeedStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [retry, setRetry] = useState(0);
  const needsFeed = loaded && (shows.length > 0 || follows.length > 0);

  useEffect(() => {
    if (!needsFeed) return;
    let active = true;
    setFeedStatus('loading');
    getEvents({ from: coloradoToday(), limit: 1000 })
      .then((events: Event[]) => {
        if (!active) return;
        setFeed(events.filter(event => event.is_approved === true));
        setFeedStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setFeedStatus('error');
      });
    return () => { active = false; };
  }, [needsFeed, retry]);

  const byId = useMemo(() => new Map(feed.map(event => [Number(event.id), event])), [feed]);
  const currentShows = useMemo(() => (
    shows.map(show => (byId.has(show.id) ? fromEvent(byId.get(show.id)!) : show)).sort(byDate)
  ), [shows, byId]);
  const today = coloradoToday();
  const upcoming = currentShows.filter(show => !show.startTime || show.startTime.slice(0, 10) >= today);
  const past = currentShows.filter(show => show.startTime && show.startTime.slice(0, 10) < today);
  const followedShows = useMemo(() => {
    const artistIds = new Set(follows.filter(p => p.type !== 'venue').map(p => p.id));
    const venueIds = new Set(follows.filter(p => p.type === 'venue').map(p => p.id));
    return feed.filter(event =>
      venueIds.has(Number(event.venue_profile_id)) ||
      artistIds.has(Number(event.artist_profile_id)) ||
      artistIds.has(Number(event.claimed_artist?.id)),
    ).map(fromEvent).sort(byDate);
  }, [feed, follows]);

  return (
    <>
      <Head><title>Saved shows and follows – Alpine Groove Guide</title><meta name="robots" content="noindex,nofollow" /></Head>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-link">Your music guide</p>
          <h1 className="agg-display text-3xl font-semibold text-foreground sm:text-5xl">Saved &amp; following</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted sm:text-base">Keep the shows you like and the artists and venues you follow in one place. These choices are saved in this browser only, not synced with an account or sent as notifications.</p>
          {!persistent && (
            <p role="status" className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning">Your browser couldn’t store these choices. They’ll work for this visit, but may disappear when you reload.</p>
          )}
        </header>
        {!loaded ? <p role="status" className="text-muted">Loading your saved music…</p> : (
          <>
            {needsFeed && feedStatus === 'error' && (
              <div className="rounded-xl border border-line bg-surface p-4 text-sm text-muted" role="status">
                Couldn’t refresh the live calendar. Your saved choices are still here.
                <button type="button" className="ml-2 font-semibold text-link underline" onClick={() => setRetry(value => value + 1)}>Try again</button>
              </div>
            )}
            <section aria-labelledby="saved-shows" className="space-y-3">
              <h2 id="saved-shows" className="flex items-center gap-2 text-xl font-semibold text-foreground"><Bookmark aria-hidden="true" /> Saved shows ({shows.length})</h2>
              {upcoming.map(show => <ShowCard key={show.id} show={show} stale={!byId.has(show.id)} />)}
              {!upcoming.length && (
                <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
                  No upcoming saved shows. Bookmark an event you want to check out.
                  <Link href="/" className="ml-2 font-semibold text-link hover:underline">Browse shows →</Link>
                </div>
              )}
              {past.length > 0 && (
                <details className="rounded-xl border border-line bg-surface p-3">
                  <summary className="cursor-pointer font-semibold text-foreground">Past saved shows ({past.length})</summary>
                  <div className="mt-3 grid gap-3">{[...past].reverse().map(show => <ShowCard key={show.id} show={show} stale />)}</div>
                </details>
              )}
            </section>
            <section aria-labelledby="followed-profiles" className="space-y-3">
              <h2 id="followed-profiles" className="flex items-center gap-2 text-xl font-semibold text-foreground"><Heart aria-hidden="true" /> Following ({follows.length})</h2>
              {follows.map(profile => (
                <div key={profile.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
                  <Link href={`/artists/${profile.slug}`} className="min-w-0 flex-1 font-semibold text-foreground hover:text-link">
                    <span className="block break-words">{profile.name}</span>
                    <span className="text-xs font-normal capitalize text-muted">{profile.type}</span>
                  </Link>
                  <FollowProfileButton profile={profile} />
                </div>
              ))}
              {!follows.length && (
                <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
                  Follow your favorite artist or venue from their public profile.
                  <Link href="/artists" className="ml-2 font-semibold text-link hover:underline">Browse directory →</Link>
                </div>
              )}
              {follows.length > 0 && (
                <div className="space-y-3 pt-3">
                  <h3 className="font-bold text-foreground">Upcoming from your follows</h3>
                  <p className="text-xs text-muted">Matching linked events from the current public calendar. Some imported shows do not yet have an artist or venue linked.</p>
                  {feedStatus === 'loading' && <p role="status" className="text-sm text-muted">Finding upcoming shows…</p>}
                  {followedShows.map(show => <ShowCard key={show.id} show={show} />)}
                  {feedStatus === 'ready' && !followedShows.length && <p className="text-sm text-muted">No matching upcoming shows in the current calendar. Visit your followed profiles for their latest information.</p>}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
