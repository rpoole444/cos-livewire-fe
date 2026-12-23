import { GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getEvents } from "@/lib/api";
import EventDetailCard from "@/components/EventDetailCard";
import WelcomeUser from "@/components/WelcomeUser";
import UpcomingShows from "@/components/UpcomingShows";
import EventQualityChecklist from "@/components/EventQualityChecklist";
import LoginForm from "@/components/login";
import RegistrationForm from "@/components/registration";
import { Artist, Event } from "@/interfaces/interfaces";
import { useAuth } from "@/context/AuthContext";
import { FaFacebookF, FaTwitter, FaLink, FaLocationArrow, FaShareAlt } from "react-icons/fa";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { SaveShowButton } from "@/components/FanActions";
import { buildCalendarExport } from "@/util/calendarExport";
import { useRouter } from "next/router";
import { deleteEvent, fetchEventDetailsBySlug } from "@/lib/api";
import { canDeleteEvent, canManageEvent } from "@/util/eventPermissions";
import { shouldShowPublicClaimCta } from "@/util/eventTrust";
import { buildEventDateTime, parseLocalDayjs } from "@/util/dateHelper";
import { getEventMapAddress, getGoogleMapsUrl } from "@/util/eventLocation";
import { buildBreadcrumbJsonLd, buildEventJsonLd } from "@/lib/seo";
import dayjs from "dayjs";

type EventClaimStatus = {
  id: number;
  event_id: number;
  artist_profile_id: number;
  claim_type?: "artist" | "venue";
  status: "pending" | "approved" | "rejected";
  event_title: string;
  event_slug: string;
  artist_display_name: string;
  profile_display_name?: string;
  profile_type?: "artist" | "venue" | "promoter";
  admin_notes?: string | null;
};

interface Props {
  event: Event;
  events: Event[];
}

