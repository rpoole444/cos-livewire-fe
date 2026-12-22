import React, { useState, useEffect, useMemo } from 'react';
import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import { ArrowRight, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import WelcomeUser from '@/components/WelcomeUser';
import EventsCalendar from '@/components/EventsCalendar';
import { useAuth } from '@/context/AuthContext';
import { deleteEvent, getEvents } from '@/lib/api';
import { Event } from '@/interfaces/interfaces';
import { buildEventDateTime, parseLocalDayjs } from '@/util/dateHelper';
import { canManageEvent } from '@/util/eventPermissions';
import EventCard from '@/components/EventCard';
import {
  REGION_ALL, REGION_FILTER_OPTIONS, PREFERRED_REGION_STORAGE_KEY,
  RegionFilterValue, getRegionLabel, normalizeRegionFilter,
} from '@/constants/regions';
import { SITE_URL, buildOrganizationJsonLd, buildWebsiteJsonLd } from '@/lib/seo';
import dayjs, { Dayjs } from 'dayjs';

type ViewMode = 'day' | 'week' | 'all';
type HomeProps = {
  initialDate: string;
  initialRegion: RegionFilterValue;
  initialView: ViewMode;
  initialSearch: string;
};
const UPCOMING_PAGE_SIZE = 12;
const modes: ViewMode[] = ['day', 'week', 'all'];
const inputClass = 'min-h-11 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent';

export default function Home({ initialDate, initialRegion, initialView, initialSearch }: HomeProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(() => dayjs(initialDate));
  const [view, setView] = useState<ViewMode>(initialView);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedRegion, setSelectedRegion] = useState<RegionFilterValue>(initialRegion);
  const [hydrated, setHydrated] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [feed, setFeed] = useState<{ key: string; status: 'ready' | 'error' } | null>(null);
  const [retry, setRetry] = useState(0);
  const [visibleCount, setVisibleCount] = useState(UPCOMING_PAGE_SIZE);
  const today = dayjs(denverDate());
  const dateKey = currentDate.format('YYYY-MM-DD');
  const todayKey = today.format('YYYY-MM-DD');
  const requestedDate = dayjs(dateKey);
  const from = (requestedDate.isBefore(today) ? requestedDate : today).subtract(45, 'day').format('YYYY-MM-DD');
  const normalHorizon = today.add(24, 'month');
  const to = (requestedDate.isAfter(normalHorizon) ? requestedDate.add(45, 'day') : normalHorizon).format('YYYY-MM-DD');
  const feedKey = [selectedRegion, from, to, retry].join('|');
  const status = hydrated && feed?.key === feedKey ? feed.status : 'loading';

  // Explicit share links always override the visitor's remembered preference.
  useEffect(() => {
    if (!router.isReady || hydrated) return;
    try {
      if (router.query.region === undefined) {
        setSelectedRegion(normalizeRegionFilter(localStorage.getItem(PREFERRED_REGION_STORAGE_KEY) || initialRegion));
      }
    } catch { /* storage is optional */ }
    setHydrated(true);
  }, [router.isReady, hydrated, router.query.region, initialRegion]);

  // One URL state writer for all four controls avoids competing shallow updates.
  useEffect(() => {
    if (!hydrated || !router.isReady) return;
    try {
      localStorage.setItem(PREFERRED_REGION_STORAGE_KEY, selectedRegion);
      localStorage.setItem('searchAllUpcoming', String(view === 'all'));
    } catch { /* storage is optional */ }
    const query = { ...router.query, date: dateKey, view, q: searchQuery || undefined, region: selectedRegion };
    if (
      router.query.date !== dateKey || router.query.view !== view ||
      (router.query.q || '') !== searchQuery || router.query.region !== selectedRegion
    ) {
      void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
    }
  }, [hydrated, router, dateKey, view, searchQuery, selectedRegion]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    setEvents([]);

    getEvents({ from, to, limit: 1000, ...(selectedRegion === REGION_ALL ? {} : { region: selectedRegion }) })
      .then((data: Event[]) => {
        if (cancelled) return;
        setEvents(data.filter(event => event.is_approved).sort((a, b) => {
          const aKey = buildEventDateTime(a.date, a.start_time) || a.date;
          const bKey = buildEventDateTime(b.date, b.start_time) || b.date;
          return aKey.localeCompare(bKey) || a.title.localeCompare(b.title);
        }));
        setFeed({ key: feedKey, status: 'ready' });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Failed to load events', err);
        setFeed({ key: feedKey, status: 'error' });
      });
    return () => { cancelled = true; };
  }, [hydrated, from, to, selectedRegion, feedKey]);

  const regionScopedEvents = useMemo(() => events.filter(event => selectedRegion === REGION_ALL || event.region === selectedRegion), [events, selectedRegion]);
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selected = dayjs(dateKey);
    const today = dayjs(todayKey);
    return regionScopedEvents.filter(event => {
      if (q && ![event.title, event.genre, event.venue_name, event.location, event.venue_profile_display_name, event.claimed_artist?.display_name]
        .some(value => typeof value === 'string' && value.toLowerCase().includes(q))) return false;
      const date = parseLocalDayjs(event.date);
      if (!date.isValid()) return false;
      if (view === 'all') return !date.isBefore(today, 'day');
      if (view === 'week') return !date.isBefore(selected, 'day') && date.isBefore(selected.add(7, 'day'), 'day');
      return date.isSame(selected, 'day');
    });
  }, [regionScopedEvents, dateKey, todayKey, view, searchQuery]);

  useEffect(() => { setVisibleCount(UPCOMING_PAGE_SIZE); }, [dateKey, view, searchQuery, selectedRegion]);

  const selectDate = (date: Dayjs) => {
    setCurrentDate(date);
    setView('day');
  };
  const handleDeleteEvent = async (id: number) => {
    try {
      await deleteEvent(id);
      setEvents(prev => prev.filter(event => event.id !== id));
    } catch (err) {
      console.error('Failed to delete event', err);
      alert('Unable to delete that event. Please try again.');
    }
  };
  const modeChange = (mode: ViewMode) => {
    if (mode !== 'all') setCurrentDate(dayjs(todayKey));
    setView(mode);
  };
  const siteUrl = SITE_URL;
  const homeDescription = 'Community-powered live music calendar for Colorado’s Front Range and beyond.';
  const heading = view === 'all' ? 'All upcoming shows' : view === 'week'
    ? `${currentDate.format('MMM D')} – ${currentDate.add(6, 'day').format('MMM D')}`
    : currentDate.format('dddd, MMMM D');
  const regionLabel = getRegionLabel(selectedRegion);
  const selectedDaySummary = `${filteredEvents.length} ${filteredEvents.length === 1 ? 'show' : 'shows'} · ${regionLabel}`;

  return (
    <>
      <Head>
        <title>Find Live Music in Colorado – Alpine Groove Guide</title>
        <meta name="description" content={homeDescription} />
        <meta property="og:title" content="Find Live Music in Colorado" />
        <meta property="og:description" content={homeDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={siteUrl} />
        <meta property="og:image" content={`${siteUrl}/alpine_groove_guide_favicon.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Find Live Music in Colorado" />
        <meta name="twitter:description" content={homeDescription} />
        <meta name="twitter:image" content={`${siteUrl}/alpine_groove_guide_favicon.png`} />
        <link rel="canonical" href={siteUrl} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebsiteJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }}
        />
      </Head>
      <div className="bg-canvas text-foreground font-sans">
        <div className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-accent">Local music. Human-curated.</p>
              <h1 className="agg-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">Find your next show.</h1>
              <p className="mt-2 text-sm text-muted sm:text-base">Discover what’s playing across Colorado, from local stages to legendary venues.</p>
            </div>
            <Link href={user ? '/eventSubmission' : '/LoginPage?redirect=/eventSubmission'}
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-bold text-accent hover:bg-subtle sm:inline-flex">
              <Plus className="h-4 w-4" aria-hidden="true" /> Submit a show
            </Link>
          </header>

          <section aria-label="Search and filter live music" className="mb-5 flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface p-3 lg:flex-row lg:items-center">
            <select aria-label="Filter events by region" value={selectedRegion}
              onChange={event => setSelectedRegion(normalizeRegionFilter(event.target.value))}
              className={`${inputClass} lg:w-64`}>
              {REGION_FILTER_OPTIONS.map(region => (
                <option key={region.slug} value={region.slug}>{region.slug === 'colorado-springs' ? 'Colorado Springs & Manitou' : region.label}</option>
              ))}
            </select>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" aria-label="Search events" placeholder="Search artist, venue, genre…"
                value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
                className={`${inputClass} pl-10 placeholder:text-muted`} />
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-1 sm:gap-2 lg:w-auto">
              {modes.map(mode => {
                const selected = view === mode && (mode !== 'day' || dateKey === todayKey);
                return <button key={mode} type="button" aria-pressed={selected}
                  onClick={() => modeChange(mode)}
                  className={`min-h-10 whitespace-nowrap rounded-full px-2 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:px-4 sm:text-sm ${selected ? 'bg-accent text-accent-contrast' : 'text-foreground hover:text-accent'}`}>
                  {mode === 'day' ? 'Today' : mode === 'week' ? 'This week' : 'All dates'}
                </button>;
              })}
            </div>
          </section>

          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)]">
            <aside className="min-w-0 space-y-4">
              <div className="rounded-2xl border border-line bg-surface p-4">
                <EventsCalendar currentDate={currentDate} events={regionScopedEvents} onDateSelect={selectDate}
                  today={today} showEventCounts={status === 'ready'} />
              </div>
              <div className="hidden rounded-2xl border border-line bg-surface p-4 lg:block">
                <h2 className="agg-display text-lg font-semibold">This week’s guide</h2>
                <p className="mt-2 text-sm text-muted">Find a night out or share the local music calendar with friends.</p>
                <Link href={selectedRegion === REGION_ALL ? '/this-week' : `/this-week/${selectedRegion}`}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-subtle text-sm font-bold text-accent hover:underline">
                  View weekly guide <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </aside>
            <section id="events" className="min-w-0 scroll-mt-24" aria-busy={status === 'loading'}>
              <header className="mb-4">
                <h2 className="agg-display text-2xl font-semibold sm:text-3xl">{heading}</h2>
                <p aria-live="polite" className="mt-1 text-sm text-muted">
                  {status === 'ready' ? selectedDaySummary : status === 'loading' ? 'Loading shows…' : 'Unable to load shows'}
                </p>
              </header>
              {status === 'loading' ? (
                <div aria-hidden="true" className="space-y-3">
                  {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl border border-line bg-surface motion-reduce:animate-none" />)}
                </div>
              ) : status === 'error' ? (
                <div role="alert" className="rounded-xl border border-line bg-surface p-6">
                  <p className="font-semibold">We couldn’t load the calendar.</p>
                  <p className="mt-1 text-sm text-muted">Please check your connection and try again.</p>
                  <button type="button" onClick={() => setRetry(value => value + 1)}
                    className="mt-4 min-h-11 rounded-lg bg-accent px-4 text-sm font-bold text-accent-contrast">Try again</button>
                </div>
              ) : filteredEvents.length ? (
                <>
                  <div className="grid gap-3">
                    {(view === 'day' ? filteredEvents : filteredEvents.slice(0, visibleCount)).map(event => (
                      <EventCard key={event.id} id={event.id} title={event.title} slug={event.slug}
                        startTime={buildEventDateTime(event.date, event.start_time) || undefined}
                        timeKnown={Boolean(event.start_time)}
                        city={event.venue_profile_city || event.location || undefined} region={event.region}
                        venueName={event.venue_profile_display_name || event.venue_name}
                        imageUrl={event.display_image_url || event.poster || undefined}
                        source={event.source} sourceLabel={event.source_label}
                        isFeatured={(event as any).is_featured} canManage={canManageEvent(user, event)}
                        onDelete={handleDeleteEvent} />
                    ))}
                  </div>
                  {view !== 'day' && filteredEvents.length > visibleCount && (
                    <button onClick={() => setVisibleCount(count => count + UPCOMING_PAGE_SIZE)}
                      className="mt-4 min-h-11 w-full rounded-lg border border-line bg-surface px-4 font-semibold text-accent hover:bg-subtle">
                      Load more shows
                    </button>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-line bg-surface p-8 text-center">
                  <p className="font-semibold">No shows match this selection.</p>
                  <p className="mt-1 text-sm text-muted">Try another date, region or search, or browse all upcoming shows.</p>
                  <button onClick={() => modeChange('all')} className="mt-4 min-h-11 rounded-lg bg-subtle px-4 text-sm font-bold text-accent">
                    All upcoming shows
                  </button>
                </div>
              )}
            </section>
          </div>
          <section className="mt-10 rounded-2xl border border-line bg-surface p-5">
            <h2 className="agg-display text-xl font-semibold">Part of the local music community?</h2>
            <p className="mt-2 text-sm text-muted">Find artists, venues and promoters, or share your own shows.</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-accent">
              <Link href="/artists" className="hover:underline">Browse directory</Link>
              <Link href={user ? '/eventSubmission' : '/LoginPage?redirect=/eventSubmission'} className="hover:underline">Submit a show</Link>
              <Link href={user ? '/artist-signup' : '/LoginPage?redirect=/artist-signup'} className="hover:underline">Create your community page</Link>
              {!user && <Link href="/LoginPage" className="hover:underline">Sign in</Link>}
            </div>
          </section>
          {user && <div className="mt-6"><WelcomeUser compact /></div>}
        </div>
      </div>
    </>
  );
}

const queryValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

const denverDate = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};

export const getServerSideProps: GetServerSideProps<HomeProps> = async ({ query }) => {
  const requestedDate = queryValue(query.date);
  const requestedView = queryValue(query.view);
  const requestedSearch = queryValue(query.q);
  const requestedRegion = queryValue(query.region);

  return {
    props: {
      initialDate: requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && dayjs(requestedDate).format('YYYY-MM-DD') === requestedDate
        ? requestedDate
        : denverDate(),
      initialRegion: normalizeRegionFilter(requestedRegion),
      initialView: requestedView === 'week' || requestedView === 'all' ? requestedView : 'day',
      initialSearch: typeof requestedSearch === 'string' ? requestedSearch : '',
    },
  };
};
