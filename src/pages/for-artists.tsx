import Head from 'next/head';
import Link from 'next/link';
import { BarChart3, CalendarDays, ClipboardCheck, Link2, Music2, Share2 } from 'lucide-react';
import { COMMUNITY_ARTIST_ACCESS_LABEL } from '@/util/communityAccess';

const artistTools = [
  {
    title: 'Your free music page',
    description: 'Keep your bio, genre, photos, links, booking contact, and upcoming dates in one artist-friendly page.',
    icon: Music2,
  },
  {
    title: 'Claim imported gigs',
    description: 'When a show is imported from Moondog or another calendar, request a claim so it connects to your profile after admin approval.',
    icon: ClipboardCheck,
  },
  {
    title: 'Embeddable schedule',
    description: 'Put your upcoming shows or Top Picks on your own website without maintaining the same calendar twice.',
    icon: CalendarDays,
  },
  {
    title: 'Better booking materials',
    description: 'Use your profile as a lightweight EPK with booking snapshot details, promo media, and links that help venues say yes faster.',
    icon: Share2,
  },
  {
    title: 'Private profile signals',
    description: 'Owner-only analytics and profile completeness help you understand what fans and bookers are actually clicking.',
    icon: BarChart3,
  },
  {
    title: 'One link for fans and venues',
    description: 'Send a clean Alpine link that points people to confirmed shows, music links, booking info, and your web presence.',
    icon: Link2,
  },
];

export default function ForArtistsPage() {
  return (
    <>
      <Head>
        <title>For Artists – Alpine Groove Guide</title>
        <meta
          name="description"
          content="Create an artist page, claim gigs, and share your upcoming shows across Colorado's Front Range."
        />
      </Head>
      <main className="min-h-screen bg-canvas text-foreground">
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-black uppercase tracking-[0.32em] text-link">For artists</p>
            <h1 className="agg-display mt-4 text-4xl font-semibold text-accent sm:text-5xl">
              Make every gig easier to find, share, and improve.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-foreground sm:text-lg">
              Alpine Groove Guide gives working musicians a public profile, a reviewed show schedule, claim tools for imported listings,
              and simple embeds that keep your own website current.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/artist-signup?type=artist"
                className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black uppercase tracking-wider text-accent-contrast transition hover:bg-accent"
              >
                Create free artist page
              </Link>
              <Link
                href="/artists?type=artist"
                className="inline-flex items-center justify-center rounded-full border border-accent/40 px-6 py-3 text-sm font-black uppercase tracking-wider text-accent transition hover:border-accent hover:text-foreground"
              >
                Find my existing page
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted">
              {COMMUNITY_ARTIST_ACCESS_LABEL}. No credit card required to start.
            </p>
          </div>

          <div className="agg-corner-frame border border-accent/40 bg-gradient-to-br from-[#171a12] via-surface to-[#11130e] p-6 shadow-2xl shadow-black/5">
            <div className="rounded-3xl border border-line bg-surface p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-link">Artist workflow</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">From imported listing to stronger public page</h2>
              <ol className="mt-6 space-y-4 text-sm text-foreground">
                <li><strong className="text-accent">1.</strong> Create your free page or find a listing you already own.</li>
                <li><strong className="text-accent">2.</strong> Find a gig and request to connect it to your artist page.</li>
                <li><strong className="text-accent">3.</strong> The AGG review team verifies the claim.</li>
                <li><strong className="text-accent">4.</strong> Add photos, links and confirmed show details, then share your calendar.</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {artistTools.map(({ title, description, icon: Icon }) => (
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
