import type { SecurityEvent, TimeRange, TrendBucket } from '@/types';
import { emptySeverityCounts } from './severity';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const TIME_RANGES: { id: TimeRange; label: string; long: string; ms: number; bucketMs: number }[] = [
  { id: '1h', label: '1H', long: 'Last hour', ms: HOUR, bucketMs: 5 * MINUTE },
  { id: '24h', label: '24H', long: 'Last 24 hours', ms: DAY, bucketMs: HOUR },
  { id: '7d', label: '7D', long: 'Last 7 days', ms: 7 * DAY, bucketMs: 6 * HOUR },
  { id: '30d', label: '30D', long: 'Last 30 days', ms: 30 * DAY, bucketMs: DAY },
];

export const rangeMeta = (range: TimeRange) => TIME_RANGES.find((r) => r.id === range)!;

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function bucketLabel(t: number, range: TimeRange): string {
  const d = new Date(t);
  if (range === '1h' || range === '24h') return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (range === '7d') return `${WEEKDAYS[d.getDay()]} ${pad(d.getHours())}:00`;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Events whose timestamp falls in [now - range, now]. */
export function inRange<T extends { timestamp: string }>(items: T[], range: TimeRange, now: number, offsetRanges = 0): T[] {
  const { ms } = rangeMeta(range);
  const end = now - offsetRanges * ms;
  const start = end - ms;
  return items.filter((item) => {
    const t = Date.parse(item.timestamp);
    return t > start && t <= end;
  });
}

/** Split a time range into equal buckets and count events per severity in each. */
export function bucketize(events: SecurityEvent[], range: TimeRange, now: number): TrendBucket[] {
  const { ms, bucketMs } = rangeMeta(range);
  const count = Math.round(ms / bucketMs);
  const start = now - ms;
  const buckets: TrendBucket[] = Array.from({ length: count }, (_, i) => {
    const t = start + i * bucketMs;
    return { t, label: bucketLabel(t, range), total: 0, ...emptySeverityCounts() };
  });
  for (const event of events) {
    const index = Math.floor((Date.parse(event.timestamp) - start - 1) / bucketMs);
    if (index < 0 || index >= count) continue;
    buckets[index][event.severity] += 1;
    buckets[index].total += 1;
  }
  return buckets;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function relativeTime(iso: string, now: number = Date.now()): string {
  const diff = now - Date.parse(iso);
  const abs = Math.abs(diff);
  const suffix = diff >= 0 ? 'ago' : 'from now';
  if (abs < MINUTE) return 'just now';
  if (abs < HOUR) return `${Math.floor(abs / MINUTE)}m ${suffix}`;
  if (abs < DAY) return `${Math.floor(abs / HOUR)}h ${suffix}`;
  return `${Math.floor(abs / DAY)}d ${suffix}`;
}
