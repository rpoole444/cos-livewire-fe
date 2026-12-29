import Head from 'next/head';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { REGION_ALL, REGION_FILTER_OPTIONS, RegionFilterValue, normalizeRegionFilter } from '@/constants/regions';
import { mountainDateKey } from '@/util/weeklyRange';
import { useWeeklyEvents } from '@/hooks/useWeeklyEvents';
import { useAdminRouteGuard } from '@/hooks/useAdminRouteGuard';
import {
  buildWeeklyPoster,
  PosterFormat,
  formatWeeklyEventLine,
} from '@/util/weeklyPoster';
import WeeklyPosterControls from '@/components/WeeklyPosterControls';

const AdminPromoterPacketPage = () => {
  const { isAuthorized, loading } = useAdminRouteGuard();
  const [date, setDate] = useState(() => mountainDateKey());
  const [region, setRegion] = useState<RegionFilterValue>(REGION_ALL);
  const [format, setFormat] = useState<PosterFormat>('social');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const { events: weeklyEvents, status, start: weekStart, end: weekEnd, retry } =
    useWeeklyEvents(region, date, isAuthorized);

  const packetText = status === 'ready' ? [
    `This week on Alpine Groove Guide (${weekStart.format('MMM D')} - ${weekEnd.format('MMM D')})`,
    '',
    ...weeklyEvents.map(formatWeeklyEventLine),
    '',
    'Full calendar: https://app.alpinegrooveguide.com',
  ].join('\n') : '';
  const poster = useMemo(() => buildWeeklyPoster(weeklyEvents, weekStart, weekEnd, region, format), [weeklyEvents, weekEnd, weekStart, region, format]);
  const posterSvgs = weeklyEvents.length ? poster.pages.map(page => page.svg) : [];

  if (loading || !isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-950 px-6 py-12 text-slate-100">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-950/70 p-8">
          <p className="text-sm text-slate-400">Checking admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Weekly Promoter Packet - Alpine Groove Guide</title>
        <style>{`
          .weekly-poster-print-page svg {
            display: block;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
          }
          @media print {
            @page { margin: 8mm; }
            body * { visibility: hidden !important; }
            /* Remove non-poster content from document flow, not merely from sight. */
            body *:not(:has(#weekly-poster-print)):not(#weekly-poster-print):not(#weekly-poster-print *) { display: none !important; }
            body *:has(#weekly-poster-print) { margin: 0 !important; padding: 0 !important; min-height: 0 !important; height: auto !important; overflow: visible !important; border: 0 !important; display: block !important; }
            html, body { overflow: visible !important; background: white !important; }
            #weekly-poster-print, #weekly-poster-print *, .weekly-poster-print-page, .weekly-poster-print-page * {
              visibility: visible !important;
            }
            #weekly-poster-print {
              position: static !important;
              width: 100% !important;
              gap: 0 !important;
              max-width: none !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }
            .weekly-poster-print-page {
              page-break-after: always;
              break-after: page;
              box-shadow: none !important;
              border-radius: 0 !important;
              overflow: visible !important;
            }
            .weekly-poster-print-page:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            .weekly-poster-print-page svg {
              width: 100% !important;
              height: auto !important;
              max-height: 248mm !important; width: auto !important; max-width: 100% !important; margin: 0 auto !important;
            }
          }
        `}</style>
      </Head>
      <div className="min-h-screen bg-gray-950 px-6 py-12 text-slate-100">
        <main className="mx-auto max-w-5xl space-y-8">
          <header className="rounded-3xl border border-slate-800 bg-slate-950/70 p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-400">Admin Tools</p>
            <h1 className="mt-3 text-3xl font-semibold">Weekly promoter packet</h1>
            <p className="mt-2 text-sm text-slate-400">
              Generate quick copy from approved events for newsletters, posts, and partner calendars.
            </p>
            <div className="mt-5 flex flex-wrap gap-4">
              <label className="flex flex-col gap-1 text-sm font-semibold">Region
                <select className="rounded-xl bg-slate-900 border border-slate-600 p-2" value={region} onChange={event => setRegion(normalizeRegionFilter(event.target.value))}>
                  {REGION_FILTER_OPTIONS.map(option => <option key={option.slug} value={option.slug}>{option.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Week starting
                <input type="date" className="rounded-xl bg-slate-900 border border-slate-600 p-2" value={date} onChange={event => { if (event.target.value) setDate(event.target.value); }} />
              </label>
            </div>
          </header>

          {statusMessage && (
            <p className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {statusMessage}
            </p>
          )}

          <section className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
              <h2 className="text-lg font-semibold">{status === 'loading' ? 'Loading events…' : status === 'error' ? 'Events unavailable' : `${weeklyEvents.length} ${weeklyEvents.length === 1 ? 'event' : 'events'} this week`}</h2>
              <div className="mt-4 max-h-[560px] space-y-3 overflow-y-auto pr-1">
                 {status === 'loading' ? (
                  <p role="status" className="text-sm text-slate-400">Loading approved events…</p>
                ) : status === 'error' ? (
                  <div role="alert" className="space-y-3 text-sm text-rose-200">
                    <p>Unable to load approved events right now.</p>
                    <button type="button" onClick={retry} className="rounded-xl border border-rose-400/50 px-4 py-2 font-bold">Try again</button>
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
                  <p className="text-sm text-slate-400">No approved events found for the next seven days.</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold">Copy-ready packet</h2>
                <button
                  type="button"
                  disabled={status !== 'ready' || !weeklyEvents.length}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(packetText);
                      setStatusMessage('Weekly packet copied.');
                    } catch {
                      setStatusMessage('Unable to copy the packet. You can select and copy the text instead.');
                    }
                  }}
                  className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Copy packet
                </button>
              </div>
              <textarea
                value={packetText}
                readOnly
                rows={20}
                className="mt-4 w-full rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-200"
              />
            </div>
          </section>

          <section className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-[#111610] via-slate-950 to-black p-6 shadow-2xl shadow-black/40">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">Shareable poster</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">This week&apos;s gigs, poster style</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Choose a single social graphic, the full printable guide, or one long image.</p>
              </div>
            </div>
            <div className="mt-4">
              <WeeklyPosterControls format={format} onFormat={setFormat} result={poster} filename={`alpine-groove-${region}-${date}`} />
            </div>

            <div className="mt-6 overflow-auto rounded-2xl border border-amber-500/30 bg-black/50 p-4">
              <div
                id="weekly-poster-print"
                className="mx-auto flex w-full max-w-full flex-col gap-6 sm:max-w-[620px]"
              >
                {posterSvgs.map((posterSvg, index) => (
                  <div
                    key={index}
                    className="weekly-poster-print-page overflow-hidden rounded-xl shadow-2xl shadow-black/60"
                    dangerouslySetInnerHTML={{ __html: posterSvg }}
                  />
                ))}
              </div>
            </div>
          </section>

          <Link href="/AdminService" className="inline-flex rounded-full border border-slate-700 px-5 py-2 text-sm font-semibold text-slate-200 hover:border-slate-500">
            Back to admin
          </Link>
        </main>
      </div>
    </>
  );
};

export default AdminPromoterPacketPage;
