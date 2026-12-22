// pages/404.tsx
import Link from 'next/link';
import Head from 'next/head';

export default function Custom404() {
  return (
    <>
      <Head>
        <title>Page Not Found | Alpine Groove Guide</title>
      </Head>
      <div className="relative min-h-screen bg-canvas px-6 py-16 text-foreground">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(224,184,97,0.16),_transparent_58%)]" />
        <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.32em] text-link">Alpine Groove Guide</p>
          <h1 className="mt-4 font-serif text-7xl font-bold text-accent">404</h1>
          <p className="mt-4 text-2xl font-semibold text-foreground">This page missed the set.</p>
          <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
            The link may have moved, been deleted, or never existed. Head back to the calendar and find the next show.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black uppercase tracking-wider text-accent-contrast transition hover:bg-accent"
            >
              Back to calendar
            </Link>
            <Link
              href="/artists"
              className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-foreground transition hover:border-accent hover:text-foreground"
            >
              Browse directory
            </Link>
          </div>
        </main>
      </div>
    </>
  );
}
