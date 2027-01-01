import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';

const acts = [
  {
    "name": "Ian Ferguson’s Dust Bowl Refugees",
    "note": "Roots, rock and organ grooves",
    "href": "https://pikespeakbulletin.org/education/ute-pass-elementary-school-teacher-ian-ferguson/",
    "label": "Read about Ian"
  },
  {
    "name": "Bangers Only!",
    "note": "Dance-floor favorites",
    "href": "https://www.facebook.com/profile.php?id=61595259794805",
    "label": "Bangers Only! on Facebook"
  },
  {
    "name": "Poole & The Gang",
    "note": "New Orleans R&B, funk and originals",
    "href": "https://www.reidpoole.com/bands/poole-and-the-gang",
    "label": "Visit Poole & The Gang"
  },
  {
    "name": "Matt Horanzy All-Star Jam",
    "note": "A late-night celebration with local musicians",
    "href": "https://www.coloradocollege.edu/basics/contact/directory/people/horanzy_matt.html",
    "label": "About Matt"
  }
];

// Owner-approved unlisted production preview. Do not add to navigation, sitemap,
// public event listings, or indexing until the event is confirmed.
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'private, no-store');
  return { props: {} };
};

export default function GetDownBallPreview() {
  return (
    <>
      <Head>
        <title>The Get Down Ball | Unlisted event proposal | Alpine Groove Guide</title>
        <meta name="description" content="A proposed Colorado Springs Mardi Gras dance party from Krewe of the Inclined." />
        <meta name="robots" content="noindex,nofollow" />
        <meta property="og:title" content="The Get Down Ball — event proposal" />
        <meta property="og:description" content="Unlisted planning preview. Date, venue, lineup and tickets are not final." />
      </Head>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
        <p className="rounded-xl border border-amber-800/40 bg-amber-100 px-4 py-3 text-sm font-bold leading-6 text-amber-950">
          <span className="mr-2 rounded bg-amber-950 px-2 py-1 text-xs uppercase tracking-wide text-white">Proposal</span>
          Unlisted planning preview · Venue, lineup and ticket details are pending final confirmation.
        </p>

        <section aria-labelledby="ball-title" className="overflow-hidden rounded-3xl border border-[#c9962e] bg-[#241329] text-[#fff8dc] shadow-xl">
          <div className="grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="space-y-5">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#f9ce54]">Krewe of the Inclined presents</p>
              <h1 id="ball-title" className="font-serif text-5xl font-black leading-[0.95] tracking-tight text-[#ffdb65] sm:text-6xl xl:text-7xl">The Get Down Ball</h1>
              <p className="text-xl font-bold leading-snug sm:text-2xl">A Mardi Gras dance party in Colorado Springs</p>
              <p className="max-w-lg text-base leading-7 text-[#f0e6dc]">A little New Orleans in the shadow of Pikes Peak: live funk, soul, horns, costumes and a night of music that brings our community together.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#6a466f] bg-[#35213d] p-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#f9ce54]">Proposed date</div>
                  <p className="mt-1 text-lg font-black">Friday, Feb. 5, 2027</p>
                </div>
                <div className="rounded-xl border border-[#6a466f] bg-[#35213d] p-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#f9ce54]">Proposed venue</div>
                  <p className="mt-1 text-lg font-black">Lulu’s Downtown</p>
                  <p className="text-xs text-[#f0e6dc]">32 S Tejon St, Colorado Springs</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled className="min-h-12 rounded-full border border-[#e1c473] bg-[#f9ce54] px-5 py-3 font-black text-[#241329] opacity-75">Tickets coming later</button>
                <a href="#krewe" className="min-h-12 rounded-full border border-[#f9ce54] px-5 py-3 text-sm font-bold text-[#fff8dc] hover:bg-[#35213d]">Meet the Krewe</a>
              </div>
              <p className="text-xs text-[#f0e6dc]">No tickets are available yet. The poster shows proposed prices.</p>
            </div>

            <figure className="mx-auto w-full max-w-[30rem]">
              <div className="overflow-hidden rounded-2xl border-2 border-[#ffdb65] bg-[#140c18] shadow-2xl">
                <div className="bg-[#f9ce54] px-3 py-2 text-center text-xs font-black uppercase tracking-widest text-[#241329]">Poster concept · not an announcement</div>
                <Image src="/get-down-ball/poster-concept.webp" width={720} height={900} alt="Colorful proposed Get Down Ball poster with a brass horn, Pikes Peak, dancers, Mardi Gras costume contest and the proposed lineup and venue." className="block h-auto w-full" priority unoptimized />
              </div>
              <figcaption className="mt-3 text-center text-sm text-[#f0e6dc]">The proposed artwork and ticket prices are subject to confirmation.</figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="lineup-title" className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted">The music</p>
            <h2 id="lineup-title" className="mt-1 text-3xl font-black text-foreground">One night, four sounds</h2>
            <p className="mt-2 text-sm text-muted">Proposed lineup · artist participation and running order to be finalized.</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {acts.map((act, index) => (
              <li key={act.name} className="agg-surface-panel flex items-start gap-4 p-5">
                <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#35213d] font-black text-[#ffdb65]">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="text-lg font-black leading-tight text-foreground">{act.name}</h3>
                  <p className="mt-1 text-sm text-muted">{act.note}</p>
                  <a href={act.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-bold text-link underline hover:no-underline">
                    {act.label} <span aria-hidden="true" className="ml-1">↗</span><span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div id="krewe" className="rounded-2xl border border-[#a776bb] bg-[#35213d] p-6 text-[#fff8dc] sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-[#f9ce54]">Be part of the tradition</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">Krewe of the Inclined</h2>
            <p className="mt-3 leading-7 text-[#f0e6dc]">A community for people who love local music, dancing, costumes and a good party. Wear purple, green and gold. Bring friends. Help make a new Colorado Springs tradition.</p>
            <div className="mt-4 rounded-xl border border-[#7c5c85] bg-[#241329] p-4">
              <p className="font-bold text-[#ffdb65]">Join the founding Krewe</p>
              <p className="mt-1 text-sm leading-relaxed text-[#f0e6dc]">Free, optional event updates and future get-downs. We’ll open a separate opt-in when the event is ready.</p>
              <button disabled type="button" className="mt-3 min-h-11 rounded-full border border-[#a776bb] px-4 py-2 text-sm font-bold text-[#f0e6dc] opacity-80">Signup not open yet</button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#c9962e] bg-[#173e31] p-6 text-[#fff8dc] sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-[#f9ce54]">Community partners</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">Help the music happen</h2>
            <p className="mt-3 leading-7 text-[#f0e6dc]">We want a night that supports local musicians and brings neighbors downtown. Community sponsorships can help pay artists, share the celebration and keep local live music thriving.</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[#f0e6dc]">
              <li>Artist support and live music</li>
              <li>Cross-promotion with local businesses</li>
              <li>A proposed Mardi Gras costume contest</li>
            </ul>
            <p className="mt-5 text-sm font-bold text-[#ffdb65]">Partner participation and recognition will be agreed individually once event details are confirmed.</p>
            <a href="https://www.reidpoole.com/" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#f9ce54] px-5 py-2.5 text-sm font-black text-[#241329] hover:bg-[#ffdb65]">Connect with Reid</a>
          </div>
        </section>

        <section className="agg-surface-panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-black text-foreground">Keep discovering local music</h2>
            <p className="mt-1 text-sm leading-6 text-muted">Explore the rest of Colorado Springs on Alpine Groove Guide.</p>
          </div>
          <Link href="/?region=colorado-springs" className="inline-flex min-h-12 items-center rounded-full bg-accent px-5 py-3 text-sm font-black text-accent-contrast">Explore the live music calendar</Link>
        </section>
      </div>
    </>
  );
}
