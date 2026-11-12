import type { Incident, IncidentPriority, IncidentStatus, Severity, TimelineEntry } from '@/types';
import { HOUR, MINUTE, ago } from './seed';

/**
 * SIMULATED incidents used to seed the incident queue.
 * Users can edit these and create their own; changes are stored in the browser.
 */

interface Seed {
  id: string;
  title: string;
  summary: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  severity: Severity;
  ownerId: string | null;
  createdHoursAgo: number;
  assets: string[];
  steps: [minutesAfterCreate: number, actor: string, kind: TimelineEntry['kind'], text: string][];
  notes?: [minutesAfterCreate: number, author: string, body: string][];
}

const SEEDS: Seed[] = [
  {
    id: 'INC-1048',
    title: 'Malware quarantined on finance workstation',
    summary: 'Endpoint agent quarantined a dropper on ws-fin-014 and flagged beaconing shortly after. Host isolated from the access switch pending triage.',
    status: 'investigating', priority: 'P1', severity: 'critical', ownerId: 'an-02', createdHoursAgo: 3,
    assets: ['ws-fin-014', 'sw-access-02'],
    steps: [
      [0, 'Detection engine', 'created', 'Incident opened automatically from rule EDR-4001.'],
      [6, 'Maya Okafor', 'owner', 'Assigned to Daniel Reyes.'],
      [9, 'Daniel Reyes', 'status', 'Status changed from Open to Investigating.'],
      [24, 'Daniel Reyes', 'system', 'Host isolated at sw-access-02 (simulated containment action).'],
    ],
    notes: [[30, 'Daniel Reyes', 'Memory image captured. Dropper hash does not match anything in the simulated intel feeds — treating as novel until proven otherwise.']],
  },
  {
    id: 'INC-1047',
    title: 'Sustained SQL injection attempts against web-02',
    summary: 'WAF is blocking a sustained run of injection patterns against the public frontend. No successful requests observed; monitoring for a change in technique.',
    status: 'open', priority: 'P2', severity: 'high', ownerId: null, createdHoursAgo: 5,
    assets: ['web-02', 'waf-01'],
    steps: [[0, 'Detection engine', 'created', 'Incident opened automatically from rule WAF-3002 (threshold exceeded).']],
  },
  {
    id: 'INC-1045',
    title: 'Privileged sign-in outside change window',
    summary: 'A database administrator account authenticated to db-primary at 02:14 with no matching change ticket.',
    status: 'investigating', priority: 'P2', severity: 'high', ownerId: 'an-03', createdHoursAgo: 14,
    assets: ['db-primary', 'auth-01'],
    steps: [
      [0, 'Detection engine', 'created', 'Incident opened automatically from rule AUTH-2050.'],
      [18, 'Priya Natarajan', 'owner', 'Assigned to Priya Natarajan.'],
      [20, 'Priya Natarajan', 'status', 'Status changed from Open to Investigating.'],
    ],
    notes: [[95, 'Priya Natarajan', 'Account owner confirms they were on call and ran an emergency index rebuild. Waiting on the retroactive change ticket before closing.']],
  },
  {
    id: 'INC-1042',
    title: 'Read replica falling behind primary',
    summary: 'Replication lag on db-replica exceeded threshold. Tracked as a security incident because lag coincided with a bulk export alert.',
    status: 'contained', priority: 'P3', severity: 'medium', ownerId: 'an-04', createdHoursAgo: 30,
    assets: ['db-replica', 'db-primary'],
    steps: [
      [0, 'Tomas Lindqvist', 'created', 'Incident opened manually.'],
      [12, 'Tomas Lindqvist', 'status', 'Status changed from Open to Investigating.'],
      [240, 'Tomas Lindqvist', 'status', 'Status changed from Investigating to Contained.'],
    ],
  },
  {
    id: 'INC-1039',
    title: 'Lobby camera offline',
    summary: 'cam-lobby-02 stopped reporting. Port disabled at the access switch until the device is physically inspected.',
    status: 'contained', priority: 'P4', severity: 'low', ownerId: 'an-05', createdHoursAgo: 52,
    assets: ['cam-lobby-02'],
    steps: [
      [0, 'Detection engine', 'created', 'Incident opened automatically from rule EDR-5010.'],
      [45, 'Aiko Tanaka', 'owner', 'Assigned to Aiko Tanaka.'],
      [60, 'Aiko Tanaka', 'status', 'Status changed from Open to Contained.'],
    ],
  },
  {
    id: 'INC-1036',
    title: 'Credential stuffing against identity provider',
    summary: 'Burst of failed sign-ins across 140 accounts from a small set of simulated source addresses. Rate limiting engaged; no account takeover confirmed.',
    status: 'resolved', priority: 'P2', severity: 'high', ownerId: 'an-02', createdHoursAgo: 9 * 24,
    assets: ['auth-01'],
    steps: [
      [0, 'Detection engine', 'created', 'Incident opened automatically from rule AUTH-2003.'],
      [5, 'Daniel Reyes', 'status', 'Status changed from Open to Investigating.'],
      [70, 'Daniel Reyes', 'status', 'Status changed from Investigating to Contained.'],
      [380, 'Daniel Reyes', 'status', 'Status changed from Contained to Resolved.'],
    ],
    notes: [[390, 'Daniel Reyes', 'Post-incident: forced password reset for 6 accounts that reused passwords. Lockout threshold lowered from 10 to 6.']],
  },
  {
    id: 'INC-1031',
    title: 'Phishing campaign targeting HR mailbox',
    summary: 'Mail gateway detonated three lookalike-domain attachments addressed to HR. One user reported the message; none opened the payload.',
    status: 'resolved', priority: 'P3', severity: 'medium', ownerId: 'an-03', createdHoursAgo: 16 * 24,
    assets: ['mail-gw-01', 'ws-hr-007'],
    steps: [
      [0, 'Priya Natarajan', 'created', 'Incident opened manually from a user report.'],
      [30, 'Priya Natarajan', 'status', 'Status changed from Open to Investigating.'],
      [200, 'Priya Natarajan', 'status', 'Status changed from Investigating to Resolved.'],
    ],
  },
  {
    id: 'INC-1027',
    title: 'Unapproved firewall rule change',
    summary: 'An allow rule was added on fw-edge-01 without an approved change. Rule reverted; root cause was a mislabelled maintenance ticket.',
    status: 'resolved', priority: 'P3', severity: 'medium', ownerId: 'an-04', createdHoursAgo: 23 * 24,
    assets: ['fw-edge-01'],
    steps: [
      [0, 'Detection engine', 'created', 'Incident opened automatically from rule POL-7001.'],
      [15, 'Tomas Lindqvist', 'status', 'Status changed from Open to Investigating.'],
      [90, 'Tomas Lindqvist', 'status', 'Status changed from Investigating to Resolved.'],
    ],
  },
];

function build(seed: Seed): Incident {
  const created = seed.createdHoursAgo * HOUR;
  const at = (minutesAfter: number) => ago(Math.max(created - minutesAfter * MINUTE, 0));
  const timeline = seed.steps.map(([m, actor, kind, text], i) => ({ id: `${seed.id}-t${i}`, at: at(m), actor, kind, text }));
  const notes = (seed.notes ?? []).map(([m, author, body], i) => ({ id: `${seed.id}-n${i}`, at: at(m), author, body }));
  const last = [...timeline.map((t) => t.at), ...notes.map((nn) => nn.at)].sort().pop()!;
  return {
    id: seed.id,
    title: seed.title,
    summary: seed.summary,
    status: seed.status,
    priority: seed.priority,
    severity: seed.severity,
    ownerId: seed.ownerId,
    createdAt: at(0),
    updatedAt: last,
    affectedAssets: seed.assets,
    relatedEventIds: [],
    timeline,
    notes,
    origin: 'seed',
  };
}

export const SEED_INCIDENTS: Incident[] = SEEDS.map(build);
