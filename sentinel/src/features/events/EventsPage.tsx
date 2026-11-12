import clsx from 'clsx';
import { Siren } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { Card, CardHeader, Drawer, Field, Pagination, Pill, SearchInput, Select, SeverityBadge, SortHeader, nextSort, type SortDir } from '@/components/ui/primitives';
import { EmptyState, QueryBoundary } from '@/components/ui/states';
import { COUNTRY_NAME } from '@/data/reference';
import { useApiQuery } from '@/hooks/useApiQuery';
import { formatNumber, titleCase } from '@/lib/format';
import { SEVERITIES, SEVERITY_META } from '@/lib/severity';
import { formatDateTime, rangeMeta, relativeTime } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import { useIncidents } from '@/state/IncidentsContext';
import type { EventAction, EventCategory, SecurityEvent, Severity } from '@/types';

type SortKey = 'timestamp' | 'severity' | 'category' | 'sourceIp' | 'destination';

const ACTION_TONE: Record<EventAction, 'good' | 'warn' | 'neutral' | 'accent'> = {
  blocked: 'good',
  quarantined: 'accent',
  alerted: 'warn',
  allowed: 'neutral',
};

const PRIORITY_FOR: Record<Severity, 'P1' | 'P2' | 'P3' | 'P4'> = { critical: 'P1', high: 'P2', medium: 'P3', low: 'P4', info: 'P4' };

