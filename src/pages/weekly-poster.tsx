import Head from 'next/head';
import Link from 'next/link';
import { GetServerSideProps } from 'next';
import { useMemo, useState } from 'react';
import { RegionFilterValue, getRegionLabel, normalizeRegionFilter } from '@/constants/regions';
import { buildWeeklyPoster, formatWeeklyEventLine, PosterFormat } from '@/util/weeklyPoster';
import WeeklyPosterControls from '@/components/WeeklyPosterControls';
import { resolveWeeklyStart, weeklyCalendarHref, weeklyGuideHref, weeklyPosterHref } from '@/util/weeklyRange';
import { useWeeklyEvents } from '@/hooks/useWeeklyEvents';

type Props = { region: RegionFilterValue; date: string };

const WeeklyPosterPage = ({ region, date }: Props) => {
  const { events: weeklyEvents, status, start: weekStart, end: weekEnd, retry } = useWeeklyEvents(region, date);
  const regionLabel = getRegionLabel(region);
  const [format, setFormat] = useState<PosterFormat>('social');
  const poster = useMemo(() => buildWeeklyPoster(weeklyEvents, weekStart, weekEnd, region, format),
    [weeklyEvents, weekEnd, weekStart, region, format]);
  const posterSvgs = weeklyEvents.length ? poster.pages.map(page => page.svg) : [];

  return (
    <>
      <Head>
        <title>{`This Week in Live Music - ${regionLabel} - Alpine Groove Guide`}</title>
        <meta
          name="description"
          content={`A shareable weekly live music poster for ${regionLabel} from Alpine Groove Guide.`}
        />
        <meta property="og:title" content={`This Week in Live Music - ${regionLabel} - Alpine Groove Guide`} />
        <meta property="og:description" content={`${regionLabel} shows for ${weekStart.format('MMM D')} - ${weekEnd.format('MMM D')}.`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://app.alpinegrooveguide.com${weeklyPosterHref(region, date)}`} />
        <meta property="og:image" content="https://app.alpinegrooveguide.com/alpine_groove_guide_favicon.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <style>{`
          .weekly-poster-public svg {
            display: block;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
          }
          @media print {
            @page { margin: 8mm; }
            body * { visibility: hidden !important; }
            /* Remove non-poster content from document flow, not merely from sight. */
            body *:not(:has(#weekly-public-print)):not(#weekly-public-print):not(#weekly-public-print *) { display: none !important; }
            body *:has(#weekly-public-print) { margin: 0 !important; padding: 0 !important; min-height: 0 !important; height: auto !important; overflow: visible !important; border: 0 !important; display: block !important; }
            html, body { overflow: visible !important; background: white !important; }
            #weekly-public-print, #weekly-public-print * { visibility: visible !important; }
            #weekly-public-print {
              position: static !important;
              gap: 0 !important;
              width: 100% !important;
              max-width: none !important;
              margin: 0 !important;
              padding: 0 !important;
              display: block !important;
            }
            .weekly-poster-public {
              break-after: page;
              page-break-after: always;
              box-shadow: none !important;
            }
            .weekly-poster-public:last-child { break-after: auto; page-break-after: auto; }
            .weekly-poster-public svg { max-height: 248mm !important; width: auto !important; max-width: 100% !important; margin: 0 auto !important; }
          }
        `}</style>
      </Head>
      <div className="min-h-screen bg-gray-950 px-4 py-8 text-slate-100 sm:px-6 sm:py-12">
        <main className="mx-auto max-w-5xl space-y-8">
          <header className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-[#111610] via-slate-950 to-black p-6 shadow-2xl shadow-black/40 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">Shareable poster</p>
            <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">This Week in Live Music</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              Community-powered {regionLabel} shows for {weekStart.format('MMM D')} - {weekEnd.format('MMM D')}.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={weeklyCalendarHref(region, date)} className="rounded-full bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 transition hover:bg-amber-300">
                Open calendar
              </Link>
              <Link href={weeklyGuideHref(region, date)} className="rounded-full border border-amber-300/60 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-500/20">Back to weekly guide</Link>
              <Link href="/eventSubmission" className="rounded-full border border-emerald-300/60 px-4 py-2 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/20">
                Submit a show
              </Link>
            </div>
          </header>

          <section className="rounded-3xl border border-amber-500/30 bg-slate-950 p-5">
            <WeeklyPosterControls format={format} onFormat={setFormat} result={poster} filename={`alpine-groove-${region}-${date}`} />
          </section>
          <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-white">{status === 'loading' ? 'Loading shows…' : status === 'error' ? 'Shows unavailable' : `${weeklyEvents.length} ${weeklyEvents.length === 1 ? 'show' : 'shows'} this week`}</h2>
              <div className="mt-4 max-h-[520px] space-y-3 overflow-y-auto pr-1">
                {status === 'loading' ? (
                  <p role="status" className="text-sm text-slate-400">Loading the weekly poster…</p>
                ) : status === 'error' ? (
                  <div role="alert" className="space-y-3 text-sm text-rose-200">
                    <p>Unable to load this week’s events right now.</p>
                    <button type="button" className="rounded-xl border border-rose-400/50 px-4 py-2 font-bold" onClick={retry}>Try again</button>
                  </div>
                ) : weeklyEvents.length ? weeklyEvents.map((event) => (
                  <Link
                    key={event.id}
                    href={`/eventRouter/${event.slug}`}
                    className="block rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm transition hover:border-emerald-400/60"
                  >
                    <p className="font-semibold text-white">{event.title}</p>
                    <p className="mt-1 text-slate-400">{formatWeeklyEventLine(event)}</p>
                  </Link>
                )) : (
                  <p className="text-sm text-slate-400">No approved events found for this region during the selected week.</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-amber-500/30 bg-black/50 p-3 sm:p-5">
              <div id="weekly-public-print" className="mx-auto flex w-full max-w-full flex-col gap-6 sm:max-w-[620px]">
                {status === 'loading' && <p className="text-sm text-slate-400">Preparing poster…</p>}
                {status === 'error' && <p className="text-sm text-slate-400">Poster unavailable until events load.</p>}
                {status === 'ready' && !weeklyEvents.length && <p className="text-sm text-slate-400">No shows to print for this region and week.</p>}
                {posterSvgs.map((posterSvg, index) => (
                  <div
                    key={index}
                    className="weekly-poster-public overflow-hidden rounded-xl shadow-2xl shadow-black/60"
                    dangerouslySetInnerHTML={{ __html: posterSvg }}
                  />
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  );
};

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => ({
  props: {
    region: normalizeRegionFilter(Array.isArray(query.region) ? query.region[0] : query.region),
    date: resolveWeeklyStart(query.date),
  },
});

export default WeeklyPosterPage;
