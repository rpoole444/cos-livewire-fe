import Head from 'next/head';
import Link from 'next/link';
import { Building2, CalendarDays, ClipboardList, MapPin, Radio, Share2 } from 'lucide-react';
import { COMMUNITY_ARTIST_ACCESS_LABEL } from '@/util/communityAccess';

const venueTools = [
  {
    title: 'A venue page fans can actually use',
    description: 'Show address, region, age policy, capacity, booking contact, music styles, and upcoming shows in one clean public profile.',
    icon: MapPin,
  },
  {
    title: 'A calendar that follows your room',
    description: 'Approved shows can appear on your venue profile and in an embeddable schedule for your own website.',
    icon: CalendarDays,
  },
  {
    title: 'Faster event submission',
    description: 'Venue accounts can prefill location, region, website, and age-policy details so recurring listings take less work.',
    icon: ClipboardList,
  },
  {
    title: 'Local discovery without ticketing-platform noise',
    description: 'Alpine Groove Guide is built around Front Range music discovery, not corporate event spam or unrelated nightlife clutter.',
    icon: Radio,
  },
];

export default function ForVenuesPage() {
  return (
    <>
      <Head>
        <title>For Venues – Alpine Groove Guide</title>
        <meta
          name="description"
          content="Claim a venue page and share your live music calendar across Colorado's Front Range."
        />
      </Head>
      <main className="min-h-screen bg-canvas text-foreground">
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-black uppercase tracking-[0.32em] text-link">For venues</p>
            <h1 className="agg-display mt-4 text-4xl font-semibold text-accent sm:text-5xl">
              Make your room easier to find, book, and follow.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-foreground sm:text-lg">
              Alpine Groove Guide gives Front Range venues a dedicated music profile, a regional calendar presence,
              and a simple way to keep fans current on what is happening on stage.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/artists?type=venue"
                className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black uppercase tracking-wider text-accent-contrast transition hover:bg-accent"
              >
                Find & claim your venue
              </Link>
              <Link
                href="/venue-signup"
                className="inline-flex items-center justify-center rounded-full border border-accent/40 px-6 py-3 text-sm font-black uppercase tracking-wider text-accent transition hover:border-accent hover:text-foreground"
              >
                Create a new venue page
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted">
              {COMMUNITY_ARTIST_ACCESS_LABEL}. Find the existing venue listing first. Ownership requests are reviewed without taking the public listing offline.
            </p>
          </div>

          <div className="agg-corner-frame border border-accent/40 bg-gradient-to-br from-[#171a12] via-surface to-[#11130e] p-6 shadow-2xl shadow-black/5">
            <div className="rounded-3xl border border-line bg-surface p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/40 bg-accent/10 text-accent">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-link">Venue profile</p>
                  <h2 className="text-xl font-semibold text-foreground">Built for music rooms</h2>
                </div>
              </div>
              <div className="mt-6 space-y-4 text-sm text-foreground">
                <p>
                  Find your venue in the directory and request ownership. After verification, update its info and import your schedule using the same page and existing event links.
                </p>
                <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4">
                  <p className="flex items-center gap-2 font-semibold text-link">
                    <Share2 className="h-4 w-4" />
                    Website calendar embed
                  </p>
                  <p className="mt-2 text-link">
                    Put your approved Alpine venue schedule on your own website. Edit a show once and keep both calendars current.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-2">
            {venueTools.map(({ title, description, icon: Icon }) => (
              <article key={title} className="rounded-3xl border border-line bg-subtle p-6">
                <Icon className="h-6 w-6 text-link" />
                <h2 className="mt-4 text-xl font-semibold text-foreground">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
