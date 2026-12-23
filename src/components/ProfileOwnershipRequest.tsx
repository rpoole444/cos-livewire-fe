import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { type ProfileType } from '@/util/profileOnboarding';

const API = process.env.NEXT_PUBLIC_API_URL || '';

type ClaimTarget = {
  slug: string;
  display_name: string;
  profile_type?: ProfileType;
  venue_city?: string;
  is_shell?: boolean;
};
type ClaimStatus = { id: number; profile_slug?: string; status: 'pending' | 'approved' | 'declined'; };

export default function ProfileOwnershipRequest({ slug, returnTo }: { slug: string; returnTo: string }) {
  const [target, setTarget] = useState<ClaimTarget | null>(null);
  const [relationship, setRelationship] = useState('');
  const [evidence, setEvidence] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<ClaimStatus | null>(null);
  const [error, setError] = useState('');
  const [availability, setAvailability] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { credentials: 'include' as const, signal: controller.signal, cache: 'no-store' as const };
    setLoading(true);
    setError('');
    setAvailability(false);
    setStatus(null);
    setTarget(null);
    (async () => {
      try {
        const [profileRes, claimsRes] = await Promise.all([
          fetch(`${API}/api/artists/${encodeURIComponent(slug)}`, options),
          fetch(`${API}/api/artists/profile-claims/mine`, options),
        ]);
        if (!profileRes.ok) throw new Error('We could not find this public page. Please return to the directory and try again.');
        const profile = await profileRes.json() as ClaimTarget;
        setTarget(profile);
        if (!claimsRes.ok) throw new Error('Online ownership requests are temporarily unavailable. Your existing listing is unchanged. Please try again later.');
        const result = await claimsRes.json();
        const rows: ClaimStatus[] = Array.isArray(result) ? result : result.claims || [];
        setStatus(rows.filter((claim) => claim.profile_slug === slug).sort((a, b) => b.id - a.id)[0] || null);
        setAvailability(true);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load this page.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [slug]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!availability || !target?.is_shell || sending || !relationship.trim()) return;
    if (!evidence.trim() && !note.trim()) {
      setError('Please add a website link or a short explanation that can help us verify your relationship.');
      return;
    }
    if (evidence.trim()) {
      try {
        const url = new URL(evidence);
        if (!['https:', 'http:'].includes(url.protocol)) throw new Error();
      } catch {
        setError('Enter a full website link beginning with https:// or http://.');
        return;
      }
    }
    setSending(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/artists/profile-claims/${encodeURIComponent(slug)}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relationship: relationship.trim(), evidence_url: evidence.trim() || undefined, note: note.trim() || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to request ownership. Your listing has not changed.');
      setStatus(data as ClaimStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your ownership request.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-link">Free profile ownership</p>
        <h1 className="agg-display mt-2 text-3xl font-semibold text-accent">Claim {target?.display_name || 'an existing page'}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">Your public listing and its shows will stay online while we verify your relationship. You can edit the same page after approval, without creating a duplicate.</p>
      </header>
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        {loading ? <p role="status">Finding the existing page…</p> : (
          <>
            {target && <Link className="text-sm font-semibold text-link underline" href={`/artists/${encodeURIComponent(slug)}`}>View the existing public page ↗</Link>}
            {status?.status === 'pending' ? <p role="status" className="mt-5 rounded-xl border border-line bg-subtle p-4">Your ownership request is awaiting review. No public changes have been made.</p> :
              status?.status === 'approved' ? <p role="status" className="mt-5 rounded-xl border border-line bg-subtle p-4">Your ownership request was approved. Open <Link className="font-semibold text-link underline" href="/UserProfile">your dashboard</Link> to manage this page.</p> :
              !target?.is_shell && target ? <p className="mt-5">This page is already managed. If you need help with ownership, use the site’s contact page.</p> :
              availability && target?.is_shell && <form className="mt-5 space-y-4" onSubmit={submit}>
                {status?.status === 'declined' && <p role="status" className="rounded-xl border border-warning/40 bg-subtle p-3 text-sm">Your previous request was not approved. You can provide updated evidence below.</p>}
                <label className="block text-sm font-semibold">What’s your relationship to this {target.profile_type || 'profile'}?
                  <input required maxLength={160} value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Owner, booker, band member" className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-foreground" />
                </label>
                <label className="block text-sm font-semibold">Public website or social link (optional)
                  <input type="url" maxLength={1000} value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="https://..." className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-foreground" />
                </label>
                <label className="block text-sm font-semibold">Anything else that helps us verify your request (optional)
                  <textarea maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-foreground" />
                </label>
                <p className="text-xs text-muted">Include a link or note. We use your signed-in account to contact you if needed. The request and its evidence are for the review team, not your public profile. Do not include passwords or sensitive documents.</p>
                <button type="submit" disabled={sending} className="w-full rounded-xl bg-accent px-4 py-3 font-semibold text-accent-contrast disabled:opacity-50">{sending ? 'Sending request…' : 'Request ownership'}</button>
              </form>}
            {error && <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-subtle p-3 text-sm text-danger">{error}</p>}
          </>
        )}
        <div className="mt-5 flex flex-wrap gap-4 text-sm">
          {returnTo && <Link href={returnTo} className="font-semibold text-link underline">Return to the show</Link>}
          <Link href="/artists" className="font-semibold text-link underline">Browse directory</Link>
          <Link href="/contact" className="font-semibold text-link underline">Contact AGG</Link>
        </div>
      </section>
    </div>
  );
}
