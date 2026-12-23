"use client";
import { useEffect, useState } from 'react';
import AdminArtistCard from './AdminArtistCard';
import { getPendingArtists, approveArtist, deleteArtist, updateArtist, getPendingProfileOwnershipClaims, reviewProfileOwnershipClaim, type ProfileOwnershipClaim } from '@/lib/artistsApi';
import { Artist, Artists } from '@/interfaces/interfaces';

interface ArtistReviewProps {
  onCountChange?: (count: number) => void;
}

const ArtistReview: React.FC<ArtistReviewProps> = ({ onCountChange }) => {
  const [claims, setClaims] = useState<ProfileOwnershipClaim[]>([]);
  const [claimNotes, setClaimNotes] = useState<Record<number, string>>({});
  const [claimsLoading, setClaimsLoading] = useState(true);
  const [claimError, setClaimError] = useState('');
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [artists, setArtists] = useState<Artists>([]);
  const [proFilter, setProFilter] = useState<'all' | 'true' | 'false'>('all');
  const [approvedFilter, setApprovedFilter] = useState<'all' | 'true' | 'false'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setErrorMessage('');
        const data = await getPendingArtists();
        setArtists(data);

      } catch (err) {
        console.error('Failed to load artists for review', err);
        setErrorMessage('Unable to load profile submissions. Please refresh or try again in a moment.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    let active = true;
    getPendingProfileOwnershipClaims().then((data) => {
      if (active) setClaims(data);
    }).catch(() => {
      if (active) setClaimError('Ownership review unavailable. Profile submissions remain separate.');
    }).finally(() => {
      if (active) setClaimsLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loading && !claimsLoading) onCountChange?.(artists.length + claims.length);
  }, [onCountChange, artists.length, claims.length, loading, claimsLoading]);

  const handleClaimReview = async (claim: ProfileOwnershipClaim, decision: 'approve' | 'decline') => {
    const notes = (claimNotes[claim.id] || '').trim();
    if (!notes || reviewingId !== null) return;
    if (decision === 'approve' && !window.confirm(
      'Approve only after independently verifying this person represents the profile. This grants them control of the existing public page and its schedule tools. Continue?'
    )) return;
    setReviewingId(claim.id);
    setClaimError('');
    try {
      await reviewProfileOwnershipClaim(claim.id, decision, notes);
      // Also refresh competing claims that the server declined atomically.
      setClaims(await getPendingProfileOwnershipClaims());
    } catch (error) {
      setClaimError(error instanceof Error ? error.message : 'Unable to review this ownership request.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await approveArtist(id);
      setArtists(prev => {
        const next = prev.filter(a => a.id !== id);

        return next;
      });
    } catch (err) {
      console.error('Approve error', err);
        setErrorMessage('Unable to approve that Pro profile.');
    }
  };

  const handleDeny = async (slug: string) => {
    try {
      const adminNotes = window.prompt(
        'Optional: add a short note for the profile owner about why this profile was not approved.',
        ''
      );
      await deleteArtist(slug, { adminNotes: adminNotes || undefined });
      setArtists(prev => {
        const next = prev.filter(a => a.slug !== slug);

        return next;
      });
    } catch (err) {
      console.error('Delete error', err);
      setErrorMessage('Unable to deny that Pro profile.');
    }
  };

  const handleSave = async (updated: Artist) => {
    try {
      await updateArtist(updated.slug, updated);
      setArtists(prev => prev.map(a => (a.id === updated.id ? updated : a)));
    } catch (err) {
      console.error('Save error', err);
      setErrorMessage('Unable to save profile changes.');
    }
  };

  const filteredArtists = artists
    .filter(a => (proFilter === 'all' || String(!!a.is_pro) === proFilter))
    .filter(a => (approvedFilter === 'all' || String(!!a.is_approved) === approvedFilter))
    .sort((a, b) => {
      if (!a.created_at || !b.created_at) return 0;
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortOrder === 'oldest' ? diff : -diff;
    });

  return (
    <div className="mt-8">
      <section className="mb-8 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 sm:p-6">
        <h2 className="text-xl font-bold text-slate-100">Profile ownership claims</h2>
        <p className="mt-2 text-sm text-slate-300">Verify ownership independently before approving. The existing listing and events stay live while claims are pending. Approving transfers control of that same profile; declining does not affect the public listing.</p>
        {claimsLoading && <p className="mt-3 text-sm text-slate-400">Loading ownership claims...</p>}
        {claimError && <p role="alert" className="mt-3 text-sm text-red-200">{claimError}</p>}
        {!claimsLoading && !claimError && claims.length === 0 && <p className="mt-3 text-sm text-slate-400">No pending ownership claims.</p>}
        {claims.map((claim) => (
          <article key={claim.id} className="mt-4 rounded-xl border border-slate-700 p-4 text-sm text-slate-200">
            <h3 className="text-lg font-semibold text-slate-100">{claim.profile_name} ({claim.profile_type})</h3>
            <a href={`/artists/${encodeURIComponent(claim.profile_slug)}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-amber-300 underline">View current public page</a>
            <dl className="mt-3 grid gap-2">
              <div><dt className="font-semibold">Requester</dt><dd className="break-words">{[claim.requester_first_name, claim.requester_last_name].filter(Boolean).join(' ')} ({claim.requester_email})</dd></div>
              <div><dt className="font-semibold">Relationship</dt><dd className="break-words">{claim.relationship}</dd></div>
              {claim.note && <div><dt className="font-semibold">Verification note</dt><dd className="whitespace-pre-wrap break-words">{claim.note}</dd></div>}
              {claim.evidence_url && <div><dt className="font-semibold">Submitted evidence URL (unverified)</dt><dd className="break-all">{claim.evidence_url}</dd></div>}
              {claim.profile_website && <div><dt className="font-semibold">Existing profile website</dt><dd className="break-all">{claim.profile_website}</dd></div>}
              {claim.profile_contact_email && <div><dt className="font-semibold">Existing contact</dt><dd className="break-words">{claim.profile_contact_email}</dd></div>}
            </dl>
            <label className="mt-4 block font-semibold" htmlFor={`claim-notes-${claim.id}`}>Verification or rejection notes (required; visible to requester)</label>
            <textarea id={`claim-notes-${claim.id}`} maxLength={2000} rows={3}
              value={claimNotes[claim.id] || ''} onChange={(e) => setClaimNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-slate-100" placeholder="How did you verify the requester independently?" />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={reviewingId !== null || !(claimNotes[claim.id] || '').trim()} onClick={() => handleClaimReview(claim, 'approve')} className="rounded-lg bg-emerald-700 px-3 py-2 font-bold text-white disabled:opacity-50">Approve verified ownership</button>
              <button type="button" disabled={reviewingId !== null || !(claimNotes[claim.id] || '').trim()} onClick={() => handleClaimReview(claim, 'decline')} className="rounded-lg border border-red-400 px-3 py-2 font-bold text-red-200 disabled:opacity-50">Decline claim</button>
            </div>
          </article>
        ))}
      </section>
      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {errorMessage}
        </div>
      )}
      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-400">Pro status</label>
          <select
            value={proFilter}
            onChange={e => setProFilter(e.target.value as 'all' | 'true' | 'false')}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-slate-100"
          >
            <option value="all">All</option>
            <option value="true">Pro</option>
            <option value="false">Free</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-400">Approval</label>
          <select
            value={approvedFilter}
            onChange={e => setApprovedFilter(e.target.value as 'all' | 'true' | 'false')}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-slate-100"
          >
            <option value="all">All</option>
            <option value="true">Approved</option>
            <option value="false">Pending</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-400">Sort</label>
          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-slate-100"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>
      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-5 py-10 text-center text-sm text-slate-300">
          Loading profile submissions...
        </div>
      ) : filteredArtists.length > 0 ? (
        <ul className="space-y-6">
          {filteredArtists.map(a => (
            <li key={a.id} className="bg-white rounded-md shadow-md p-4">
              <AdminArtistCard
                artist={a}
                onApprove={() => handleApprove(a.id)}
                onDeny={() => handleDeny(a.slug)}
                onSave={handleSave}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center text-gray-300 py-10">
          <p className="text-lg">✅ All clear — no pending profiles right now.</p>
        </div>
      )}
    </div>
  );
};

export default ArtistReview;
