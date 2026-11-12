import { CircleDot, Flag, MessageSquare, Plus, Settings2, UserRound, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Drawer, Pill, Select, SeverityBadge } from '@/components/ui/primitives';
import { INCIDENT_STATUSES, PRIORITIES, addNote, assignOwner, changePriority, changeStatus } from '@/lib/incidents';
import { formatDateTime, relativeTime } from '@/lib/time';
import { useIncidents } from '@/state/IncidentsContext';
import type { Incident, TimelineEntry } from '@/types';

const KIND_ICON: Record<TimelineEntry['kind'], LucideIcon> = {
  created: Plus,
  status: CircleDot,
  priority: Flag,
  owner: UserRound,
  note: MessageSquare,
  system: Settings2,
};

export function IncidentDetail({ incident, onClose }: { incident: Incident | null; onClose: () => void }) {
  const { update, analysts, actor } = useIncidents();
  const [draft, setDraft] = useState('');

  useEffect(() => setDraft(''), [incident?.id]);

  if (!incident) return null;
  const id = incident.id;
  const timeline = [...incident.timeline].sort((a, b) => (a.at < b.at ? 1 : -1));

  const submitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    update(id, (current, who) => addNote(current, draft, who.name));
    setDraft('');
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={incident.title}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <span className="mono">{incident.id}</span>
          <SeverityBadge severity={incident.severity} />
          <span>Opened {relativeTime(incident.createdAt)}</span>
        </span>
      }
    >
      <p className="text-[13.5px] leading-relaxed text-ink-2">{incident.summary}</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="eyebrow mb-1.5 block">Status</span>
          <Select
            label="Incident status"
            className="w-full"
            value={incident.status}
            onChange={(status) => update(id, (current, who) => changeStatus(current, status, who.name))}
            options={INCIDENT_STATUSES.map((s) => ({ value: s.id, label: s.label }))}
          />
        </label>
        <label className="block">
          <span className="eyebrow mb-1.5 block">Priority</span>
          <Select
            label="Incident priority"
            className="w-full"
            value={incident.priority}
            onChange={(priority) => update(id, (current, who) => changePriority(current, priority, who.name))}
            options={PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
        </label>
        <label className="block">
          <span className="eyebrow mb-1.5 block">Owner</span>
          <Select
            label="Incident owner"
            className="w-full"
            value={incident.ownerId ?? 'none'}
            onChange={(value) => {
              const ownerId = value === 'none' ? null : value;
              const name = analysts.find((a) => a.id === ownerId)?.name ?? null;
              update(id, (current, who) => assignOwner(current, ownerId, name, who.name));
            }}
            options={[{ value: 'none', label: 'Unassigned' }, ...analysts.map((a) => ({ value: a.id, label: a.name }))]}
          />
        </label>
      </div>

      <div className="mt-6">
        <h3 className="eyebrow mb-2">Affected assets</h3>
        <div className="flex flex-wrap gap-1.5">
          {incident.affectedAssets.length ? incident.affectedAssets.map((a) => <Pill key={a} className="font-mono">{a}</Pill>) : <span className="text-[13px] text-ink-3">None linked</span>}
        </div>
        {incident.relatedEventIds.length > 0 && (
          <p className="mt-2 text-[12.5px] text-ink-3">
            Linked events: <span className="mono text-ink-2">{incident.relatedEventIds.join(', ')}</span>
          </p>
        )}
      </div>

      <section className="mt-7" aria-label="Notes">
        <h3 className="eyebrow mb-2">Notes ({incident.notes.length})</h3>
        {incident.notes.length === 0 ? (
          <p className="text-[13px] text-ink-3">No notes yet. Add the first one below.</p>
        ) : (
          <ul className="space-y-3">
            {incident.notes.map((note) => (
              <li key={note.id} className="rounded-xl border border-line/10 bg-panel/60 p-3.5">
                <div className="mb-1 flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-medium text-ink">{note.author}</span>
                  <time className="text-ink-3" dateTime={note.at}>
                    {formatDateTime(note.at)}
                  </time>
                </div>
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-2">{note.body}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submitNote} className="mt-3">
          <textarea
            aria-label="Add a note"
            className="input"
            rows={3}
            placeholder={`Add a note as ${actor.name}…`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-2 flex justify-end">
            <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
              Add note
            </button>
          </div>
        </form>
      </section>

      <section className="mt-7" aria-label="Timeline">
        <h3 className="eyebrow mb-3">Timeline</h3>
        <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-line/15">
          {timeline.map((entry) => {
            const Icon = KIND_ICON[entry.kind];
            return (
              <li key={entry.id} className="relative flex gap-3">
                <span className="z-10 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border border-line/20 bg-surface text-ink-2">
                  <Icon size={13} aria-hidden />
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-[13px] text-ink">{entry.text}</p>
                  <p className="text-[12px] text-ink-3">
                    {entry.actor} · <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </Drawer>
  );
}