export function EventsPage() {
  const { prefs } = useApp();
  const range = prefs.timeRange;
  const query = useApiQuery(() => api.getEvents(range), [range]);
  const { create } = useIncidents();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [severities, setSeverities] = useState<Set<Severity>>(new Set());
  const [category, setCategory] = useState<'all' | EventCategory>('all');
  const [action, setAction] = useState<'all' | EventAction>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'timestamp', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SecurityEvent | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = (query.data ?? []).filter(
      (e) =>
        (severities.size === 0 || severities.has(e.severity)) &&
        (category === 'all' || e.category === category) &&
        (action === 'all' || e.action === action) &&
        (!q || [e.id, e.title, e.sourceIp, e.destination, e.destinationIp, e.rule, e.sensor, e.category].some((v) => v.toLowerCase().includes(q))),
    );
    const dir = sort.dir === 'asc' ? 1 : -1;
    const value = (e: SecurityEvent) => (sort.key === 'severity' ? SEVERITY_META[e.severity].rank : e[sort.key]);
    return [...filtered].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      if (av === bv) return a.timestamp < b.timestamp ? 1 : -1;
      return (av < bv ? -1 : 1) * dir;
    });
  }, [query.data, search, severities, category, action, sort]);

  useEffect(() => setPage(1), [search, severities, category, action, sort, range, prefs.pageSize]);

  const pageCount = Math.max(1, Math.ceil(rows.length / prefs.pageSize));
  const visible = rows.slice((page - 1) * prefs.pageSize, page * prefs.pageSize);
  const filtersActive = search !== '' || severities.size > 0 || category !== 'all' || action !== 'all';
  const categories = useMemo(() => [...new Set((query.data ?? []).map((e) => e.category))].sort(), [query.data]);

  const toggleSeverity = (s: Severity) =>
    setSeverities((current) => {
      const next = new Set(current);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  const clear = () => {
    setSearch('');
    setSeverities(new Set());
    setCategory('all');
    setAction('all');
  };
  const onSort = (key: SortKey) => setSort((s) => nextSort(s, key));

  const escalate = (event: SecurityEvent) => {
    const incident = create({
      title: `${event.title} on ${event.destination}`,
      summary: `Escalated from event ${event.id} (rule ${event.rule}, sensor ${event.sensor}). Source ${event.sourceIp}, action taken: ${event.action}.`,
      priority: PRIORITY_FOR[event.severity],
      severity: event.severity,
      ownerId: null,
      affectedAssets: [event.destination],
      relatedEventIds: [event.id],
    });
    navigate(`/incidents?open=${incident.id}`);
  };

  return (
    <Card>
      <div className="card-pad pb-4">
        <CardHeader
          title="Security events"
          subtitle={
            query.status === 'success'
              ? `${formatNumber(rows.length)} of ${formatNumber(query.data?.length ?? 0)} events · ${rangeMeta(range).long.toLowerCase()}`
              : rangeMeta(range).long
          }
          source="src/data/events.ts"
        />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput label="Search events" placeholder="Search title, IP, asset, rule, event ID…" value={search} onChange={setSearch} className="min-w-[220px] flex-1" />
          <Select
            label="Filter by category"
            value={category}
            onChange={setCategory}
            options={[{ value: 'all' as const, label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
          <Select
            label="Filter by action"
            value={action}
            onChange={setAction}
            options={[{ value: 'all' as const, label: 'All actions' }, ...(['blocked', 'alerted', 'quarantined', 'allowed'] as const).map((a) => ({ value: a, label: titleCase(a) }))]}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by severity">
          {SEVERITIES.map((s) => {
            const on = severities.has(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggleSeverity(s)}
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors',
                  on ? 'border-accent/60 bg-accent/15 text-ink' : 'border-line/15 bg-surface/60 text-ink-2 hover:border-line/30 hover:text-ink',
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: SEVERITY_META[s].color }} aria-hidden />
                {SEVERITY_META[s].label}
              </button>
            );
          })}
          {filtersActive && (
            <button type="button" className="btn btn-ghost h-7 px-2 text-[12px]" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      <QueryBoundary
        query={query}
        skeletonRows={10}
        isEmpty={(data) => data.length === 0}
        empty={<EmptyState title="No events in this time range" message="The simulated dataset has no events in the selected window. Try a wider range." />}
      >
        {() =>
          rows.length === 0 ? (
            <EmptyState
              title="No events match your filters"
              message="Nothing in this time range matches the current search and filters."
              action={
                <button type="button" className="btn" onClick={clear}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse">
                  <thead>
                    <tr>
                      <SortHeader label="Time" column="timestamp" sort={sort} onSort={onSort} />
                      <SortHeader label="Severity" column="severity" sort={sort} onSort={onSort} />
                      <th className="th">Event</th>
                      <SortHeader label="Category" column="category" sort={sort} onSort={onSort} />
                      <SortHeader label="Source" column="sourceIp" sort={sort} onSort={onSort} />
                      <SortHeader label="Target" column="destination" sort={sort} onSort={onSort} />
                      <th className="th">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((e) => (
                      <tr
                        key={e.id}
                        className="row cursor-pointer"
                        tabIndex={0}
                        onClick={() => setSelected(e)}
                        onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), setSelected(e))}
                        aria-label={`Open event ${e.id}`}
                      >
                        <td className="td whitespace-nowrap">
                          <span className="tabular-nums text-ink">{formatDateTime(e.timestamp)}</span>
                        </td>
                        <td className="td">
                          <SeverityBadge severity={e.severity} />
                        </td>
                        <td className="td max-w-[320px]">
                          <span className="block truncate text-ink">{e.title}</span>
                          <span className="mono text-ink-3">{e.id}</span>
                        </td>
                        <td className="td whitespace-nowrap">{e.category}</td>
                        <td className="td mono">{e.sourceIp}</td>
                        <td className="td mono">{e.destination}</td>
                        <td className="td">
                          <Pill tone={ACTION_TONE[e.action]}>{titleCase(e.action)}</Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} pageCount={pageCount} total={rows.length} pageSize={prefs.pageSize} onPage={setPage} />
            </>
          )
        }
      </QueryBoundary>

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ''}
        subtitle={selected && <span className="mono">{selected.id} · simulated event</span>}
        footer={
          selected && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] text-ink-3">Creates a local demo incident linked to this event.</span>
              <button type="button" className="btn btn-primary" onClick={() => escalate(selected)}>
                <Siren size={14} aria-hidden /> Create incident
              </button>
            </div>
          )
        }
      >
        {selected && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selected.severity} />
              <Pill tone={ACTION_TONE[selected.action]}>{titleCase(selected.action)}</Pill>
              <Pill>{selected.category}</Pill>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
              <Field label="Detected">
                {formatDateTime(selected.timestamp)} <span className="text-ink-3">· {relativeTime(selected.timestamp)}</span>
              </Field>
              <Field label="Detection rule">
                <span className="mono">{selected.rule}</span>
              </Field>
              <Field label="Source address">
                <span className="mono">{selected.sourceIp}</span>
              </Field>
              <Field label="Source origin">{selected.sourceCountry ? `${COUNTRY_NAME[selected.sourceCountry]} (simulated)` : 'Internal network'}</Field>
              <Field label="Target asset">
                <span className="mono">{selected.destination}</span>
              </Field>
              <Field label="Target address">
                <span className="mono">{selected.destinationIp}</span>
              </Field>
              <Field label="Sensor">
                <span className="mono">{selected.sensor}</span>
              </Field>
              <Field label="Data source">Seeded generator (simulated)</Field>
            </dl>
          </>
        )}
      </Drawer>
    </Card>
  );
}
