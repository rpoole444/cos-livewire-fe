import Link from "next/link";
import BrandMark from "./BrandMark";

const SiteFooter = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 text-xs text-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <BrandMark className="h-12 w-12" />
          <div>
            <p className="agg-display text-sm font-semibold text-accent">Alpine Groove Guide</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted">Local music. Human-curated.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/about" className="transition hover:text-accent">
            About Alpine Groove Guide
          </Link>
          <Link href="/terms" className="transition hover:text-accent">
            Terms
          </Link>
          <Link href="/privacy" className="transition hover:text-accent">
            Privacy
          </Link>
          <Link href="/contact" className="transition hover:text-accent">
            Contact
          </Link>
        </div>
        <div className="text-[11px] text-muted sm:text-xs">
          © {year} Alpine Groove Guide. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
