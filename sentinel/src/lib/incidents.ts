import type {
  Incident,
  IncidentPriority,
  IncidentStatus,
  NewIncidentInput,
  TimelineEntry,
} from '@/types';

/**
 * Pure incident transitions. Every change appends a timeline entry, so the
 * audit trail cannot drift from the state. A backend would run the same rules.
 */

export const INCIDENT_STATUSES: { id: IncidentStatus; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'investigating', label: 'Investigating' },
  { id: 'contained', label: 'Contained' },
  { id: 'resolved', label: 'Resolved' },
];

export const PRIORITIES: IncidentPriority[] = ['P1', 'P2', 'P3', 'P4'];

export const statusLabel = (status: IncidentStatus): string => INCIDENT_STATUSES.find((s) => s.id === status)!.label;

let counter = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

function withEntry(incident: Incident, actor: string, kind: TimelineEntry['kind'], text: string, at: string): Incident {
  return {
    ...incident,
    updatedAt: at,
    timeline: [...incident.timeline, { id: uid('t'), at, actor, kind, text }],
  };
}

export function changeStatus(incident: Incident, status: IncidentStatus, actor: string, at = new Date().toISOString()): Incident {
  if (incident.status === status) return incident;
  const text = `Status changed from ${statusLabel(incident.status)} to ${statusLabel(status)}.`;
  return withEntry({ ...incident, status }, actor, 'status', text, at);
}

export function changePriority(incident: Incident, priority: IncidentPriority, actor: string, at = new Date().toISOString()): Incident {
  if (incident.priority === priority) return incident;
  return withEntry({ ...incident, priority }, actor, 'priority', `Priority changed from ${incident.priority} to ${priority}.`, at);
}

export function assignOwner(
  incident: Incident,
  ownerId: string | null,
  ownerName: string | null,
  actor: string,
  at = new Date().toISOString(),
): Incident {
  if (incident.ownerId === ownerId) return incident;
  const text = ownerName ? `Assigned to ${ownerName}.` : 'Owner removed; incident is unassigned.';
  return withEntry({ ...incident, ownerId }, actor, 'owner', text, at);
}

export function addNote(incident: Incident, body: string, author: string, at = new Date().toISOString()): Incident {
  const trimmed = body.trim();
  if (!trimmed) return incident;
  const next = withEntry(incident, author, 'note', 'Added a note.', at);
  return { ...next, notes: [...incident.notes, { id: uid('n'), at, author, body: trimmed }] };
}

export function nextIncidentId(existing: Incident[]): string {
  const max = existing.reduce((m, i) => Math.max(m, Number(i.id.replace(/\D/g, '')) || 0), 1000);
  return `INC-${max + 1}`;
}

export function createIncident(input: NewIncidentInput, actor: string, existing: Incident[], at = new Date().toISOString()): Incident {
  const id = nextIncidentId(existing);
  return {
    id,
    title: input.title.trim(),
    summary: input.summary.trim(),
    status: 'open',
    priority: input.priority,
    severity: input.severity,
    ownerId: input.ownerId,
    createdAt: at,
    updatedAt: at,
    affectedAssets: input.affectedAssets ?? [],
    relatedEventIds: input.relatedEventIds ?? [],
    timeline: [{ id: uid('t'), at, actor, kind: 'created', text: 'Incident opened manually.' }],
    notes: [],
    origin: 'user',
  };
}

export const isActive = (incident: Incident): boolean => incident.status !== 'resolved';
