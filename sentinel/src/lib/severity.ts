import type { Severity, SeverityCounts } from '@/types';

/** Most severe first. Use this order everywhere so colour always follows the level. */
export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

export const SEVERITY_META: Record<Severity, { label: string; color: string; rank: number }> = {
  critical: { label: 'Critical', color: '#e0484a', rank: 4 },
  high: { label: 'High', color: '#ec835a', rank: 3 },
  medium: { label: 'Medium', color: '#f0b429', rank: 2 },
  low: { label: 'Low', color: '#3987e5', rank: 1 },
  info: { label: 'Info', color: '#7d8aa3', rank: 0 },
};

export const emptySeverityCounts = (): SeverityCounts => ({ critical: 0, high: 0, medium: 0, low: 0, info: 0 });

export function countBySeverity<T extends { severity: Severity }>(items: T[]): SeverityCounts {
  const counts = emptySeverityCounts();
  for (const item of items) counts[item.severity] += 1;
  return counts;
}
