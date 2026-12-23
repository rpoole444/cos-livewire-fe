import { useEffect, useId, useState } from 'react';
import { DEFAULT_REGION, REGION_FILTER_OPTIONS, type RegionFilterValue } from '@/constants/regions';
import { useAuth } from '@/context/AuthContext';

type Preferences = {
  subscribed: boolean;
  region: RegionFilterValue;
};

const endpoint = `${process.env.NEXT_PUBLIC_API_URL || ''}/api/auth/newsletter/preferences`;
const initialPreferences: Preferences = { subscribed: false, region: DEFAULT_REGION };

function readPreferences(data: unknown): Preferences {
  if (!data || typeof data !== 'object' || !('subscribed' in data) ||
      !('region' in data) || typeof data.subscribed !== 'boolean' ||
      !REGION_FILTER_OPTIONS.some((option) => option.slug === data.region)) {
    throw new Error('Unable to read your email preferences.');
  }
  return { subscribed: data.subscribed, region: data.region as RegionFilterValue };
}

// Optional weekly guide consent is separate from registration, login and
// transactional account notices. Old backends don't expose the endpoint yet,
// so the card stays hidden until the matching backend release is ready.
export default function NewsletterPreferences() {
  const { user } = useAuth();
  return user ? <NewsletterSettings key={String(user.id)} /> : null;
}

function NewsletterSettings() {
  const id = useId();
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences);
  const [saved, setSaved] = useState<Preferences>(initialPreferences);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(endpoint, {
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.status === 404) {
          if (!controller.signal.aborted) setStatus('unavailable');
          return;
        }
        if (!response.ok) throw new Error('Could not load your email preferences.');
        const next = readPreferences(await response.json());
        if (controller.signal.aborted) return;
        setPreferences(next);
        setSaved(next);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const save = async () => {
    if (status !== 'ready' || saving) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(endpoint, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(typeof data?.message === 'string' ? data.message : 'Could not save your email preferences.');
      }
      const next = readPreferences(await response.json());
      setSaved(next);
      setPreferences(next);
      setMessage(next.subscribed ? 'Your local weekly guide preference is saved.' : 'You will not receive the optional weekly guide.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your email preferences.');
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading' || status === 'unavailable') return null;
  const dirty = preferences.subscribed !== saved.subscribed || preferences.region !== saved.region;

  return (
    <section className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 text-slate-100 sm:p-6" aria-labelledby={`${id}-heading`}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-sun-gold">Email preferences</p>
      <h2 id={`${id}-heading`} className="mt-2 text-xl font-semibold text-white">Your local live music guide</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Choose whether to receive an occasional weekly email with upcoming live music in your region.
        You can unsubscribe any time. Important account and event messages are separate.
      </p>
      {status === 'error' ? (
        <p className="mt-4 text-sm text-red-300" role="alert">
          Your email preferences could not be loaded. Refresh this page to try again.
        </p>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <label className="flex items-center gap-3 font-medium text-slate-100">
            <input
              className="h-5 w-5 flex-none accent-emerald-500"
              type="checkbox"
              checked={preferences.subscribed}
              onChange={(event) => { setPreferences({ ...preferences, subscribed: event.target.checked }); setMessage(''); setError(''); }}
              disabled={saving}
            />
            Send me the optional weekly live music email
          </label>
          <div>
            <label htmlFor={`${id}-region`} className="block text-sm font-medium text-slate-200">Music region</label>
            <select
              id={`${id}-region`}
              className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-2.5 text-sm text-slate-100 sm:max-w-sm"
              value={preferences.region}
              onChange={(event) => { setPreferences({ ...preferences, region: event.target.value as RegionFilterValue }); setMessage(''); setError(''); }}
              disabled={saving}
            >
              {REGION_FILTER_OPTIONS.map((option) => <option key={option.slug} value={option.slug}>{option.label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={saving || !dirty} className="rounded-lg bg-sun-gold px-4 py-2.5 text-sm font-semibold text-night transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? 'Saving…' : 'Save email preferences'}
          </button>
          {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        </form>
      )}
    </section>
  );
}
