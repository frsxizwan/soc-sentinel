import type { EventAction, EventCategory, SecurityEvent, Severity } from '@/types';
import { INDICATORS } from './threatIntel';
import { ASSETS } from './topology';
import { DAY, MINUTE, SIM_NOW, createRng } from './seed';

/**
 * SIMULATED security events: 9,000 records spread over the last 60 days.
 * Generated from a fixed seed, so the dataset is stable between reloads.
 * No event describes real traffic, a real host or a real person.
 */

interface Template {
  category: EventCategory;
  title: string;
  rule: string;
  sensor: string;
  external: boolean;
  weight: number;
  severity: readonly (readonly [Severity, number])[];
  action: readonly (readonly [EventAction, number])[];
  /** Asset ids this template prefers; empty means any asset. */
  targets?: string[];
}

const S = {
  noisy: [['info', 50], ['low', 35], ['medium', 13], ['high', 2]],
  mid: [['low', 25], ['medium', 45], ['high', 25], ['critical', 5]],
  hot: [['medium', 20], ['high', 50], ['critical', 30]],
} as const satisfies Record<string, readonly (readonly [Severity, number])[]>;

const TEMPLATES: Template[] = [
  { category: 'Network', title: 'Inbound port scan detected', rule: 'NET-1001', sensor: 'edge-fw-01', external: true, weight: 22, severity: S.noisy, action: [['blocked', 90], ['alerted', 10]], targets: ['fw-edge-01'] },
  { category: 'Network', title: 'Connection to known-bad address (simulated list)', rule: 'NET-1042', sensor: 'ids-core-01', external: true, weight: 6, severity: S.mid, action: [['blocked', 70], ['alerted', 30]] },
  { category: 'Network', title: 'Unusual outbound data volume', rule: 'NET-1107', sensor: 'ids-core-01', external: false, weight: 4, severity: S.mid, action: [['alerted', 85], ['blocked', 15]] },
  { category: 'Network', title: 'DNS query to newly registered domain', rule: 'NET-1180', sensor: 'ids-core-01', external: false, weight: 7, severity: S.noisy, action: [['alerted', 60], ['allowed', 40]] },
  { category: 'Authentication', title: 'Repeated failed sign-ins', rule: 'AUTH-2003', sensor: 'iam-audit', external: true, weight: 14, severity: S.noisy, action: [['blocked', 55], ['alerted', 45]], targets: ['auth-01', 'mail-gw-01'] },
  { category: 'Authentication', title: 'Sign-in from unfamiliar location', rule: 'AUTH-2011', sensor: 'iam-audit', external: true, weight: 6, severity: S.mid, action: [['alerted', 80], ['blocked', 20]], targets: ['auth-01'] },
  { category: 'Authentication', title: 'Privileged account used outside change window', rule: 'AUTH-2050', sensor: 'iam-audit', external: false, weight: 2, severity: S.hot, action: [['alerted', 100]], targets: ['auth-01', 'db-primary', 'app-01'] },
  { category: 'Authentication', title: 'MFA challenge denied by user', rule: 'AUTH-2031', sensor: 'iam-audit', external: true, weight: 4, severity: S.mid, action: [['blocked', 100]], targets: ['auth-01'] },
  { category: 'Web Attack', title: 'SQL injection pattern in request', rule: 'WAF-3002', sensor: 'waf-01', external: true, weight: 8, severity: S.mid, action: [['blocked', 92], ['alerted', 8]], targets: ['web-01', 'web-02', 'web-02'] },
  { category: 'Web Attack', title: 'Cross-site scripting pattern in request', rule: 'WAF-3005', sensor: 'waf-01', external: true, weight: 6, severity: S.noisy, action: [['blocked', 95], ['alerted', 5]], targets: ['web-01', 'web-02'] },
  { category: 'Web Attack', title: 'Path traversal attempt', rule: 'WAF-3014', sensor: 'waf-01', external: true, weight: 4, severity: S.mid, action: [['blocked', 96], ['alerted', 4]], targets: ['web-01', 'web-02', 'web-02'] },
  { category: 'Malware', title: 'Malicious file quarantined', rule: 'EDR-4001', sensor: 'edr-agent', external: false, weight: 4, severity: S.hot, action: [['quarantined', 100]], targets: ['ws-fin-014', 'ws-fin-014', 'ws-eng-031', 'ws-hr-007'] },
  { category: 'Malware', title: 'Suspicious attachment detonated in sandbox', rule: 'MAIL-4020', sensor: 'edr-agent', external: true, weight: 4, severity: S.mid, action: [['quarantined', 80], ['alerted', 20]], targets: ['mail-gw-01'] },
  { category: 'Malware', title: 'Beaconing behaviour detected', rule: 'EDR-4040', sensor: 'ids-core-01', external: false, weight: 2, severity: S.hot, action: [['alerted', 60], ['blocked', 40]], targets: ['ws-fin-014', 'ws-eng-031'] },
  { category: 'Endpoint', title: 'Unsigned binary executed', rule: 'EDR-5003', sensor: 'edr-agent', external: false, weight: 5, severity: S.noisy, action: [['alerted', 70], ['blocked', 30]], targets: ['ws-fin-014', 'ws-eng-031', 'ws-hr-007'] },
  { category: 'Endpoint', title: 'Endpoint agent stopped reporting', rule: 'EDR-5010', sensor: 'edr-agent', external: false, weight: 3, severity: S.noisy, action: [['alerted', 100]], targets: ['cam-lobby-02', 'ws-hr-007', 'db-replica'] },
  { category: 'Data Loss', title: 'Sensitive file uploaded to personal storage', rule: 'DLP-6002', sensor: 'dlp-gw-01', external: false, weight: 3, severity: S.mid, action: [['blocked', 65], ['alerted', 35]], targets: ['ws-fin-014', 'ws-hr-007'] },
  { category: 'Data Loss', title: 'Bulk record export from database', rule: 'DLP-6015', sensor: 'dlp-gw-01', external: false, weight: 1, severity: S.hot, action: [['alerted', 100]], targets: ['db-primary', 'db-replica'] },
  { category: 'Policy', title: 'Firewall rule change outside approval', rule: 'POL-7001', sensor: 'edge-fw-01', external: false, weight: 2, severity: S.mid, action: [['alerted', 100]], targets: ['fw-edge-01', 'core-rtr-01'] },
  { category: 'Policy', title: 'Unapproved software installed', rule: 'POL-7010', sensor: 'edr-agent', external: false, weight: 5, severity: S.noisy, action: [['alerted', 80], ['allowed', 20]], targets: ['ws-eng-031', 'ws-hr-007', 'ws-fin-014'] },
];

