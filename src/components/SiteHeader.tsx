import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import BrandMark from "./BrandMark";
import { useTheme, ThemeChoice } from "./ThemeProvider";

const primaryLinks = [
  { href: "/", label: "Events" },
  { href: "/this-week", label: "This week" },
  { href: "/artists", label: "Directory" },
  { href: "/saved", label: "Saved" },
];
const secondaryLinks = [
  { href: "/for-artists", label: "For artists" },
  { href: "/for-venues", label: "For venues" },
  { href: "/for-promoters", label: "For promoters" },
  { href: "/eventSubmission", label: "Submit a show" },
  { href: "/about", label: "About AGG" },
];

function ThemeSelect() {
  const { choice, setChoice } = useTheme();
  return (
    <label className="inline-flex items-center">
      <span className="sr-only">Color theme</span>
      <select aria-label="Color theme" value={choice} onChange={e => setChoice(e.target.value as ThemeChoice)}
        className="max-w-[84px] rounded-full border border-line bg-subtle px-2 py-2.5 text-xs font-bold text-foreground sm:max-w-none sm:px-3 sm:text-sm">
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}

const SiteHeader = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [contributorOpen, setContributorOpen] = useState(false);
  const contributorRef = useRef<HTMLDivElement>(null);
  const contributorButton = useRef<HTMLButtonElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);

  const closeMenus = () => { setMenuOpen(false); setContributorOpen(false); };
  useEffect(() => { closeMenus(); }, [router.asPath]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (contributorOpen) { setContributorOpen(false); contributorButton.current?.focus(); }
        if (menuOpen) { setMenuOpen(false); mobileButton.current?.focus(); }
      }
    };
    const pointer = (e: MouseEvent) => {
      if (!contributorRef.current?.contains(e.target as Node)) setContributorOpen(false);
    };
    const media = window.matchMedia('(min-width: 1120px)');
    const resize = () => closeMenus();
    document.addEventListener('keydown', key);
    document.addEventListener('click', pointer);
    media.addEventListener('change', resize);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('click', pointer);
      media.removeEventListener('change', resize);
    };
  }, [menuOpen, contributorOpen]);
  const isActive = (href: string) => href === "/" ? router.pathname === "/" : router.pathname.startsWith(href);
  const handleLogout = async () => {
    try { await logout(); closeMenus(); await router.replace("/"); }
    catch (err) { console.error("Logout error:", err); }
  };
  const navLink = (href: string, label: string, mobile = false) => (
    <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
      onClick={closeMenus}
      className={`rounded-md px-2 py-2 font-semibold transition hover:bg-subtle hover:text-accent ${mobile ? "text-base" : "text-sm whitespace-nowrap"} ${isActive(href) ? "text-accent" : "text-foreground"}`}>
      {label}
    </Link>
  );
  const authLinks = (mobile = false) => (
    <div className={`flex items-center gap-3 ${mobile ? "flex-wrap border-t border-line pt-3" : ""}`}>
      {user ? (
        <><Link href="/profile" onClick={closeMenus} className="rounded-lg bg-accent px-3 py-2.5 text-sm font-bold text-accent-contrast">Profile</Link>
        <button onClick={handleLogout} className="text-sm font-semibold text-foreground hover:underline">Log out</button></>
      ) : (
        <><Link href="/LoginPage" onClick={closeMenus} className="text-sm font-semibold text-foreground hover:underline">Log in</Link>
        <Link href="/RegisterPage" onClick={closeMenus} className="rounded-lg bg-accent px-3 py-2.5 text-sm font-bold text-accent-contrast">Join</Link></>
      )}
    </div>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface text-foreground">
      <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" onClick={closeMenus} className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <BrandMark className="h-9 w-9 shrink-0 sm:h-12 sm:w-12"/>
          <span className="block">
            <span className="block text-[13px] font-extrabold leading-tight sm:text-[21px]">Alpine Groove Guide</span>
            <span className="block text-[10px] text-muted sm:text-xs">Colorado live music</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 min-[1120px]:flex xl:gap-4">
          {primaryLinks.map(({ href, label }) => navLink(href, label))}
          <div ref={contributorRef} className="relative">
            <button ref={contributorButton} type="button" aria-expanded={contributorOpen} aria-controls="agg-contributor-menu" onClick={() => setContributorOpen(prev => !prev)}
              className="flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-2 text-sm font-semibold hover:bg-subtle">For musicians <ChevronDown size={15} /></button>
            {contributorOpen && (
              <div id="agg-contributor-menu" className="absolute right-0 top-full mt-2 flex min-w-[180px] flex-col rounded-xl border border-line bg-surface p-2 shadow-lg">
                {secondaryLinks.map(({ href, label }) => navLink(href,label))}
              </div>
            )}
          </div>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <ThemeSelect />
          <div className="hidden min-[1120px]:block">{authLinks()}</div>
          <button type="button" ref={mobileButton} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line text-foreground min-[1120px]:hidden"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="agg-mobile-navigation" onClick={() => setMenuOpen(prev => !prev)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <div id="agg-mobile-navigation" className="border-t border-line bg-surface px-4 py-4 min-[1120px]:hidden">
          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {[...primaryLinks, ...secondaryLinks].map(({ href,label }) => navLink(href,label,true))}
          </nav>
          <div className="mt-2">{authLinks(true)}</div>
        </div>
      )}
    </header>
  );
};
export default SiteHeader;
