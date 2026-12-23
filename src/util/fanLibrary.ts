import { useSyncExternalStore } from 'react';

export type SavedShow = {
  id: number;
  slug: string;
  title: string;
  startTime: string | null;
  timeKnown: boolean;
  venueName: string | null;
  city: string | null;
  region: string | null;
  imageUrl: string | null;
};

export type FollowedProfile = {
  id: number;
  slug: string;
  name: string;
  type: 'artist' | 'venue' | 'promoter';
};

type LibraryData = { shows: SavedShow[]; follows: FollowedProfile[] };
type LibrarySnapshot = LibraryData & { loaded: boolean; persistent: boolean };

export const FAN_LIBRARY_KEY = 'agg-fan-library-v1';
const empty: LibraryData = { shows: [], follows: [] };
const serverSnapshot: LibrarySnapshot = { ...empty, loaded: false, persistent: true };
let snapshot: LibrarySnapshot = serverSnapshot;
const listeners = new Set<() => void>();

const isSlug = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,159}$/i.test(value);
const isId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const strOrNull = (value: unknown, max = 500): string | null =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

export const normalizeShow = (value: unknown): SavedShow | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const id = Number(v.id);
  if (!isId(id) || !isSlug(v.slug) || typeof v.title !== 'string' || !v.title.trim()) return null;
  return {
    id, slug: v.slug, title: v.title.trim().slice(0, 500),
    startTime: strOrNull(v.startTime, 60),
    timeKnown: v.timeKnown === true,
    venueName: strOrNull(v.venueName),
    city: strOrNull(v.city),
    region: strOrNull(v.region, 100),
    imageUrl: strOrNull(v.imageUrl, 3000),
  };
};

export const normalizeFollow = (value: unknown): FollowedProfile | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const id = Number(v.id);
  if (!isId(id) || !isSlug(v.slug) || typeof v.name !== 'string' || !v.name.trim()) return null;
  if (v.type !== 'artist' && v.type !== 'venue' && v.type !== 'promoter') return null;
  return { id, slug: v.slug, name: v.name.trim().slice(0, 500), type: v.type };
};

export function parseFanLibrary(raw: string | null): LibraryData {
  if (!raw) return empty;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') return empty;
    const v = data as Record<string, unknown>;
    const shows = Array.isArray(v.shows) ? v.shows.map(normalizeShow).filter((x): x is SavedShow => x !== null) : [];
    const follows = Array.isArray(v.follows) ? v.follows.map(normalizeFollow).filter((x): x is FollowedProfile => x !== null) : [];
    return {
      shows: Array.from(new Map(shows.map(x => [x.id, x])).values()),
      follows: Array.from(new Map(follows.map(x => [x.id, x])).values()),
    };
  } catch {
    return empty;
  }
}

function notify() {
  listeners.forEach(listener => listener());
}
function load() {
  if (typeof window === 'undefined') return;
  try {
    snapshot = { ...parseFanLibrary(window.localStorage.getItem(FAN_LIBRARY_KEY)), loaded: true, persistent: true };
  } catch {
    snapshot = { ...snapshot, loaded: true, persistent: false };
  }
}
function onStorage(event: StorageEvent) {
  if (event.key !== FAN_LIBRARY_KEY && event.key !== null) return;
  load();
  notify();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    // Restore fresh state after navigation; don't throw away in-memory choices when storage is denied.
    if (!snapshot.loaded || snapshot.persistent) load();
    listener();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}
function getSnapshot() { return snapshot; }
function getServerSnapshot() { return serverSnapshot; }

function change(update: (current: LibraryData) => LibraryData) {
  if (typeof window === 'undefined') return;
  if (!snapshot.loaded || snapshot.persistent) load();
  const next = update(snapshot);
  try {
    window.localStorage.setItem(FAN_LIBRARY_KEY, JSON.stringify(next));
    snapshot = { ...next, loaded: true, persistent: true };
  } catch {
    snapshot = { ...next, loaded: true, persistent: false };
  }
  notify();
}
export function toggleSavedShow(show: SavedShow) {
  const normalized = normalizeShow(show);
  if (!normalized) return;
  change(current => ({
    shows: current.shows.some(item => item.id === normalized.id)
      ? current.shows.filter(item => item.id !== normalized.id)
      : [...current.shows, normalized],
    follows: current.follows,
  }));
}
export function toggleFollowedProfile(profile: FollowedProfile) {
  const normalized = normalizeFollow(profile);
  if (!normalized) return;
  change(current => ({
    shows: current.shows,
    follows: current.follows.some(item => item.id === normalized.id)
      ? current.follows.filter(item => item.id !== normalized.id)
      : [...current.follows, normalized],
  }));
}
export function useFanLibrary() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