const EVENT_COUNT = 9000;
const SPAN_DAYS = 60;

/** Relative activity per hour of day: quieter overnight, busier in working hours. */
const HOUR_WEIGHT = [3, 3, 2, 2, 2, 3, 4, 6, 8, 9, 10, 10, 9, 9, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3];
/** Days-ago with a simulated spike, to give the analytics something to show. */
const BURST_DAYS: Record<number, number> = { 3: 1.9, 9: 2.4, 21: 1.6, 38: 2.0 };

function generate(): SecurityEvent[] {
  const rng = createRng(90210);
  const indicatorPool = INDICATORS.map((i) => [i, 10 + i.riskScore] as const);
  const workstationIps = ['10.20.4.14', '10.20.6.31', '10.20.5.7', '10.20.4.22', '10.20.6.9', '10.20.5.40'];
  const templatePool = TEMPLATES.map((t) => [t, t.weight] as const);
  const rows: Omit<SecurityEvent, 'id'>[] = [];

  while (rows.length < EVENT_COUNT) {
    const offset = Math.floor(rng.next() * SPAN_DAYS * DAY);
    const ts = SIM_NOW - offset;
    const hour = new Date(ts).getHours();
    const dayAgo = Math.floor(offset / DAY);
    const accept = (HOUR_WEIGHT[hour] / 10) * ((BURST_DAYS[dayAgo] ?? 1) / 2.4);
    if (rng.next() > accept) continue;

    const t = rng.weighted(templatePool);
    const indicator = t.external ? rng.weighted(indicatorPool) : null;
    let severity = rng.weighted(t.severity);
    // Simulated enrichment: traffic from a high-risk indicator is bumped one level.
    if (indicator && indicator.riskScore >= 85 && severity === 'medium') severity = 'high';

    const targetId = t.targets?.length ? rng.pick(t.targets) : null;
    const asset = (targetId && ASSETS.find((a) => a.id === targetId)) || rng.pick(ASSETS);
    rows.push({
      timestamp: new Date(ts - (ts % MINUTE) + rng.int(0, 59) * 1000).toISOString(),
      severity,
      category: t.category,
      title: t.title,
      rule: t.rule,
      sourceIp: indicator ? indicator.ip : rng.pick(workstationIps),
      sourceCountry: indicator ? indicator.countryCode : null,
      destination: asset.label,
      destinationIp: asset.ip,
      action: rng.weighted(t.action),
      sensor: t.sensor,
    });
  }

  rows.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  // Newest first; ids ascend with time so the newest event has the highest id.
  return rows.map((row, index) => ({ id: `EVT-${String(100000 + rows.length - index)}`, ...row }));
}

export const EVENTS: SecurityEvent[] = generate();
