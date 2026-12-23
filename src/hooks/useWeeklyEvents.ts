import { useEffect, useMemo, useState } from 'react';
import { RegionFilterValue } from '@/constants/regions';
import { Event } from '@/interfaces/interfaces';
import { selectWeeklyEvents } from '@/util/weeklyPoster';
import { weeklyFeedParams, weeklyRange } from '@/util/weeklyRange';

type State =
  | { key: string; status: 'loading' }
  | { key: string; status: 'error' }
  | { key: string; status: 'ready'; events: Event[] };

export function useWeeklyEvents(region: RegionFilterValue, date: string, enabled = true) {
  const key = `${region}:${date}`;
  const [state, setState] = useState<State>({ key, status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const range = useMemo(() => weeklyRange(date), [date]);
  const current = state.key === key ? state : { key, status: 'loading' as const };

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setState({ key, status: 'loading' });
    const load = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/events?${weeklyFeedParams(region, date)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error('Calendar request failed');
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error('Unexpected calendar response');
        const events = selectWeeklyEvents(data, region, range.start, range.end);
        if (!controller.signal.aborted) setState({ key, status: 'ready', events });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Unable to load weekly calendar', error);
        setState({ key, status: 'error' });
      }
    };
    void load();
    return () => controller.abort();
  }, [attempt, date, enabled, key, range, region]);

  return {
    ...range,
    status: current.status,
    events: current.status === 'ready' ? current.events : [],
    retry: () => {
      setState({ key, status: 'loading' });
      setAttempt(value => value + 1);
    },
  };
}
