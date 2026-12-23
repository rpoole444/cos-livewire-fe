import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Building2, Megaphone, Mic2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import ProfileOwnershipRequest from '@/components/ProfileOwnershipRequest';
import { isTrialActive } from '@/util/isTrialActive';
import { isActivePro } from '@/util/isActivePro';
import { parseMediaInput } from '@/util/parseMediaInput';
import { hasArtistProfileAccess, isCommunityArtistAccessActive } from '@/util/communityAccess';
import { DEFAULT_REGION, MUSIC_REGIONS } from '@/constants/regions';
import {
  type ProfileType, signupType, signupResumePath, signupAfterCreate, eventClaimReturn,
  claimTargetSlug, isValidProfileSlug, profileSlug,
} from '@/util/profileOnboarding';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const topGenres = ['Jazz', 'Rock', 'Pop', 'Hip-Hop', 'R&B', 'Electronic', 'Country', 'Reggae', 'Soul', 'Funk', 'Blues', 'Indie'];
const types = {
  artist: { title: 'Artist or band', label: 'Artist', icon: Mic2, name: 'Artist or band name', help: 'Music, a short bio, and all your upcoming shows.' },
  venue: { title: 'Venue', label: 'Venue', icon: Building2, name: 'Venue name', help: 'Your room, calendar, and booking information.' },
  promoter: { title: 'Promoter or series', label: 'Promoter', icon: Megaphone, name: 'Promoter or series name', help: 'Bring your recurring events together in one place.' },
};
type ExistingProfile = { id?: number; slug?: string; display_name?: string; deleted_at?: string | null; profile_type?: ProfileType; is_approved?: boolean; };
type Provider = 'youtube' | 'soundcloud' | 'bandcamp';
type ArtistSignupPageProps = { initialProfileType?: ProfileType };
const field = 'mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-foreground placeholder:text-muted';
const primary = 'inline-flex items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-contrast disabled:cursor-not-allowed disabled:opacity-50';

function emptyForm(type: ProfileType) {
  return {
    profile_type: type, display_name: '', contact_email: '', bio: '', genres: [] as string[],
    home_region: DEFAULT_REGION, website: '', tip_jar_url: '', embed_youtube: '', embed_soundcloud: '', embed_bandcamp: '',
    venue_address: '', venue_city: '', venue_state: 'Colorado', venue_postal_code: '', venue_phone: '',
    booking_email: '', venue_capacity: '', age_policy: '', venue_stage_size: '', venue_pa_details: '',
    venue_backline: '', venue_load_in: '', venue_parking: '', venue_green_room: '', venue_sound_contact: '', venue_booking_policy: '',
  };
}

