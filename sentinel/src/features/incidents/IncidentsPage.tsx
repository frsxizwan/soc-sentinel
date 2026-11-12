import { Plus, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardHeader, Pill, SearchInput, Select, SeverityBadge, Tabs } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { INCIDENT_STATUSES, PRIORITIES, statusLabel } from '@/lib/incidents';
import { SEVERITY_META } from '@/lib/severity';
import { relativeTime } from '@/lib/time';
import { useIncidents } from '@/state/IncidentsContext';
import type { Incident, IncidentPriority, IncidentStatus } from '@/types';
import { IncidentDetail } from './IncidentDetail';
import { NewIncidentDialog } from './NewIncidentDialog';

type TabId = 'all' | IncidentStatus;
type SortId = 'updated' | 'created' | 'priority' | 'severity';

export const STATUS_TONE: Record<IncidentStatus, 'bad' | 'warn' | 'accent' | 'good'> = {
  open: 'bad',
  investigating: 'warn',
  contained: 'accent',
  resolved: 'good',
};

export const priorityTone = (p: IncidentPriority) => (p === 'P1' ? 'bad' : p === 'P2' ? 'warn' : 'neutral');

const SORTERS: Record<SortId, (a: Incident, b: Incident) => number> = {
  updated: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
  created: (a, b) => (a.createdAt < b.createdAt ? 1 : -1),
  priority: (a, b) => a.priority.localeCompare(b.priority) || (a.updatedAt < b.updatedAt ? 1 : -1),
  severity: (a, b) => SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank || (a.updatedAt < b.updatedAt ? 1 : -1),
};

export function IncidentsPage() {
  const { status, error, incidents, analysts, reload } = useIncidents();
  const [params, setParams] = useSearchParams();
  const openId = params.get('open');
  const [tab, setTab] = useState<TabId>('all');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<'all' | IncidentPriority>('all');
  const [owner, setOwner] = useState('all');
  const [sort, setSort] = useState<SortId>('updated');
  const [creating, setCreating] = useState(false);

  const setOpen = (id: string | null) => setParams(id ? { open: id } : {}, { replace: true });

  const base = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter(
      (i) =>
        (priority === 'all' || i.priority === priority) &&
        (owner === 'all' || (owner === 'none' ? i.ownerId === null : i.ownerId === owner)) &&
        (!q || [i.id, i.title, i.summary, ...i.affectedAssets].some((v) => v.toLowerCase().includes(q))),
    );
  }, [incidents, search, priority, owner]);

  const rows = useMemo(() => base.filter((i) => tab === 'all' || i.status === tab).sort(SORTERS[sort]), [base, tab, sort]);
  const selected = incidents.find((i) => i.id === openId) ?? null;
  const ownerName = (id: string | null) => analysts.find((a) => a.id === id)?.name ?? null;

  // Drop a stale ?open= id (for example after resetting demo data).
  useEffect(() => {
    if (status === 'ready' && openId && !incidents.some((i) => i.id === openId)) setParams({}, { replace: true });
  }, [status, openId, incidents, setParams]);

  const tabs = [
    { value: 'all' as const, label: 'All', count: base.length },
    ...INCIDENT_STATUSES.map((s) => ({ value: s.id, label: s.label, count: base.filter((i) => i.status === s.id).length })),
  ];
  const filtersActive = search !== '' || priority !== 'all' || owner !== 'all';
  const clear = () => {
    setSearch('');
    setPriority('all');
    setOwner('all');
  };

  return (
    <Card>
      <div className="card-pad pb-0">
        <CardHeader
          title="Incident queue"
          subtitle="Seeded demo incidents plus anything you create. Changes are saved in this browser."
          source="src/data/incidents.ts + localStorage"
          actions={
            <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
              <Plus size={15} aria-hidden /> New incident
            </button>
          }
        />
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <SearchInput label="Search incidents" placeholder="Search ID, title, asset…" value={search} onChange={setSearch} className="min-w-[200px] flex-1" />
          <Select label="Filter by priority" value={priority} onChange={setPriority} options={[{ value: 'all' as const, label: 'All priorities' }, ...PRIORITIES.map((p) => ({ value: p, label: p }))]} />
          <Select
            label="Filter by owner"
            value={owner}
            onChange={setOwner}
            options={[{ value: 'all', label: 'All owners' }, { value: 'none', label: 'Unassigned' }, ...analysts.map((a) => ({ value: a.id, label: a.name }))]}
          />
          <Select
            label="Sort incidents"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'updated', label: 'Sort: Last updated' },
              { value: 'created', label: 'Sort: Newest' },
              { value: 'priority', label: 'Sort: Priority' },
              { value: 'severity', label: 'Sort: Severity' },
            ]}
          />
        </div>
        <Tabs label="Incident status" value={tab} onChange={setTab} tabs={tabs} />
      </div>

      {status === 'loading' ? (
        <div className="card-pad">
          <LoadingState rows={6} label="Loading incidents" />
        </div>
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Unknown error'} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={filtersActive ? 'No incidents match your filters' : `No ${tab === 'all' ? '' : statusLabel(tab).toLowerCase() + ' '}incidents`}
          message={filtersActive ? 'Adjust the search or filters to see more.' : 'Nothing is in this state right now.'}
          action={
            filtersActive ? (
              <button type="button" className="btn" onClick={clear}>
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <ul role="tabpanel" aria-label={`${tab === 'all' ? 'All' : statusLabel(tab)} incidents`}>
          {rows.map((incident) => (
            <li key={incident.id} className="border-t border-line/[0.07] first:border-t-0">
              <button
                type="button"
                onClick={() => setOpen(incident.id)}
                className="grid w-full grid-cols-1 gap-x-6 gap-y-2 px-5 py-4 text-left transition-colors hover:bg-raised/40 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                aria-label={`Open ${incident.id}: ${incident.title}`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={priorityTone(incident.priority)}>{incident.priority}</Pill>
                    <span className="mono text-ink-3">{incident.id}</span>
                    <SeverityBadge severity={incident.severity} />
                    {incident.origin === 'user' && <Pill tone="accent">Created by you</Pill>}
                  </div>
                  <div className="mt-2 truncate text-[14px] font-medium text-ink">{incident.title}</div>
                  <div className="mt-0.5 truncate text-[12.5px] text-ink-3">{incident.affectedAssets.join(', ') || 'No assets linked'}</div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-ink-3 md:justify-end">
                  <span className="flex items-center gap-1.5">
                    <UserRound size={13} aria-hidden />
                    {ownerName(incident.ownerId) ?? <span className="text-ink">Unassigned</span>}
                  </span>
                  <span className="tabular-nums">Updated {relativeTime(incident.updatedAt)}</span>
                  <Pill tone={STATUS_TONE[incident.status]} className="min-w-[96px] justify-center">
                    {statusLabel(incident.status)}
                  </Pill>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <IncidentDetail incident={selected} onClose={() => setOpen(null)} />
      <NewIncidentDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          setTab('all');
          setOpen(id);
        }}
      />
    </Card>
  );
}
