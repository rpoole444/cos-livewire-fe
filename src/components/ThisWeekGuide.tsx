import Head from 'next/head';
import Link from 'next/link';
import { useMemo } from 'react';
import { REGION_ALL, REGION_FILTER_OPTIONS, RegionFilterValue, getRegionLabel } from '@/constants/regions';
import { buildPosterSvgPages, formatWeeklyEventLine } from '@/util/weeklyPoster';
import { weeklyCalendarHref, weeklyGuideHref, weeklyPosterHref } from '@/util/weeklyRange';
import { useWeeklyEvents } from '@/hooks/useWeeklyEvents';

type ThisWeekGuideProps = {
  initialRegion?: RegionFilterValue;
  date: string;
};

const ThisWeekGuide = ({ initialRegion: region = REGION_ALL, date }: ThisWeekGuideProps) => {
  const { events: weeklyEvents, status, start: weekStart, end: weekEnd, retry } = useWeeklyEvents(region, date);
  const topPicks = useMemo(
    () => weeklyEvents.filter((event) => Boolean((event as any).is_featured)).slice(0, 6),
    [weeklyEvents],
  );
  const posterSvgs = useMemo(
    () => weeklyEvents.length ? buildPosterSvgPages(weeklyEvents, weekStart, weekEnd, region).slice(0, 1) : [],
    [weeklyEvents, weekEnd, weekStart, region],
  );
  const titleRegion = getRegionLabel(region);
  const canonicalPath = region === REGION_ALL ? '/this-week' : `/this-week/${region}`;
  const pageTitle = `This Week in Live Music - ${titleRegion} - Alpine Groove Guide`;

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta
          name="description"
          content={`Find live music happening this week in ${titleRegion}. Community-powered shows, venues, artists, and claimable listings.`}
        />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={`This week’s live music guide for ${titleRegion}.`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://app.alpinegrooveguide.com${canonicalPath}`} />
        <meta property="og:image" content="https://app.alpinegrooveguide.com/alpine_groove_guide_favicon.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href={`https://app.alpinegrooveguide.com${canonicalPath}`} />
        <style>{`
          .this-week-poster svg {
            display: block;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
          }
        `}</style>
      </Head>

      <div className="min-h-screen bg-canvas px-4 py-8 text-foreground sm:px-6 sm:py-12">
        <main className="mx-auto max-w-6xl space-y-8">
          <header className="overflow-hidden rounded-3xl border border-accent/40 bg-gradient-to-br from-subtle via-surface to-surface p-6 shadow-2xl shadow-black/5 sm:p-8">
            <p className="text-xs font-black uppercase tracking-[0.35em] text-link">This week</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
              <div>
                <h1 className="agg-display text-4xl font-semibold leading-tight text-accent sm:text-6xl">
                  This Week in Live Music
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-7 text-foreground">
                  {weekStart.format('MMM D')} - {weekEnd.format('MMM D')} • {titleRegion}. Find shows, share the weekly guide, and claim listings that need better details.
                </p>
              </div>
              <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
                <Link href={weeklyCalendarHref(region, date)} className="rounded-xl bg-accent px-4 py-3 text-center text-sm font-black uppercase tracking-wider text-accent-contrast transition hover:bg-accent">
                  Open full calendar
                </Link>
                <Link href="/eventSubmission" className="rounded-xl border border-accent/40 px-4 py-3 text-center text-sm font-bold text-link transition hover:bg-accent/10">
                  Submit a show
                </Link>
                <Link href={weeklyPosterHref(region, date)} className="rounded-xl border border-copper/70 px-4 py-3 text-center text-sm font-bold text-foreground transition hover:bg-copper/15">
                  View poster pages
                </Link>
              </div>
            </div>
          </header>

          <section className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <p className="mb-3 text-xs font-black uppercase tracking-[0.25em] text-muted">Filter by region</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {REGION_FILTER_OPTIONS.map((option) => {
                const active = option.slug === region;
                return (
                  <Link
                    key={option.slug}
                    href={weeklyGuideHref(option.slug, date)}
                    aria-current={active ? 'page' : undefined}
                    className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold transition ${
                      active
                        ? 'border-accent bg-accent text-accent-contrast'
                        : 'border-line bg-subtle text-foreground hover:border-accent'
                    }`}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </section>


          <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-6">
              {topPicks.length > 0 && (
                <section className="rounded-3xl border border-accent/40 bg-accent/10 p-5 sm:p-6">
                  <p className="text-xs font-black uppercase tracking-[0.25em] text-accent">Top picks</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {topPicks.map((event) => (
                      <Link key={event.id} href={`/eventRouter/${event.slug}`} className="rounded-2xl border border-accent/40 bg-surface p-4 transition hover:border-accent">
                        <p className="font-bold text-foreground">{event.title}</p>
                        <p className="mt-1 text-sm text-foreground">{formatWeeklyEventLine(event)}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.25em] text-link">Full weekly guide</p>
                    <h2 className="mt-2 text-2xl font-bold text-foreground">{status === 'loading' ? 'Loading shows…' : status === 'error' ? 'Shows unavailable' : `${weeklyEvents.length} ${weeklyEvents.length === 1 ? 'show' : 'shows'} this week`}</h2>
                  </div>
                  <Link href="/for-artists" className="text-sm font-bold text-link hover:text-link">
                    Artists: claim and improve listings →
                  </Link>
                </div>
                <div className="mt-5 divide-y divide-line">
                  {status === 'loading' ? (
                    <p role="status" className="py-8 text-sm text-muted">Loading the weekly guide…</p>
                  ) : status === 'error' ? (
                    <div role="alert" className="space-y-3 py-8 text-sm text-danger">
                      <p>Unable to load this week’s events right now.</p>
                      <button type="button" onClick={retry} className="rounded-xl border border-danger/50 px-4 py-2 font-bold">Try again</button>
                    </div>
                  ) : weeklyEvents.length ? weeklyEvents.map((event) => (
                    <Link
                      key={event.id}
                      href={`/eventRouter/${event.slug}`}
                      className="block py-4 transition hover:bg-subtle sm:px-3"
                    >
                      <p className="font-semibold text-foreground">{event.title}</p>
                      <p className="mt-1 text-sm text-muted">{formatWeeklyEventLine(event)}</p>
                    </Link>
                  )) : (
                    <p className="py-8 text-sm text-muted">
                      No approved events found for this week in {titleRegion}. Try All Front Range or submit a show.
                    </p>
                  )}
                </div>
              </section>
            </div>

            <aside className="space-y-6">
              <section className="rounded-3xl border border-warning/50 bg-surface p-3 sm:p-4">
                <p className="mb-3 px-1 text-xs font-black uppercase tracking-[0.25em] text-warning">Share poster</p>
                <div className="this-week-poster overflow-hidden rounded-2xl">
                  {status === 'loading' && <p className="py-4 text-sm text-muted">Preparing poster…</p>}
                  {status === 'error' && <p className="py-4 text-sm text-muted">Poster unavailable until events load.</p>}
                  {status === 'ready' && !weeklyEvents.length && <p className="py-4 text-sm text-muted">No shows to print for this region and week.</p>}
                  {posterSvgs.map((posterSvg, index) => (
                    <div key={index} dangerouslySetInnerHTML={{ __html: posterSvg }} />
                  ))}
                </div>
                <Link href={weeklyPosterHref(region, date)} className="mt-4 block rounded-xl border border-warning/50 px-4 py-3 text-center text-sm font-bold text-warning transition hover:bg-warning/10">
                  Open printable poster pages
                </Link>
              </section>

              <section className="rounded-3xl border border-accent/40 bg-accent/10 p-5">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-link">Make it better</p>
                <h2 className="mt-2 text-xl font-bold text-foreground">See a listing you own?</h2>
                <p className="mt-2 text-sm leading-6 text-link">
                  Claim it to add the right poster, links, lineup, and details so fans get the best version of the show.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link href="/for-artists" className="rounded-xl bg-accent px-4 py-3 text-center text-sm font-black text-accent-contrast transition hover:bg-accent">
                    For artists
                  </Link>
                  <Link href="/for-venues" className="rounded-xl border border-accent/40 px-4 py-3 text-center text-sm font-bold text-link transition hover:bg-accent/10">
                    For venues
                  </Link>
                </div>
              </section>
            </aside>
          </section>
        </main>
      </div>
    </>
  );
};

export default ThisWeekGuide;
