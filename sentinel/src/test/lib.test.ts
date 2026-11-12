import { describe, expect, it } from 'vitest';
import { EVENTS } from '@/data/events';
import { SEED_INCIDENTS } from '@/data/incidents';
import { SIM_NOW } from '@/data/seed';
import { INDICATORS } from '@/data/threatIntel';
import { VULNERABILITIES } from '@/data/vulnerabilities';
import { buildBrief } from '@/lib/brief';
import { addNote, assignOwner, changePriority, changeStatus, createIncident, nextIncidentId } from '@/lib/incidents';
import { bucketize, inRange } from '@/lib/time';
import { api } from '@/api';

describe('simulated datasets stay safe', () => {
  const DOC_RANGE = /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/;
  const PRIVATE = /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;

  it('uses only RFC 5737 documentation addresses for threat indicators', () => {
    expect(INDICATORS.length).toBeGreaterThan(0);
    for (const i of INDICATORS) expect(i.ip).toMatch(DOC_RANGE);
  });

  it('uses only documentation or private addresses as event sources', () => {
    for (const e of EVENTS) expect(DOC_RANGE.test(e.sourceIp) || PRIVATE.test(e.sourceIp)).toBe(true);
  });

  it('never uses a real CVE identifier', () => {
    for (const v of VULNERABILITIES) {
      expect(v.id).toMatch(/^SIM-\d{4}-\d+$/);
      expect(v.id).not.toMatch(/^CVE-/);
    }
  });

  it('is sorted newest first with unique ids', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (let i = 1; i < EVENTS.length; i++) expect(EVENTS[i - 1].timestamp >= EVENTS[i].timestamp).toBe(true);
  });
});

describe('time helpers', () => {
  it('buckets every in-range event exactly once', () => {
    for (const range of ['1h', '24h', '7d', '30d'] as const) {
      const events = inRange(EVENTS, range, SIM_NOW);
      const buckets = bucketize(events, range, SIM_NOW);
      expect(buckets.reduce((sum, b) => sum + b.total, 0)).toBe(events.length);
    }
  });

  it('returns more events for wider ranges', () => {
    const day = inRange(EVENTS, '24h', SIM_NOW).length;
    const week = inRange(EVENTS, '7d', SIM_NOW).length;
    const month = inRange(EVENTS, '30d', SIM_NOW).length;
    expect(day).toBeGreaterThan(0);
    expect(week).toBeGreaterThan(day);
    expect(month).toBeGreaterThan(week);
  });
});

describe('incident transitions', () => {
  const base = SEED_INCIDENTS.find((i) => i.id === 'INC-1047')!;
  const at = '2026-01-01T00:00:00.000Z';

  it('records a timeline entry when status changes', () => {
    const next = changeStatus(base, 'investigating', 'Tester', at);
    expect(next.status).toBe('investigating');
    expect(next.updatedAt).toBe(at);
    expect(next.timeline).toHaveLength(base.timeline.length + 1);
    expect(next.timeline.at(-1)).toMatchObject({ kind: 'status', actor: 'Tester', text: 'Status changed from Open to Investigating.' });
    expect(base.status).toBe('open'); // input is not mutated
  });

  it('is a no-op when nothing changes', () => {
    expect(changeStatus(base, base.status, 'Tester')).toBe(base);
    expect(changePriority(base, base.priority, 'Tester')).toBe(base);
    expect(assignOwner(base, base.ownerId, null, 'Tester')).toBe(base);
    expect(addNote(base, '   ', 'Tester')).toBe(base);
  });

  it('records owner, priority and note changes', () => {
    const owned = assignOwner(base, 'an-02', 'Daniel Reyes', 'Tester', at);
    expect(owned.ownerId).toBe('an-02');
    expect(owned.timeline.at(-1)?.text).toBe('Assigned to Daniel Reyes.');
    const bumped = changePriority(owned, 'P1', 'Tester', at);
    expect(bumped.timeline.at(-1)?.text).toBe('Priority changed from P2 to P1.');
    const noted = addNote(bumped, '  hello  ', 'Tester', at);
    expect(noted.notes.at(-1)).toMatchObject({ body: 'hello', author: 'Tester' });
    expect(noted.timeline.at(-1)?.kind).toBe('note');
  });

  it('creates incidents with the next sequential id', () => {
    expect(nextIncidentId(SEED_INCIDENTS)).toBe('INC-1049');
    const created = createIncident({ title: ' New thing ', summary: 's', priority: 'P2', severity: 'high', ownerId: null }, 'Tester', SEED_INCIDENTS, at);
    expect(created).toMatchObject({ id: 'INC-1049', title: 'New thing', status: 'open', origin: 'user' });
    expect(created.timeline).toHaveLength(1);
  });
});

describe('rule-based brief', () => {
  it('flags unassigned P1/P2 incidents', async () => {
    const overview = await api.getOverview('24h');
    const brief = buildBrief(overview, SEED_INCIDENTS, 'Last 24 hours');
    expect(brief.some((b) => b.tone === 'attention' && b.text.includes('INC-1047'))).toBe(true);
  });
});
