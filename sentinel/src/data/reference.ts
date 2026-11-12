import type { Analyst, SystemHealth } from '@/types';

/**
 * SIMULATED reference data.
 * Countries are used only to give the demo a plausible geographic spread.
 * They carry no real-world attribution: every external IP in this app comes
 * from the RFC 5737 documentation ranges, which are never routed on the internet.
 */
export const COUNTRIES: { code: string; name: string; weight: number }[] = [
  { code: 'US', name: 'United States', weight: 16 },
  { code: 'DE', name: 'Germany', weight: 11 },
  { code: 'NL', name: 'Netherlands', weight: 10 },
  { code: 'BR', name: 'Brazil', weight: 9 },
  { code: 'IN', name: 'India', weight: 9 },
  { code: 'SG', name: 'Singapore', weight: 8 },
  { code: 'GB', name: 'United Kingdom', weight: 8 },
  { code: 'FR', name: 'France', weight: 7 },
  { code: 'JP', name: 'Japan', weight: 6 },
  { code: 'CA', name: 'Canada', weight: 6 },
  { code: 'AU', name: 'Australia', weight: 5 },
  { code: 'ZA', name: 'South Africa', weight: 5 },
];

export const COUNTRY_NAME: Record<string, string> = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.name]));

/** Fictional analysts. Any resemblance to real people is coincidental. */
export const ANALYSTS: Analyst[] = [
  { id: 'an-01', name: 'Maya Okafor', role: 'SOC Lead', initials: 'MO' },
  { id: 'an-02', name: 'Daniel Reyes', role: 'Incident Responder', initials: 'DR' },
  { id: 'an-03', name: 'Priya Natarajan', role: 'Threat Analyst', initials: 'PN' },
  { id: 'an-04', name: 'Tomas Lindqvist', role: 'Detection Engineer', initials: 'TL' },
  { id: 'an-05', name: 'Aiko Tanaka', role: 'Tier 2 Analyst', initials: 'AT' },
];

export const SYSTEM_HEALTH: SystemHealth[] = [
  { id: 'h-ingest', component: 'Log ingestion pipeline', status: 'operational', uptimePct: 99.98, latencyMs: 42 },
  { id: 'h-detect', component: 'Detection engine', status: 'operational', uptimePct: 99.95, latencyMs: 118 },
  { id: 'h-edr', component: 'Endpoint agents', status: 'degraded', uptimePct: 98.4, latencyMs: 310 },
  { id: 'h-intel', component: 'Threat intel sync', status: 'operational', uptimePct: 99.9, latencyMs: 96 },
  { id: 'h-store', component: 'Event store', status: 'operational', uptimePct: 99.99, latencyMs: 18 },
  { id: 'h-notify', component: 'Notification service', status: 'operational', uptimePct: 99.7, latencyMs: 64 },
];

export const SENSORS = ['edge-fw-01', 'ids-core-01', 'edr-agent', 'waf-01', 'dlp-gw-01', 'iam-audit'] as const;

export const INTEL_FEEDS = ['SIM-Feed Alpha', 'SIM-Feed Borealis', 'Internal honeypot (simulated)'] as const;

/** Every data source the UI can cite. All are simulated. */
export const DATA_SOURCES = [
  { id: 'events', name: 'Security events', detail: 'Seeded generator · src/data/events.ts', records: '9,000 events / 60 days' },
  { id: 'intel', name: 'Threat intelligence', detail: 'Seeded generator · src/data/threatIntel.ts', records: '48 indicators, RFC 5737 IPs' },
  { id: 'topology', name: 'Network topology', detail: 'Static fixture · src/data/topology.ts', records: '23 nodes, 25 links' },
  { id: 'vulns', name: 'Vulnerabilities', detail: 'Seeded generator · src/data/vulnerabilities.ts', records: 'SIM- identifiers, not real CVEs' },
  { id: 'incidents', name: 'Incidents', detail: 'Seed fixture + your local edits · src/data/incidents.ts', records: 'Stored in this browser only' },
  { id: 'health', name: 'System health', detail: 'Static fixture · src/data/reference.ts', records: '6 components' },
];