const EventDetailPage = ({ event, events }: Props) => {
  const { user } = useAuth();
  const [currentEvent, setCurrentEvent] = useState<Event>(event);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [managedProfiles, setManagedProfiles] = useState<Artist[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<number | "">("");
  const [selectedVenueProfileId, setSelectedVenueProfileId] = useState<number | "">("");
  const [claimIntent, setClaimIntent] = useState<"artist" | "venue">("artist");
  const [claimStatus, setClaimStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [claimMessage, setClaimMessage] = useState("");
  const [claimImageHint, setClaimImageHint] = useState<string | null>(null);
  const [myClaims, setMyClaims] = useState<EventClaimStatus[]>([]);
  const router = useRouter();
  const canManage = canManageEvent(user, currentEvent);
  const canDelete = canDeleteEvent(user, currentEvent);
  const artistProfiles = useMemo(
    () => managedProfiles.filter((profile) => (profile.profile_type || "artist") === "artist"),
    [managedProfiles],
  );
  const venueProfiles = useMemo(
    () => managedProfiles.filter((profile) => profile.profile_type === "venue"),
    [managedProfiles],
  );
  const linkedManagedVenueProfile = useMemo(
    () => venueProfiles.find((profile) => Number(profile.id) === Number(currentEvent.venue_profile_id)),
    [currentEvent.venue_profile_id, venueProfiles],
  );
  const alreadyClaimedByViewer = Boolean(
    user && currentEvent.claimed_artist?.user_id === user.id,
  );
  const canRequestArtistClaim = shouldShowPublicClaimCta(currentEvent);
  const canRequestVenueClaim = !currentEvent.venue_profile_id;
  const canRequestAnyClaim = canRequestArtistClaim || canRequestVenueClaim;
  const eventClaimsForViewer = useMemo(
    () => myClaims.filter((claim) => Number(claim.event_id) === Number(currentEvent.id)),
    [currentEvent.id, myClaims],
  );
  const pendingArtistClaimForViewer = eventClaimsForViewer.find(
    (claim) => claim.status === "pending" && (claim.claim_type || "artist") === "artist",
  );
  const pendingVenueClaimForViewer = eventClaimsForViewer.find(
    (claim) => claim.status === "pending" && claim.claim_type === "venue",
  );
  const rejectedArtistClaimForViewer = eventClaimsForViewer.find(
    (claim) => claim.status === "rejected" && (claim.claim_type || "artist") === "artist",
  );
  const rejectedVenueClaimForViewer = eventClaimsForViewer.find(
    (claim) => claim.status === "rejected" && claim.claim_type === "venue",
  );
  const pageTitle = currentEvent?.title
    ? `${currentEvent.title} – Event Details – Alpine Groove Guide`
    : "Event Details – Alpine Groove Guide";
  const siteBaseUrl = "https://app.alpinegrooveguide.com";
  const eventUrl = `${siteBaseUrl}/eventRouter/${currentEvent.slug}`;
  const authRedirect = `/eventRouter/${currentEvent.slug}`;
  const loginClaimHref = `/LoginPage?redirect=${encodeURIComponent(authRedirect)}`;
  const artistSignupClaimHref = `/artist-signup?type=artist&redirect=${encodeURIComponent(authRedirect)}`;
  const venueSignupClaimHref = `/artist-signup?type=venue&displayName=${encodeURIComponent(currentEvent.venue_name || "")}&source=event-claim&redirect=${encodeURIComponent(authRedirect)}`;
  const defaultSocialImage = `${siteBaseUrl}/alpine_groove_guide_favicon.png`;
  const rawEventImage = currentEvent.display_image_url || currentEvent.poster;
  const eventImage =
    rawEventImage && rawEventImage.trim() && !["tbd", "tba", "none", "null"].includes(rawEventImage.trim().toLowerCase())
      ? rawEventImage.startsWith("http")
        ? rawEventImage
        : `${siteBaseUrl}${rawEventImage}`
      : defaultSocialImage;
  const eventDescription = currentEvent.description
    ? currentEvent.description.slice(0, 180)
    : [
        currentEvent.venue_name || currentEvent.location,
        currentEvent.date
          ? (() => {
              const parsed = parseLocalDayjs(currentEvent.date);
              return parsed.isValid() ? parsed.format("MMMM D, YYYY") : null;
            })()
          : null,
      ].filter(Boolean).join(" • ") || "Discover this Front Range live music event on Alpine Groove Guide.";
  const toExternalHref = (value?: string | null) => {
    const trimmed = String(value || "").trim();
    if (!trimmed) return null;
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };
  const venueDisplayName =
    currentEvent.venue_profile_display_name ||
    currentEvent.venue_name ||
    currentEvent.location ||
    "Venue TBA";
  const venueProfileHref = currentEvent.venue_profile_slug ? `/artists/${currentEvent.venue_profile_slug}` : null;
  const venueWebsiteHref = toExternalHref(currentEvent.venue_profile_website);
  const artistProfileHref = currentEvent.claimed_artist?.slug ? `/artists/${currentEvent.claimed_artist.slug}` : null;
  const artistWebsiteHref = toExternalHref(currentEvent.claimed_artist?.website);
  const eventInfoHref = toExternalHref(currentEvent.website_link || currentEvent.website);
  const mapsUrl = getGoogleMapsUrl(currentEvent);
  const calendarFile = buildCalendarExport(currentEvent, getEventMapAddress(currentEvent));
  const downloadCalendar = () => {
    if (!calendarFile) return;
    const url = URL.createObjectURL(new Blob([calendarFile], { type: 'text/calendar;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${currentEvent.slug}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const missingKeyDetails = [
    !currentEvent.poster && !currentEvent.display_image_url ? "poster" : null,
    !currentEvent.website_link ? "ticket link" : null,
    !currentEvent.description ? "description" : null,
    !currentEvent.claimed_artist ? "artist profile" : null,
    !currentEvent.venue_profile_id ? "venue profile" : null,
  ].filter(Boolean);
  const eventJsonLd = buildEventJsonLd(currentEvent);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Alpine Groove Guide", url: siteBaseUrl },
    { name: "Events", url: siteBaseUrl },
    { name: currentEvent.title, url: eventUrl },
  ]);

  useEffect(() => {
    setCurrentEvent(event);
  }, [event]);

  useEffect(() => {
    if (!user) {
      setManagedProfiles([]);
      setSelectedProfileId("");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [profileRes, claimsRes] = await Promise.all([
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/artists/mine`, { credentials: "include" }),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/events/claims/mine`, { credentials: "include" }),
        ]);
        if (!profileRes.ok) return;
        const data = await profileRes.json();
        const claimsData = claimsRes.ok ? await claimsRes.json() : [];
        const profiles = Array.isArray(data.profiles) ? data.profiles : [];
        if (!cancelled) {
          setManagedProfiles(profiles);
          setMyClaims(Array.isArray(claimsData) ? claimsData : []);
          const firstArtist = profiles.find((profile: Artist) => (profile.profile_type || "artist") === "artist");
          const firstVenue = profiles.find((profile: Artist) => profile.profile_type === "venue");
          setSelectedProfileId(firstArtist?.id || "");
          setSelectedVenueProfileId(firstVenue?.id || "");
        }
      } catch (error) {
        console.error("Unable to load managed profiles", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const switchAuthMode = () => {
    setAuthMode((prev) => (prev === "login" ? "register" : "login"));
  };

  const getDirections = () => {
    if (!mapsUrl) return;
    window.open(mapsUrl, "_blank");
  };

  const handleClaimEvent = async (claimType: "artist" | "venue") => {
    const selectedId = claimType === "venue" ? selectedVenueProfileId : selectedProfileId;
    if (!selectedId) {
      setClaimStatus("error");
      setClaimMessage(
        claimType === "venue"
          ? "Choose the venue profile that should claim this event."
          : "Choose the artist profile that should claim this event.",
      );
      return;
    }

    try {
      setClaimIntent(claimType);
      setClaimStatus("loading");
      setClaimMessage("");
      setClaimImageHint(null);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/events/${currentEvent.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ artist_profile_id: selectedId, claim_type: claimType }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Unable to claim this event.");
      }

      setCurrentEvent((prev) => ({
        ...prev,
        ...data.event,
      }));
      if (data.claim) {
        const selectedProfile = managedProfiles.find((profile) => Number(profile.id) === Number(selectedId));
        setMyClaims((prev) => [
          {
            ...data.claim,
            event_title: currentEvent.title,
            event_slug: currentEvent.slug,
            artist_display_name: selectedProfile?.display_name || "Your profile",
            profile_display_name: selectedProfile?.display_name || "Your profile",
            profile_type: selectedProfile?.profile_type,
          },
          ...prev.filter((claim) => Number(claim.id) !== Number(data.claim.id)),
        ]);
      }
      setClaimStatus("success");
      setClaimMessage(
        data.prompt ||
          "Claim request sent. Once an admin approves it, you can edit this event and make the listing stronger.",
      );
      setClaimImageHint(data.image_hint || null);
    } catch (error) {
      setClaimStatus("error");
      setClaimMessage(error instanceof Error ? error.message : "Unable to claim this event.");
    }
  };

  const handleDeleteEvent = async () => {
    if (!confirm("Are you sure you want to delete this event?")) return;

    try {
      await deleteEvent(currentEvent.id);
      router.push("/");
    } catch (err) {
      console.error("Failed to delete event", err);
      alert("Unable to delete that event. Please try again.");
    }
  };

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={eventDescription} />
        <meta property="og:site_name" content="Alpine Groove Guide" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={eventDescription} />
        <meta property="og:type" content="event" />
        <meta property="og:url" content={eventUrl} />
        <meta property="og:image" content={eventImage} />
        <meta property="og:image:secure_url" content={eventImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="628" />
        <meta property="og:image:alt" content={`${currentEvent.title} on Alpine Groove Guide`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={eventDescription} />
        <meta name="twitter:image" content={eventImage} />
        <link rel="canonical" href={eventUrl} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      </Head>

      <div className="relative min-h-screen bg-canvas text-foreground">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.12),_transparent_55%)]" />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 lg:flex-row lg:gap-12 lg:py-16">
          <section className="flex-1 space-y-6">
            <Link href="/" className="text-sm text-link underline-offset-4 hover:text-link hover:underline">
              ← Back to all events
            </Link>
            <EventDetailCard event={currentEvent} user={user} expandDescription />
            {currentEvent.is_approved && (
              <section aria-label="Your plans" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <SaveShowButton show={{
                    id: currentEvent.id,
                    slug: currentEvent.slug,
                    title: currentEvent.title,
                    startTime: buildEventDateTime(currentEvent.date, currentEvent.start_time),
                    timeKnown: Boolean(currentEvent.start_time),
                    venueName: venueDisplayName,
                    city: currentEvent.venue_profile_city || currentEvent.location || null,
                    region: currentEvent.region || null,
                    imageUrl: currentEvent.display_image_url || currentEvent.poster || null,
                  }} />
                  {calendarFile && (
                    <button type="button" onClick={downloadCalendar}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-foreground hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent">
                      <CalendarPlus size={19} aria-hidden="true" />
                      Add to calendar (.ics)
                    </button>
                  )}
                  <Link href="/saved" className="rounded-md px-2 py-2 text-sm font-semibold text-link hover:underline">View saved shows</Link>
                </div>
                <p className="mt-2 text-xs text-muted">Saved shows stay in this browser. No account needed.{!currentEvent.start_time && calendarFile ? ' The calendar file includes the date only because the show time is not confirmed.' : ''}</p>
              </section>
            )}
            <section className="rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-black/5 sm:p-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Profiles + links</p>
                  <h2 className="mt-2 text-2xl font-semibold text-foreground">Connect the dots</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentEvent.claimed_artist ? (
                    <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-link">
                      Claimed by artist
                    </span>
                  ) : currentEvent.source ? (
                    <span className="rounded-full border border-warning/50 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
                      Imported listing
                    </span>
                  ) : (
                    <span className="rounded-full border border-accent/40 bg-subtle px-3 py-1 text-xs font-semibold text-link">
                      Community submitted
                    </span>
                  )}
                  {currentEvent.venue_profile_id && (
                    <span className="rounded-full border border-accent/40 bg-subtle px-3 py-1 text-xs font-semibold text-link">
                      Venue linked
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-line bg-subtle p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-link">Venue</p>
                  <h3 className="mt-2 text-xl font-semibold text-foreground">{venueDisplayName}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {venueProfileHref ? (
                      <Link href={venueProfileHref} className="rounded-full border border-accent/40 px-3 py-1.5 text-xs font-semibold text-link transition hover:bg-subtle">
                        View AGG venue page
                      </Link>
                    ) : (
                      <Link href={venueSignupClaimHref} className="rounded-full border border-accent/40 px-3 py-1.5 text-xs font-semibold text-link transition hover:bg-subtle">
                        Claim this venue
                      </Link>
                    )}
                    {venueWebsiteHref && (
                      <a href={venueWebsiteHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-line">
                        Venue website
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-subtle p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-link">Artist</p>
                  <h3 className="mt-2 text-xl font-semibold text-foreground">
                    {currentEvent.claimed_artist?.display_name || currentEvent.title}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {artistProfileHref ? (
                      <Link href={artistProfileHref} className="rounded-full border border-accent/40 px-3 py-1.5 text-xs font-semibold text-link transition hover:bg-accent/10">
                        View AGG artist page
                      </Link>
                    ) : (
                      <a href="#claim-listing" className="rounded-full border border-accent/40 px-3 py-1.5 text-xs font-semibold text-link transition hover:bg-accent/10">
                        Claim this event
                      </a>
                    )}
                    {artistWebsiteHref && (
                      <a href={artistWebsiteHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-line">
                        Artist website
                      </a>
                    )}
                    {eventInfoHref && (
                      <a href={eventInfoHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-accent/40 px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/10">
                        Event / tickets
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {missingKeyDetails.length > 0 && (
                <div className="mt-5 rounded-2xl border border-warning/50 bg-warning/10 p-4 text-sm text-warning">
                  <p className="font-semibold">This listing could use more detail.</p>
                  <p className="mt-1 text-warning">
                    Missing: {missingKeyDetails.join(", ")}. Artists and venues can claim or improve this listing so fans get the best version of the show.
                  </p>
                  <a href="#claim-listing" className="mt-3 inline-flex rounded-lg bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-200">
                    Improve this listing
                  </a>
                </div>
              )}
            </section>

            <section id="claim-listing" className="scroll-mt-24 rounded-3xl border border-accent/40 bg-gradient-to-br from-accent/10 via-surface to-surface p-6 shadow-xl shadow-black/5 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-link">Claim / improve listing</p>
              {currentEvent.claimed_artist && currentEvent.venue_profile_id ? (
                <div className="mt-3 space-y-3">
                  <h2 className="text-xl font-semibold text-foreground">
                    Connected to {currentEvent.claimed_artist.display_name}
                  </h2>
                  <p className="text-sm text-foreground">
                    This event is attached to the artist profile and will appear on that artist&apos;s schedule and embeds.
                  </p>
                  {alreadyClaimedByViewer && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4 text-sm text-link">
                        <p className="font-semibold">Claim approved.</p>
                        <p className="mt-1">You can now edit this listing and make it stronger.</p>
                      </div>
                      <Link
                        href={`/events/edit/${currentEvent.id}`}
                        className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast transition hover:bg-accent"
                      >
                        Improve this listing
                      </Link>
                    </div>
                  )}
                </div>
              ) : user && canRequestAnyClaim ? (
                <div className="mt-3 space-y-4">
                  <h2 className="text-2xl font-semibold text-foreground">Claim this listing</h2>
                  <p className="text-sm text-foreground">
                    Claim this listing to update the poster, ticket link, description, lineup, time, and event details.
                    Artist claims go through admin review so the public calendar stays trustworthy.
                  </p>
                  <div className="grid gap-2 rounded-2xl border border-line bg-surface p-4 text-xs text-foreground sm:grid-cols-3">
                    <span><strong className="block text-link">1. Request</strong>Select your artist profile.</span>
                    <span><strong className="block text-link">2. Admin approves</strong>This prevents bad claims.</span>
                    <span><strong className="block text-link">3. Improve</strong>Make the listing stronger.</span>
                  </div>
                  {!canRequestArtistClaim && currentEvent.claimed_artist ? (
                    <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4 text-sm text-link">
                      <p className="font-semibold">Artist connected.</p>
                      <p className="mt-1">
                        This event is attached to {currentEvent.claimed_artist.display_name}. Venue managers can still claim the venue side if needed.
                      </p>
                    </div>
                  ) : pendingArtistClaimForViewer ? (
                    <div className="rounded-2xl border border-warning/50 bg-warning/10 p-4 text-sm text-warning">
                      <p className="font-semibold">Artist claim pending.</p>
                      <p className="mt-1">
                        Your request for {pendingArtistClaimForViewer.profile_display_name || pendingArtistClaimForViewer.artist_display_name} is waiting for admin approval.
                      </p>
                    </div>
                  ) : claimStatus === "success" ? (
                    <div className={`rounded-2xl border border-accent/40 bg-subtle p-4 text-sm text-link ${claimIntent === "artist" ? "" : "hidden"}`}>
                      Your claim request is waiting for admin approval.
                    </div>
                  ) : artistProfiles.length > 0 ? (
                    <div className="space-y-3">
                      <label className="block text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                        Artist profile
                      </label>
                      <select
                        value={selectedProfileId}
                        onChange={(e) => setSelectedProfileId(e.target.value ? Number(e.target.value) : "")}
                        className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                      >
                        <option value="">Choose artist profile</option>
                        {artistProfiles.map((profile) => (
                          <option key={profile.id} value={profile.id}>
                            {profile.display_name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleClaimEvent("artist")}
                        disabled={claimStatus === "loading" && claimIntent === "artist"}
                        className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-3 text-sm font-black text-accent-contrast shadow-lg shadow-emerald-500/20 transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        {claimStatus === "loading" && claimIntent === "artist" ? "Sending claim…" : "Claim as artist"}
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-line bg-surface p-4 text-sm text-foreground">
                      You need an artist profile before you can claim gigs.
                      <Link href={artistSignupClaimHref} className="ml-2 font-semibold text-link hover:text-link">
                        Create an artist page
                      </Link>
                    </div>
                  )}
                  <div className="rounded-2xl border border-accent/40 bg-subtle p-4 text-sm text-link">
                    <p className="font-semibold">Do you manage this venue?</p>
                    <p className="mt-1 text-link">
                      Venue managers can connect a venue profile, keep room details current, and edit linked venue events.
                    </p>
                    <div className="mt-3 space-y-3">
                      {!canRequestVenueClaim && currentEvent.venue_profile_id ? (
                        <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-link">
                          <p className="font-semibold">Venue connected.</p>
                          <p className="mt-1 text-link">
                            This event is already linked to a venue profile.
                          </p>
                        </div>
                      ) : pendingVenueClaimForViewer ? (
                        <div className="rounded-xl border border-warning/50 bg-warning/10 p-3 text-warning">
                          <p className="font-semibold">Venue claim pending.</p>
                          <p className="mt-1 text-warning">
                            Your request for {pendingVenueClaimForViewer.profile_display_name || pendingVenueClaimForViewer.artist_display_name} is waiting for admin approval.
                          </p>
                        </div>
                      ) : linkedManagedVenueProfile ? (
                        <Link
                          href={`/artists/edit/${linkedManagedVenueProfile.slug}`}
                          className="inline-flex items-center justify-center rounded-lg border border-accent/40 px-4 py-2 text-xs font-semibold text-link transition hover:bg-subtle"
                        >
                          Manage venue profile
                        </Link>
                      ) : venueProfiles.length > 0 ? (
                        <div className="space-y-3">
                          <label className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-link">
                            Venue profile
                          </label>
                          <select
                            value={selectedVenueProfileId}
                            onChange={(e) => setSelectedVenueProfileId(e.target.value ? Number(e.target.value) : "")}
                            className="w-full rounded-xl border border-accent/40 bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                          >
                            <option value="">Choose venue profile</option>
                            {venueProfiles.map((profile) => (
                              <option key={profile.id} value={profile.id}>
                                {profile.display_name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleClaimEvent("venue")}
                            disabled={claimStatus === "loading" && claimIntent === "venue"}
                            className="inline-flex w-full items-center justify-center rounded-lg border border-accent/40 px-4 py-2.5 text-xs font-semibold text-link transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                          >
                            {claimStatus === "loading" && claimIntent === "venue" ? "Sending venue claim…" : "Claim as venue"}
                          </button>
                        </div>
                      ) : (
                        <Link
                          href={venueSignupClaimHref}
                          className="inline-flex items-center justify-center rounded-lg border border-accent/40 px-4 py-2 text-xs font-semibold text-link transition hover:bg-subtle"
                        >
                          Create / claim venue page
                        </Link>
                      )}
                      {claimStatus === "success" && claimIntent === "venue" && (
                        <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-link">
                          Your venue claim request is waiting for admin approval.
                        </div>
                      )}
                    </div>
                  </div>
                  {(rejectedArtistClaimForViewer || rejectedVenueClaimForViewer) && (
                    <div className="rounded-2xl border border-danger/50 bg-danger/10 p-4 text-sm text-danger">
                      <p className="font-semibold">Claim rejected.</p>
                      <p className="mt-1">
                        This request was not approved{(rejectedArtistClaimForViewer || rejectedVenueClaimForViewer)?.admin_notes ? `: ${(rejectedArtistClaimForViewer || rejectedVenueClaimForViewer)?.admin_notes}` : "."}
                      </p>
                    </div>
                  )}
                </div>
              ) : !user && canRequestAnyClaim ? (
                <div className="mt-3 space-y-3">
                  <h2 className="text-2xl font-semibold text-foreground">Are you the artist or venue?</h2>
                  <p className="text-sm text-foreground">
                    Log in to claim this listing. Once approved, artists can improve the public listing with the right
                    poster, ticket link, description, lineup, and event details.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Link
                      href={loginClaimHref}
                      className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-black text-accent-contrast transition hover:bg-accent"
                    >
                      Log in to claim
                    </Link>
                    <Link
                      href={artistSignupClaimHref}
                      className="inline-flex items-center justify-center rounded-lg border border-accent/40 px-4 py-2.5 text-sm font-semibold text-link transition hover:bg-accent/10"
                    >
                      Create artist page
                    </Link>
                    <Link
                      href={venueSignupClaimHref}
                      className="inline-flex items-center justify-center rounded-lg border border-accent/40 px-4 py-2.5 text-sm font-semibold text-link transition hover:bg-subtle"
                    >
                      Create venue page
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-line bg-surface p-4 text-sm text-foreground">
                  This listing is already connected or verified. Admins and approved profile owners can keep it updated.
                </div>
              )}
              {claimMessage && (
                <div
                  className={`mt-4 rounded-2xl border p-4 text-sm ${
                    claimStatus === "error"
                      ? "border-danger/50 bg-danger/10 text-danger"
                      : "border-accent/40 bg-accent/10 text-link"
                  }`}
                >
                  <p>{claimMessage}</p>
                  {claimImageHint && <p className="mt-2 font-semibold">{claimImageHint}</p>}
                </div>
              )}
            </section>
            {canManage && (
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/events/edit/${currentEvent.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-accent/40 px-4 py-2.5 text-sm font-semibold text-link transition hover:border-accent hover:text-foreground"
                >
                  <Pencil className="h-4 w-4" />
                  Edit event
                </Link>
                {canDelete && (
                  <button
                    type="button"
                    onClick={handleDeleteEvent}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-danger/50 px-4 py-2.5 text-sm font-semibold text-danger transition hover:border-danger/50 hover:bg-danger/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete event
                  </button>
                )}
              </div>
            )}
            {canManage && <EventQualityChecklist event={currentEvent} canEdit />}

            {currentEvent.description && (
              <section className="rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-black/5 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">About this show</p>
                <p className="mt-3 text-sm leading-relaxed text-foreground whitespace-pre-line">{currentEvent.description}</p>
              </section>
            )}

            <section className="rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-black/5 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Spread the word</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {mapsUrl && (
                  <button
                    onClick={getDirections}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast shadow-lg shadow-emerald-500/40 transition hover:-translate-y-[1px] hover:bg-accent active:translate-y-0 sm:flex-none"
                  >
                    <FaLocationArrow /> Get directions
                  </button>
                )}
                <button
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: currentEvent.title,
                        text: currentEvent.description?.slice(0, 100),
                        url: `https://app.alpinegrooveguide.com/share/${currentEvent.slug}`,
                      });
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/40 hover:bg-subtle"
                >
                  <FaShareAlt /> Share
                </button>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    `https://app.alpinegrooveguide.com/share/${currentEvent.slug}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/40 hover:bg-subtle"
                >
                  <FaFacebookF /> Facebook
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                    `https://app.alpinegrooveguide.com/share/${currentEvent.slug}`,
                  )}&text=${encodeURIComponent(currentEvent.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/40 hover:bg-subtle"
                >
                  <FaTwitter /> Share on X
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`https://app.alpinegrooveguide.com/share/${currentEvent.slug}`);
                    alert("Link copied to clipboard!");
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/40 hover:bg-subtle"
                >
                  <FaLink /> Copy link
                </button>
              </div>
            </section>
          </section>

          <aside className="w-full space-y-6 lg:w-[360px]">
            {user ? (
              <div className="space-y-6">
                <WelcomeUser />
                <UpcomingShows
                  user={user}
                  userGenres={
                    Array.isArray(user.top_music_genres)
                      ? user.top_music_genres
                      : JSON.parse(user.top_music_genres || "[]")
                  }
                  events={events}
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-black/5">
                {authMode === "login" ? (
                  <div className="space-y-6">
                    <div className="space-y-2 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-link">
                        Alpine Groove Guide
                      </p>
                      <h2 className="text-xl font-semibold text-foreground">Welcome back</h2>
                      <p className="text-sm text-muted">
                        Sign in to manage your account and contribute shows or public profiles. Save shows on this browser without signing in.
                      </p>
                    </div>
                    <LoginForm setAuthMode={switchAuthMode} />
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="space-y-2 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-link">
                        Alpine Groove Guide
                      </p>
                      <h2 className="text-xl font-semibold text-foreground">Create an account</h2>
                      <p className="text-sm text-muted">
                        Create a free account to contribute shows or set up an artist, venue or promoter page.
                      </p>
                    </div>
                    <RegistrationForm setAuthMode={switchAuthMode} />
                  </div>
                )}
                <button
                  onClick={switchAuthMode}
                  className="mt-6 w-full text-center text-xs text-link underline-offset-2 hover:text-link hover:underline"
                >
                  {authMode === "login" ? "Need an account? Register" : "Already have an account? Login"}
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
};

export const getServerSideProps: GetServerSideProps = async (context) => {
  const slug = context.params?.slug;

  if (!slug || typeof slug !== "string") {
    console.warn("Invalid or missing event slug:", slug);
    return { notFound: true };
  }

  try {
    const event = await fetchEventDetailsBySlug(slug);
    const allEvents = await getEvents({
      from: dayjs().format("YYYY-MM-DD"),
      to: dayjs().add(18, "month").format("YYYY-MM-DD"),
      limit: 250,
    });

    if (!event || typeof event.id !== "number") {
      console.warn("Invalid event response");
      return { notFound: true };
    }

    return {
      props: {
        event,
        events: allEvents.filter((e: Event) => e.is_approved),
      },
    };
  } catch (err) {
    console.error("getServerSideProps failed:", err);
    return { notFound: true };
  }
};

export default EventDetailPage;
