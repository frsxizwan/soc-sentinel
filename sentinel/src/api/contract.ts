import type {
  Analyst,
  AnalyticsSummary,
  Incident,
  OverviewSummary,
  SecurityEvent,
  ThreatIntelSummary,
  TimeRange,
  Topology,
  Vulnerability,
} from '@/types';

/**
 * The single contract between the UI and its data.
 *
 * Today `mockClient` implements it over in-memory simulated datasets.
 * In production an `httpClient` implements the same interface over FastAPI.
 * No component imports an event, incident, intel or vulnerability dataset directly
 * (only static lookup tables such as country names), so swapping is a one-line change
 * in `src/api/index.ts`.
 *
 * Suggested REST mapping:
 *   getOverview         GET  /api/v1/overview?range=24h
 *   getEvents           GET  /api/v1/events?range=24h            (add q, severity, cursor server-side)
 *   getThreatIntel      GET  /api/v1/threat-intel?range=24h
 *   getTopology         GET  /api/v1/topology
 *   getVulnerabilities  GET  /api/v1/vulnerabilities
 *   getAnalytics        GET  /api/v1/analytics?range=24h
 *   getAnalysts         GET  /api/v1/analysts
 *   listIncidents       GET  /api/v1/incidents
 *   saveIncidents       PUT  /api/v1/incidents                   (split into POST/PATCH per incident)
 *   resetIncidents      POST /api/v1/incidents/reset             (demo only)
 */
export interface SentinelApi {
  getOverview(range: TimeRange): Promise<OverviewSummary>;
  getEvents(range: TimeRange): Promise<SecurityEvent[]>;
  getThreatIntel(range: TimeRange): Promise<ThreatIntelSummary>;
  getTopology(): Promise<Topology>;
  getVulnerabilities(): Promise<Vulnerability[]>;
  getAnalytics(range: TimeRange): Promise<AnalyticsSummary>;
  getAnalysts(): Promise<Analyst[]>;
  listIncidents(): Promise<Incident[]>;
  saveIncidents(incidents: Incident[]): Promise<void>;
  resetIncidents(): Promise<Incident[]>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number = 503,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
