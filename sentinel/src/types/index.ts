/**
 * Domain types. These mirror the shape a future FastAPI service would return
 * (Pydantic models) and the rows a PostgreSQL schema would store.
 * Timestamps are ISO-8601 strings, exactly as they would cross the wire.
 */

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type TimeRange = '1h' | '24h' | '7d' | '30d';

export type EventCategory =
  | 'Authentication'
  | 'Malware'
  | 'Network'
  | 'Web Attack'
  | 'Data Loss'
  | 'Policy'
  | 'Endpoint';

export type EventAction = 'blocked' | 'alerted' | 'quarantined' | 'allowed';

export interface SecurityEvent {
  id: string;
  timestamp: string;
  severity: Severity;
  category: EventCategory;
  title: string;
  rule: string;
  sourceIp: string;
  /** ISO country code of the simulated origin, or null for internal sources. */
  sourceCountry: string | null;
  destination: string;
  destinationIp: string;
  action: EventAction;
  sensor: string;
}

export interface ThreatIndicator {
  ip: string;
  countryCode: string;
  /** 0–100, higher is riskier. Simulated score. */
  riskScore: number;
  severity: Severity;
  category: string;
  feed: string;
  tags: string[];
  firstSeen: string;
}

export interface IndicatorRow extends ThreatIndicator {
  hits: number;
  lastSeen: string | null;
}

export type IncidentStatus = 'open' | 'investigating' | 'contained' | 'resolved';
export type IncidentPriority = 'P1' | 'P2' | 'P3' | 'P4';

export interface TimelineEntry {
  id: string;
  at: string;
  actor: string;
  kind: 'created' | 'status' | 'priority' | 'owner' | 'note' | 'system';
  text: string;
}

export interface IncidentNote {
  id: string;
  at: string;
  author: string;
  body: string;
}

export interface Incident {
  id: string;
  title: string;
  summary: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  severity: Severity;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
  affectedAssets: string[];
  relatedEventIds: string[];
  timeline: TimelineEntry[];
  notes: IncidentNote[];
  origin: 'seed' | 'user';
}

export interface NewIncidentInput {
  title: string;
  summary: string;
  priority: IncidentPriority;
  severity: Severity;
  ownerId: string | null;
  affectedAssets?: string[];
  relatedEventIds?: string[];
}

export type VulnStatus = 'open' | 'in_remediation' | 'patched' | 'accepted';

export interface Vulnerability {
  /** Simulated identifier. Deliberately NOT a real CVE number. */
  id: string;
  title: string;
  description: string;
  remediation: string;
  severity: Severity;
  /** CVSS-style 0.0–10.0 score. Simulated. */
  score: number;
  asset: string;
  component: string;
  status: VulnStatus;
  exploitMaturity: 'none' | 'proof-of-concept' | 'active';
  publishedAt: string;
  dueAt: string;
}

export type NodeType =
  | 'internet'
  | 'cloud'
  | 'firewall'
  | 'router'
  | 'switch'
  | 'server'
  | 'database'
  | 'workstation'
  | 'iot';

export type NodeStatus = 'healthy' | 'degraded' | 'alert' | 'offline';
export type ZoneId = 'external' | 'perimeter' | 'dmz' | 'core' | 'servers' | 'users' | 'cloud';

export interface NetworkNode {
  id: string;
  label: string;
  type: NodeType;
  zone: ZoneId;
  ip: string;
  status: NodeStatus;
  role: string;
  os: string;
  x: number;
  y: number;
}

export interface NetworkLink {
  id: string;
  source: string;
  target: string;
  throughputMbps: number;
  status: 'normal' | 'elevated' | 'blocked';
  encrypted: boolean;
}

export interface NetworkZone {
  id: ZoneId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Topology {
  nodes: NetworkNode[];
  links: NetworkLink[];
  zones: NetworkZone[];
}

export interface Analyst {
  id: string;
  name: string;
  role: string;
  initials: string;
}

export interface SystemHealth {
  id: string;
  component: string;
  status: 'operational' | 'degraded' | 'down';
  uptimePct: number;
  latencyMs: number;
}

export type SeverityCounts = Record<Severity, number>;

export interface TrendBucket extends SeverityCounts {
  t: number;
  label: string;
  total: number;
}

export interface OverviewSummary {
  totalEvents: number;
  prevTotalEvents: number;
  criticalAlerts: number;
  prevCriticalAlerts: number;
  blockedPct: number;
  severityCounts: SeverityCounts;
  trend: TrendBucket[];
  recentCritical: SecurityEvent[];
  topAsset: { asset: string; count: number } | null;
  overdueVulnerabilities: number;
  health: SystemHealth[];
  healthScore: number;
}

export interface CountryStat {
  code: string;
  name: string;
  events: number;
  indicators: number;
}

export interface ThreatIntelSummary {
  indicators: IndicatorRow[];
  countries: CountryStat[];
  severityCounts: SeverityCounts;
  externalEvents: number;
}

export interface AnalyticsSummary {
  trend: TrendBucket[];
  byCategory: { name: string; value: number }[];
  byAction: { name: string; value: number }[];
  topAssets: { name: string; value: number }[];
  /** [dayOfWeek 0=Mon..6=Sun][hour 0..23] event counts. */
  heatmap: number[][];
  /** Mean time to resolve, hours, per ISO week. Simulated series. */
  mttr: { label: string; hours: number; target: number }[];
  totalEvents: number;
}
