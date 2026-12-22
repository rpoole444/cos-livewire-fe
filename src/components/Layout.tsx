import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import { useRouter } from "next/router";

// Existing signed-in CRUD/print routes retain their tested contrast until
// their forms have been validated separately in both themes.
const LEGACY_ROUTES = ["/admin", "/AdminService", "/AdminUsersPage", "/UserProfile", "/EditEventPage", "/artist-signup", "/artists/edit", "/events/edit", "/eventSubmission", "/profile", "/venue-signup", "/upgrade", "/unsubscribe", "/weekly-poster"];

type LayoutProps = {
  children: React.ReactNode;
};

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { pathname } = useRouter();
  const legacy = LEGACY_ROUTES.some(route => pathname === route || pathname.startsWith(route + "/"));
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-foreground">
      <SiteHeader />
      <main className={`flex-1 ${legacy ? "agg-legacy-content" : ""}`}>{children}</main>
      <SiteFooter />
    </div>
  );
};

export default Layout;