export default function ArtistSignupPage({ initialProfileType = 'artist' }: ArtistSignupPageProps) {
  const { user, refreshSession, loading: authLoading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(() => emptyForm(initialProfileType));
  const [customSlug, setCustomSlug] = useState('');
  const [files, setFiles] = useState<Record<string, File | null>>({ profile_image: null, promo_photo: null, stage_plot: null, press_kit: null });
  const [mediaInputs, setMediaInputs] = useState<Record<Provider, string>>({ youtube: '', soundcloud: '', bandcamp: '' });
  const [mediaErrors, setMediaErrors] = useState<Record<Provider, string>>({ youtube: '', soundcloud: '', bandcamp: '' });
  const [existingProfiles, setExistingProfiles] = useState<ExistingProfile[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [choice, setChoice] = useState<'trial' | 'subscribe' | null>(null);
  const [plan, setPlan] = useState<'monthly' | 'annual'>('monthly');
  const source = router.query.source;
  const invite = typeof router.query.invite === 'string' ? router.query.invite : '';
  const claimSlug = claimTargetSlug(router.query);
  const returnTo = eventClaimReturn(router.query.redirect);
  const communityAccess = isCommunityArtistAccessActive();
  const hasAccess = hasArtistProfileAccess(user);
  const trialActive = isTrialActive(user?.trial_ends_at);
  const proActive = isActivePro(user as any);
  const slug = customSlug || profileSlug(form.display_name);
  const isVenue = form.profile_type === 'venue';
  const role = types[form.profile_type];

  useEffect(() => {
    if (!router.isReady || authLoading || user) return;
    const next = signupResumePath(router.query, initialProfileType);
    const params = new URLSearchParams({ redirect: next });
    if (invite) params.set('invite', invite);
    void router.replace(`/RegisterPage?${params.toString()}`);
  }, [authLoading, user, router, initialProfileType, invite]);

  useEffect(() => {
    if (!router.isReady) return;
    const requestedType = signupType(router.query, initialProfileType);
    const displayName = router.query.displayName || router.query.display_name;
    const nextSlug = router.query.slug;
    setForm((previous) => ({
      ...previous,
      profile_type: requestedType,
      display_name: typeof displayName === 'string' && !previous.display_name ? displayName : previous.display_name,
    }));
    if (typeof nextSlug === 'string' && isValidProfileSlug(nextSlug)) setCustomSlug(nextSlug);
  // Only apply URL prefills when Next resolves/changing the handoff, not during typing.
  }, [router.isReady, router.query.type, router.query.profile_type, router.query.displayName, router.query.display_name, router.query.slug, initialProfileType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API}/api/artists/mine`, { credentials: 'include', signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        const profiles: ExistingProfile[] = Array.isArray(data?.profiles) ? data.profiles : data?.artist ? [data.artist] : [];
        if (!controller.signal.aborted) setExistingProfiles(profiles.filter((profile) => !profile.deleted_at));
      } catch { /* Account profile is optional for the new-page form. */ }
    })();
    return () => controller.abort();
  }, [user]);

  // Preserve the existing paid-flow return path if an existing supporter completes checkout.
  useEffect(() => {
    if (!router.isReady || !user || router.query.success !== 'true' || typeof router.query.artist_id !== 'string' || !/^\d+$/.test(router.query.artist_id)) return;
    (async () => {
      try {
        const response = await fetch(`${API}/api/artists/${router.query.artist_id}/publish`, { method: 'PUT', credentials: 'include' });
        if (!response.ok) throw new Error('Publication is not ready. Check your dashboard for the saved profile.');
        await refreshSession();
        void router.replace('/UserProfile?submitted=true');
      } catch (err) { setError(err instanceof Error ? err.message : 'Check your dashboard for profile status.'); }
    })();
  }, [router.isReady, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };
  const fileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, files: selected } = event.target;
    setFiles((previous) => ({ ...previous, [name]: selected?.[0] || null }));
  };
  const toggleGenre = (genre: string) => {
    setForm((previous) => ({
      ...previous,
      genres: previous.genres.includes(genre) ? previous.genres.filter((item) => item !== genre) : previous.genres.length < 4 ? [...previous.genres, genre] : previous.genres,
    }));
  };
  const updateMedia = (provider: Provider, value: string) => {
    setMediaInputs((previous) => ({ ...previous, [provider]: value }));
    const { embedUrl, error: mediaError } = parseMediaInput(value, provider);
    setMediaErrors((previous) => ({ ...previous, [provider]: mediaError }));
    setForm((previous) => ({ ...previous, [`embed_${provider}`]: embedUrl }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || saving || claimSlug) return;
    setError('');
    if (!form.display_name.trim() || !form.contact_email.trim() || !files.profile_image) {
      setError('Enter your page name, public contact email and a photo or logo.');
      return;
    }
    if (!isValidProfileSlug(slug)) {
      setError('Choose a public link using lowercase letters, numbers and hyphens. That link may be reserved.');
      return;
    }
    if (isVenue && (!form.venue_address.trim() || !form.venue_city.trim())) {
      setError('Venue street address and city are required.');
      return;
    }
    if (!hasAccess && !choice) {
      setError('Please choose how you want to publish your page.');
      return;
    }
    if (Object.values(mediaErrors).some(Boolean)) {
      setError('Fix the optional media links, or clear them and add them later.');
      return;
    }

    setSaving(true);
    try {
      // Protect pre-existing directory listings even when talking to the older create API.
      // Backend ownership protection must also reject a race between this check and creation.
      const found = await fetch(`${API}/api/artists/${encodeURIComponent(slug)}`, { credentials: 'include', cache: 'no-store' });
      if (found.ok) {
        const profile = await found.json();
        if (profile.is_shell) {
          const params = new URLSearchParams({
            type: profile.profile_type || form.profile_type, slug, source: 'profile-claim',
          });
          if (returnTo) params.set('redirect', returnTo);
          void router.push(`/artist-signup?${params.toString()}`);
          return;
        }
        if (!(profile.is_owner && !profile.is_approved && !profile.is_listed)) {
          throw new Error('A page already uses that link. Look for the existing page in the directory, or choose a different link.');
        }
      } else if (found.status !== 404) {
        throw new Error(found.status === 403 ? 'That link may already be in review. Check your dashboard or choose a different link.' : 'We could not check whether this public link is available. Please try again before creating a page.');
      }

      const data = new FormData();
      Object.entries({ ...form, display_name: form.display_name.trim(), contact_email: form.contact_email.trim(), slug }).forEach(([key, value]) => {
        data.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value ?? ''));
      });
      Object.entries(files).forEach(([key, value]) => { if (value) data.append(key, value); });
      const createRes = await fetch(`${API}/api/artists`, { method: 'POST', body: data, credentials: 'include' });
      const profile = await createRes.json().catch(() => ({}));
      if (!createRes.ok || !profile.id) throw new Error(profile.message || 'Could not create the page. Please try again.');

      const publish = async () => {
        const response = await fetch(`${API}/api/artists/${profile.id}/publish`, { method: 'PUT', credentials: 'include' });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.message || 'Your page draft was saved. Check your dashboard to finish submission.');
        }
      };

      if (hasAccess) {
        await publish();
        await refreshSession();
        void router.push(signupAfterCreate(router.query));
      } else if (choice === 'trial') {
        const response = await fetch(`${API}/api/artists/trial/start`, { method: 'POST', credentials: 'include' });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          if (!['already_pro', 'trial_active'].includes(result.reason)) throw new Error(result.message || 'Could not start trial.');
        }
        await publish();
        await refreshSession();
        void router.push(signupAfterCreate(router.query));
      } else if (choice === 'subscribe') {
        const response = await fetch(`${API}/api/payments/create-checkout-session`, {
          method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan, artistId: profile.id, intent: 'publish_artist' }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.url) throw new Error(result.message || 'Checkout failed.');
        window.location.href = result.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  if (!router.isReady || authLoading || !user) {
    return <p role="status" className="mx-auto max-w-3xl p-10 text-center text-muted">Preparing your free profile…</p>;
  }

  if (source === 'shell-venue' || source === 'profile-claim') {
    return <><Head><title>Request profile ownership – Alpine Groove Guide</title></Head>{claimSlug ?
      <ProfileOwnershipRequest slug={claimSlug} returnTo={returnTo} /> :
      <div className="mx-auto max-w-2xl px-4 py-12"><p role="alert">This ownership link is incomplete. <Link href="/artists" className="text-link underline">Find the existing profile in the directory.</Link></p></div>}</>;
  }

  return (
    <>
      <Head><title>Create a {role.label.toLowerCase()} page – Alpine Groove Guide</title></Head>
      <div className="mx-auto max-w-3xl px-4 py-8 text-foreground sm:px-6 sm:py-12">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-link">Community profiles</p>
          <h1 className="agg-display mt-2 text-3xl font-semibold text-accent sm:text-4xl">{communityAccess ? 'Create your free music page' : 'Create your music page'}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">Start with the essentials. Add shows, a bio, music links, booking details and media at any time. {communityAccess && 'No payment or credit card required.'}</p>
        </header>
        {returnTo && <div className="mb-5 rounded-xl border border-line bg-subtle p-4 text-sm">You’re setting up a page so you can claim a show. After submission, you can return to the show or open your dashboard while your page is reviewed. <Link className="font-semibold text-link underline" href={returnTo}>Return to show</Link>.</div>}
        {existingProfiles.length > 0 && <section className="mb-6 rounded-xl border border-line bg-subtle p-4 text-sm">
          <p className="font-semibold">You already manage {existingProfiles.length} {existingProfiles.length === 1 ? 'page' : 'pages'}.</p>
          <p className="mt-1 text-muted">Creating a new page won’t replace your other profiles.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {existingProfiles.slice(0, 3).map((profile) => profile.slug && <Link key={profile.id || profile.slug} href={`/artists/${encodeURIComponent(profile.slug)}`} className="rounded-full border border-line px-3 py-1 text-sm text-link">{profile.display_name || profile.slug}{profile.is_approved === false ? ' (in review)' : ''}</Link>)}
            <Link className="rounded-full border border-line px-3 py-1 text-sm text-link" href="/UserProfile">Dashboard</Link>
          </div>
        </section>}
        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <fieldset>
            <legend className="mb-3 font-semibold">What kind of page do you need?</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.entries(types) as [ProfileType, typeof types.artist][]).map(([type, value]) => {
                const Icon = value.icon;
                const selected = form.profile_type === type;
                return <button type="button" key={type} aria-pressed={selected} onClick={() => setForm((previous) => ({ ...previous, profile_type: type }))} className={`flex flex-col gap-2 rounded-xl border p-3 text-left text-sm transition ${selected ? 'border-accent bg-subtle' : 'border-line hover:border-accent'}`}>
                  <Icon aria-hidden="true" className="h-5 w-5 text-link" /><strong>{value.title}</strong><span className="text-xs text-muted">{value.help}</span>
                </button>;
              })}
            </div>
          </fieldset>
          <div className="rounded-xl border border-line bg-canvas p-3 text-sm">
            Already listed? <Link href="/artists" className="font-semibold text-link underline">Find your existing page</Link> and claim it instead of creating a duplicate.
          </div>
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Page essentials</h2>
            <label className="block text-sm font-semibold">{role.name} <span className="text-danger">*</span>
              <input name="display_name" required maxLength={200} value={form.display_name} onChange={update} className={field} placeholder={role.name} />
            </label>
            <div className="text-xs text-muted break-words">
              Your public link: <strong className="text-foreground">/artists/{slug || 'your-page-name'}</strong>
              <details className="mt-2">
                <summary className="cursor-pointer font-semibold text-link">Customize the link</summary>
                <label className="mt-2 block text-sm font-semibold">Public link slug
                  <input value={customSlug} placeholder={profileSlug(form.display_name) || 'your-page-name'} onChange={(e) => setCustomSlug(e.target.value)} className={field} />
                </label>
                <p className="mt-1 text-xs">Leave it empty to use the page name. Use lowercase letters, numbers and hyphens.</p>
              </details>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Home region
                <select name="home_region" value={form.home_region} onChange={update} className={field}>{MUSIC_REGIONS.map((region) => <option key={region.slug} value={region.slug}>{region.label}</option>)}</select>
              </label>
              <label className="block text-sm font-semibold">{isVenue ? 'Venue logo or photo' : 'Profile photo or logo'} <span className="text-danger">*</span>
                <input type="file" name="profile_image" required accept="image/*" onChange={fileChange} className="mt-2 block w-full text-sm text-muted file:mr-2 file:rounded-lg file:border-0 file:bg-subtle file:px-3 file:py-2 file:font-semibold file:text-foreground" />
              </label>
            </div>
            <div>
              <label className="block text-sm font-semibold">Public contact email <span className="text-danger">*</span>
                <input type="email" name="contact_email" required autoComplete="email" value={form.contact_email} onChange={update} className={field} placeholder="booking@example.com" />
              </label>
              <p className="mt-1 text-xs text-muted">Fans and bookers may see this address. Use a business or booking email you are comfortable making public.</p>
              {user.email && <button type="button" onClick={() => setForm((previous) => ({ ...previous, contact_email: user.email || '' }))} className="mt-2 text-sm font-semibold text-link underline">Use my account email</button>}
            </div>
            {isVenue && <fieldset className="space-y-3 rounded-xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold">Location</legend>
              <label className="block text-sm font-semibold">Street address <span className="text-danger">*</span>
                <input name="venue_address" required value={form.venue_address} onChange={update} className={field} />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm font-semibold">City <span className="text-danger">*</span><input name="venue_city" required value={form.venue_city} onChange={update} className={field} /></label>
                <label className="block text-sm font-semibold">State<input name="venue_state" value={form.venue_state} onChange={update} className={field} /></label>
                <label className="block text-sm font-semibold">ZIP (optional)<input name="venue_postal_code" value={form.venue_postal_code} onChange={update} className={field} /></label>
              </div>
            </fieldset>}
          </div>
          <details className="rounded-xl border border-line bg-canvas p-4">
            <summary className="cursor-pointer font-semibold text-link">Add more details now (optional)</summary>
            <div className="mt-4 space-y-4">
              <label className="block text-sm font-semibold">Short bio or description<textarea name="bio" value={form.bio} onChange={update} className={field} rows={3} /></label>
              <fieldset>
                <legend className="text-sm font-semibold">Music styles (choose up to 4)</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {topGenres.map((genre) => <button type="button" key={genre} aria-pressed={form.genres.includes(genre)} disabled={!form.genres.includes(genre) && form.genres.length === 4} onClick={() => toggleGenre(genre)} className={`rounded-full border px-3 py-2 text-sm disabled:opacity-40 ${form.genres.includes(genre) ? 'border-accent bg-subtle text-link' : 'border-line'}`}>{genre}</button>)}
                </div>
              </fieldset>
              <label className="block text-sm font-semibold">Website<input type="url" name="website" placeholder="https://..." value={form.website} onChange={update} className={field} /></label>
              <label className="block text-sm font-semibold">Tip jar link<input type="url" name="tip_jar_url" value={form.tip_jar_url} onChange={update} className={field} placeholder="https://..." /></label>
              {(['youtube', 'soundcloud', 'bandcamp'] as Provider[]).map((provider) => <div key={provider}>
                <label className="block text-sm font-semibold capitalize">{provider} link or embed code<input value={mediaInputs[provider]} onChange={(e) => updateMedia(provider, e.target.value)} className={field} /></label>
                {mediaErrors[provider] && <p className="mt-1 text-sm text-danger">{mediaErrors[provider]}</p>}
              </div>)}
              {[
                ['promo_photo', isVenue ? 'Room or stage photo' : 'Promo photo', 'image/*'],
                ['stage_plot', isVenue ? 'Technical specifications' : 'Stage plot', 'image/*,.pdf'],
                ['press_kit', isVenue ? 'Venue booking packet' : 'Press kit', 'application/pdf,image/*'],
              ].map(([name, label, accept]) => <label key={name} className="block text-sm font-semibold">{label}<input type="file" name={name} accept={accept} onChange={fileChange} className="mt-2 block w-full text-sm text-muted" /></label>)}
              {isVenue && <fieldset className="space-y-3 rounded-xl border border-line p-4">
                <legend className="px-1 text-sm font-semibold">Booking and room details</legend>
                {[
                  ['booking_email', 'Booking email', 'email'], ['venue_phone', 'Phone', 'tel'], ['venue_capacity', 'Capacity', 'number'],
                  ['age_policy', 'Age policy', 'text'], ['venue_stage_size', 'Stage dimensions', 'text'], ['venue_sound_contact', 'Sound contact', 'text'],
                ].map(([name, label, type]) => <label key={name} className="block text-sm font-semibold">{label}<input type={type} min={type === 'number' ? 1 : undefined} name={name} value={String(form[name as keyof typeof form])} onChange={update} className={field} /></label>)}
                {[
                  ['venue_pa_details', 'PA and sound'], ['venue_backline', 'Backline'], ['venue_load_in', 'Load-in'],
                  ['venue_parking', 'Parking'], ['venue_green_room', 'Green room'], ['venue_booking_policy', 'Booking policy'],
                ].map(([name, label]) => <label key={name} className="block text-sm font-semibold">{label}<textarea name={name} value={String(form[name as keyof typeof form])} onChange={update} className={field} rows={2} /></label>)}
              </fieldset>}
            </div>
          </details>
          {!hasAccess && <fieldset className="space-y-3 rounded-xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold">Publishing options</legend>
            <label className="flex gap-2 text-sm"><input type="radio" name="choice" checked={choice === 'trial'} disabled={trialActive || proActive} onChange={() => setChoice('trial')} />Start a 30-day free trial (no card)</label>
            <label className="flex gap-2 text-sm"><input type="radio" name="choice" checked={choice === 'subscribe'} onChange={() => setChoice('subscribe')} />Subscribe</label>
            {choice === 'subscribe' && <label className="block text-sm font-semibold">Plan<select value={plan} onChange={(e) => setPlan(e.target.value as 'monthly' | 'annual')} className={field}><option value="monthly">Monthly</option><option value="annual">Annual</option></select></label>}
          </fieldset>}
          <p className="rounded-xl border border-line bg-subtle p-4 text-sm leading-relaxed text-muted">Your new page will be submitted for review before it becomes publicly visible. You can check its status and edit details in your dashboard. Existing event listings are unchanged.</p>
          {error && <p role="alert" className="rounded-xl border border-danger/40 p-3 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={saving || (!hasAccess && !choice)} className={`w-full ${primary}`}>{saving ? 'Submitting…' : communityAccess ? `Submit free ${role.label.toLowerCase()} page for review` : 'Create page and continue'}</button>
        </form>
        <p className="mt-5 text-center text-sm text-muted"><Link className="font-semibold text-link underline" href="/UserProfile">Go to your dashboard</Link> · <Link className="font-semibold text-link underline" href="/artists">Browse the directory</Link></p>
      </div>
    </>
  );
}
