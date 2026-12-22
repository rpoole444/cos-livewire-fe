import Head from "next/head";
import Link from "next/link";

const ContactPage = () => {
  return (
    <>
      <Head>
        <title>Contact – Alpine Groove Guide</title>
      </Head>
      <div className="relative min-h-screen bg-canvas px-6 py-16 text-foreground">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.16),_transparent_58%)]" />
        <main className="mx-auto max-w-3xl">
          <section className="rounded-3xl border border-line bg-subtle p-8 shadow-2xl shadow-black/5">
            <p className="text-[11px] font-black uppercase tracking-[0.32em] text-link">Contact</p>
            <h1 className="mt-3 text-3xl font-bold text-foreground sm:text-4xl">Need help with Alpine Groove Guide?</h1>
            <p className="mt-4 text-sm leading-6 text-foreground">
              Send event corrections, profile questions, venue claim notes, or partnership ideas. Keep it specific and
              include links when you can.
            </p>
            <a
              href="mailto:support@alpinegrooveguide.com"
              className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-black uppercase tracking-wider text-accent-contrast transition hover:bg-accent"
            >
              Email support
            </a>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/eventSubmission"
              className="rounded-2xl border border-line bg-subtle p-5 transition hover:border-accent/40"
            >
              <p className="font-semibold text-foreground">Submit a show</p>
              <p className="mt-2 text-sm text-muted">Add a public event to the review queue.</p>
            </Link>
            <Link
              href="/artists"
              className="rounded-2xl border border-line bg-subtle p-5 transition hover:border-accent/40"
            >
              <p className="font-semibold text-foreground">Find a profile</p>
              <p className="mt-2 text-sm text-muted">Browse artists, venues, and promoter pages.</p>
            </Link>
          </section>
        </main>
      </div>
    </>
  );
};

export default ContactPage;
