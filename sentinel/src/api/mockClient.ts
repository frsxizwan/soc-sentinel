import { EVENTS } from '@/data/events';
import { SEED_INCIDENTS } from '@/data/incidents';
import { ANALYSTS, COUNTRIES, SYSTEM_HEALTH } from '@/data/reference';
import { DAY, SIM_NOW } from '@/data/seed';
import { INDICATORS } from '@/data/threatIntel';
import { TOPOLOGY } from '@/data/topology';
import { VULNERABILITIES } from '@/data/vulnerabilities';
import { countBySeverity } from '@/lib/severity';
import { STORAGE_KEYS, readJSON, removeKey, writeJSON } from '@/lib/storage';
import { bucketize, inRange } from '@/lib/time';
import type { Incident, SecurityEvent } from '@/types';
import { ApiError, type SentinelApi } from './contract';

/**
 * In-memory implementation of SentinelApi over SIMULATED data.
 * It never touches the network. Latency and failures are synthetic so the UI's
 * loading and error states can be exercised.
 */

interface MockConfig {
  latencyMs: number;
  fail: boolean;
}

const config: MockConfig = { latencyMs: 350, fail: false };

export function configureMock(next: Partial<MockConfig>): void {
  Object.assign(config, next);
}

async function respond<T>(compute: () => T, opts: { canFail?: boolean } = {}): Promise<T> {
  if (config.latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, config.latencyMs));
  if (config.fail && opts.canFail !== false) {
    throw new ApiError('Simulated outage: the data service did not respond. Turn off "Simulate API failure" in Settings.');
  }
  return compute();
}

function tally<T>(items: T[], key: (item: T) => string): { name: string; value: number }[] {
  const map = new Map<string, number>();
  for (const item of items) map.set(key(item), (map.get(key(item)) ?? 0) + 1);
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Simulated weekly mean-time-to-resolve series (hours). */
const MTTR = [19.5, 17.2, 18.8, 15.1, 16.4, 13.9, 14.6, 12.2, 12.9, 11.4, 10.8, 9.6].map((hours, i, all) => {
  const d = new Date(SIM_NOW - (all.length - 1 - i) * 7 * DAY);
  return { label: `${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()}`, hours, target: 12 };
});

export const mockClient: SentinelApi = {
  getOverview: (range) =>
    respond(() => {
      const current = inRange(EVENTS, range, SIM_NOW);
      const previous = inRange(EVENTS, range, SIM_NOW, 1);
      const severityCounts = countBySeverity(current);
      const blocked = current.filter((e) => e.action === 'blocked' || e.action === 'quarantined').length;
      const top = tally(current, (e) => e.destination)[0];
      const weight = { operational: 1, degraded: 0.5, down: 0 } as const;
      const healthScore = Math.round((SYSTEM_HEALTH.reduce((sum, h) => sum + weight[h.status], 0) / SYSTEM_HEALTH.length) * 100);
      return {
        totalEvents: current.length,
        prevTotalEvents: previous.length,
        criticalAlerts: severityCounts.critical,
        prevCriticalAlerts: countBySeverity(previous).critical,
        blockedPct: current.length ? Math.round((blocked / current.length) * 100) : 0,
        severityCounts,
        trend: bucketize(current, range, SIM_NOW),
        recentCritical: current.filter((e) => e.severity === 'critical' || e.severity === 'high').slice(0, 6),
        topAsset: top ? { asset: top.name, count: top.value } : null,
        overdueVulnerabilities: VULNERABILITIES.filter(
          (v) => (v.status === 'open' || v.status === 'in_remediation') && Date.parse(v.dueAt) < SIM_NOW,
        ).length,
        health: SYSTEM_HEALTH,
        healthScore,
      };
    }),

  getEvents: (range) => respond(() => inRange(EVENTS, range, SIM_NOW)),

  getThreatIntel: (range) =>
    respond(() => {
      const external = inRange(EVENTS, range, SIM_NOW).filter((e) => e.sourceCountry !== null);
      const byIp = new Map<string, SecurityEvent[]>();
      for (const e of external) byIp.set(e.sourceIp, [...(byIp.get(e.sourceIp) ?? []), e]);
      const indicators = INDICATORS.map((indicator) => {
        const hits = byIp.get(indicator.ip) ?? [];
        return { ...indicator, hits: hits.length, lastSeen: hits[0]?.timestamp ?? null };
      });
      const countries = COUNTRIES.map((c) => ({
        code: c.code,
        name: c.name,
        events: external.filter((e) => e.sourceCountry === c.code).length,
        indicators: INDICATORS.filter((i) => i.countryCode === c.code).length,
      })).sort((a, b) => b.events - a.events);
      return { indicators, countries, severityCounts: countBySeverity(INDICATORS), externalEvents: external.length };
    }),

  getTopology: () => respond(() => TOPOLOGY),

  getVulnerabilities: () => respond(() => VULNERABILITIES),

  getAnalytics: (range) =>
    respond(() => {
      const current = inRange(EVENTS, range, SIM_NOW);
      const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
      for (const e of current) {
        const d = new Date(e.timestamp);
        heatmap[(d.getDay() + 6) % 7][d.getHours()] += 1;
      }
      return {
        trend: bucketize(current, range, SIM_NOW),
        byCategory: tally(current, (e) => e.category),
        byAction: tally(current, (e) => titleCase(e.action)),
        topAssets: tally(current, (e) => e.destination).slice(0, 8),
        heatmap,
        mttr: MTTR,
        totalEvents: current.length,
      };
    }),

  getAnalysts: () => respond(() => ANALYSTS, { canFail: false }),

  listIncidents: () => respond(() => readJSON<Incident[] | null>(STORAGE_KEYS.incidents, null) ?? SEED_INCIDENTS),

  // Writes ignore the failure toggle so a demo outage can never lose local edits.
  saveIncidents: async (incidents) => {
    writeJSON(STORAGE_KEYS.incidents, incidents);
  },

  resetIncidents: async () => {
    removeKey(STORAGE_KEYS.incidents);
    return SEED_INCIDENTS;
  },
};
