import dayjs from 'dayjs';
import { REGION_ALL, RegionFilterValue } from '@/constants/regions';

export const mountainDateKey = (now = new Date()): string => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};

export const resolveWeeklyStart = (requested: unknown, now = new Date()): string => {
  const value = Array.isArray(requested) ? requested[0] : requested;
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dayjs(value).isValid() && dayjs(value).format('YYYY-MM-DD') === value
    ? value
    : mountainDateKey(now);
};

export const weeklyRange = (date: string) => {
  // These are Colorado calendar-day labels, not instants. Increment by calendar
  // days instead of 24-hour intervals (including the DST transition).
  const start = dayjs(date).startOf('day');
  const end = start.add(6, 'day').endOf('day');
  return { start, end, from: start.format('YYYY-MM-DD'), to: end.format('YYYY-MM-DD') };
};

export const weeklyGuideHref = (region: RegionFilterValue, date: string) =>
  `${region === REGION_ALL ? '/this-week' : `/this-week/${region}`}?date=${date}`;

export const weeklyPosterHref = (region: RegionFilterValue, date: string) =>
  `/weekly-poster?${new URLSearchParams({ region, date })}`;

export const weeklyCalendarHref = (region: RegionFilterValue, date: string) =>
  `/?${new URLSearchParams({ region, date, view: 'week' })}`;

export const weeklyFeedParams = (region: RegionFilterValue, date: string) => {
  const { from, to } = weeklyRange(date);
  return new URLSearchParams({ from, to, ...(region === REGION_ALL ? {} : { region }) });
};
