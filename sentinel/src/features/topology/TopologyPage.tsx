import clsx from 'clsx';
import { Camera, Cloud, Database, Globe, Lock, LockOpen, Monitor, Network, Router, Server, Shield, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '@/api';
import { Card, CardHeader, Dot, Field, Pill, Segmented, SeverityBadge } from '@/components/ui/primitives';
import { EmptyState, QueryBoundary } from '@/components/ui/states';
import { useApiQuery } from '@/hooks/useApiQuery';
import { formatNumber, titleCase } from '@/lib/format';
import { rangeMeta, relativeTime } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import type { NetworkLink, NetworkNode, NodeStatus, NodeType, SecurityEvent, Topology } from '@/types';

const ICONS: Record<NodeType, LucideIcon> = {
  internet: Globe,
  cloud: Cloud,
  firewall: Shield,
  router: Router,
  switch: Network,
  server: Server,
  database: Database,
  workstation: Monitor,
  iot: Camera,
};

export const STATUS_META: Record<NodeStatus, { label: string; color: string }> = {
  healthy: { label: 'Healthy', color: '#2fb573' },
  degraded: { label: 'Degraded', color: '#f0b429' },
  alert: { label: 'Alert', color: '#e0484a' },
  offline: { label: 'Offline', color: '#7d8aa3' },
};

const LINK_COLOR: Record<NetworkLink['status'], string> = {
  normal: 'rgba(120,150,205,0.42)',
  elevated: '#f0b429',
  blocked: '#e0484a',
};

type StatusFilter = 'all' | NodeStatus;

export function TopologyPage() {
  const { prefs } = useApp();
  const range = prefs.timeRange;
  const topology = useApiQuery(() => api.getTopology(), []);
  const events = useApiQuery(() => api.getEvents(range), [range]);
  const [selectedId, setSelectedId] = useState<string | null>('web-02');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('all');

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="card-pad min-w-0">
        <CardHeader
          title="Network map"
          subtitle="Select a node to inspect it. Tab and Enter work too."
          source="src/data/topology.ts"
          actions={
            <Segmented
              size="sm"
              label="Filter nodes by status"
              value={filter}
              onChange={setFilter}
              options={[{ value: 'all', label: 'All' }, ...(['alert', 'degraded', 'offline'] as const).map((s) => ({ value: s, label: STATUS_META[s].label }))]}
            />
          }
        />
        <QueryBoundary query={topology} skeletonRows={9}>
          {(data) => <TopologyMap data={data} selectedId={selectedId} hoverId={hoverId} filter={filter} onSelect={setSelectedId} onHover={setHoverId} />}
        </QueryBoundary>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line/10 pt-4 text-[12px] text-ink-2">
          {(Object.keys(STATUS_META) as NodeStatus[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <Dot color={STATUS_META[s].color} /> {STATUS_META[s].label}
            </span>
          ))}
          <span className="hidden h-3 w-px bg-line/20 sm:block" aria-hidden />
          {(['normal', 'elevated', 'blocked'] as const).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className="h-0.5 w-5 rounded" style={{ backgroundColor: LINK_COLOR[s] }} aria-hidden /> {titleCase(s)} link
            </span>
          ))}
        </div>
      </Card>

      <Card className="card-pad h-fit xl:sticky xl:top-24" aria-label="Node details">
        <QueryBoundary query={topology} skeletonRows={6}>
          {(data) => {
            const node = data.nodes.find((nd) => nd.id === selectedId);
            if (!node) return <EmptyState title="No node selected" message="Select a node on the map to see its details, connections and recent events." />;
            return (
              <NodeDetail
                node={node}
                topology={data}
                events={events.data}
                eventsLoading={events.status === 'loading'}
                eventsError={events.status === 'error'}
                rangeLabel={rangeMeta(range).long.toLowerCase()}
                onSelect={setSelectedId}
              />
            );
          }}
        </QueryBoundary>
      </Card>
    </div>
  );
}

function TopologyMap({
  data,
  selectedId,
  hoverId,
  filter,
  onSelect,
  onHover,
}: {
  data: Topology;
  selectedId: string | null;
  hoverId: string | null;
  filter: StatusFilter;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}) {
  const byId = useMemo(() => new Map(data.nodes.map((nd) => [nd.id, nd])), [data.nodes]);
  const focusId = hoverId ?? selectedId;
  const neighbours = useMemo(() => {
    const set = new Set<string>();
    if (!focusId) return set;
    set.add(focusId);
    for (const link of data.links) {
      if (link.source === focusId) set.add(link.target);
      if (link.target === focusId) set.add(link.source);
    }
    return set;
  }, [data.links, focusId]);

  // A status filter dims hard; a selection only recedes the rest so the map stays readable.
  const nodeOpacity = (node: NetworkNode) => (filter !== 'all' ? (node.status === filter ? 1 : 0.22) : focusId && !neighbours.has(node.id) ? 0.55 : 1);

  return (
    <div className="overflow-x-auto">
      <p className="mb-2 text-[12px] text-ink-3 sm:hidden">Scroll sideways to see the whole map.</p>
      <svg viewBox="0 0 980 620" className="h-auto w-full min-w-[640px]" role="group" aria-label="Simulated network topology diagram">
        <defs>
          <filter id="node-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <rect x="0" y="0" width="980" height="620" fill="transparent" onClick={() => onSelect(null)} />

        {data.zones.map((zone) => (
          <g key={zone.id} pointerEvents="none">
            <rect x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx="18" fill="rgba(120,150,205,0.035)" stroke="rgba(120,150,205,0.14)" strokeDasharray="3 5" />
            <text x={zone.x + 14} y={zone.y + 21} fill="#808da7" fontSize="10.5" fontWeight="600" letterSpacing="1.3">
              {zone.label.toUpperCase()}
            </text>
          </g>
        ))}

        {data.links.map((link) => {
          const a = byId.get(link.source)!;
          const b = byId.get(link.target)!;
          const active = focusId !== null && (link.source === focusId || link.target === focusId);
          const opacity = filter !== 'all' ? 0.2 : focusId !== null && !active ? 0.5 : 1;
          return (
            <g key={link.id} opacity={opacity} pointerEvents="none">
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={LINK_COLOR[link.status]} strokeWidth={active ? 2.2 : 1.3} strokeLinecap="round" />
              {active && link.status !== 'blocked' && (
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#cfe0ff" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 10" className="animate-dash" opacity="0.9" />
              )}
            </g>
          );
        })}

        {data.nodes.map((node) => {
          const Icon = ICONS[node.type];
          const selected = node.id === selectedId;
          const color = STATUS_META[node.status].color;
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`${node.label}, ${node.role}, status ${STATUS_META[node.status].label}`}
              data-testid={`node-${node.id}`}
              className="cursor-pointer outline-none [&:focus-visible>circle.ring]:stroke-white"
              opacity={nodeOpacity(node)}
              onClick={() => onSelect(selected ? null : node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(selected ? null : node.id);
                }
              }}
              onMouseEnter={() => onHover(node.id)}
              onMouseLeave={() => onHover(null)}
              style={{ transition: 'opacity 180ms ease' }}
            >
              {(selected || node.status === 'alert') && <circle cx={node.x} cy={node.y} r="24" fill={selected ? '#5694ff' : color} opacity="0.35" filter="url(#node-glow)" />}
              <circle className="ring" cx={node.x} cy={node.y} r="21" fill="rgb(var(--panel))" stroke={selected ? '#5694ff' : 'rgba(148,170,210,0.32)'} strokeWidth={selected ? 2 : 1.2} />
              <Icon x={node.x - 9} y={node.y - 9} width={18} height={18} color={selected ? '#e9eef8' : '#a8b4cb'} strokeWidth={1.7} aria-hidden />
              <circle cx={node.x + 15} cy={node.y - 15} r="5" fill={color} stroke="rgb(var(--panel))" strokeWidth="2" />
              <text x={node.x} y={node.y + 37} textAnchor="middle" fill={selected ? '#e9eef8' : '#a8b4cb'} fontSize="11" fontWeight={selected ? 600 : 500}>
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function NodeDetail({
  node,
  topology,
  events,
  eventsLoading,
  eventsError,
  rangeLabel,
  onSelect,
}: {
  node: NetworkNode;
  topology: Topology;
  events: SecurityEvent[] | undefined;
  eventsLoading: boolean;
  eventsError: boolean;
  rangeLabel: string;
  onSelect: (id: string) => void;
}) {
  const Icon = ICONS[node.type];
  const status = STATUS_META[node.status];
  const links = topology.links.filter((lk) => lk.source === node.id || lk.target === node.id);
  const nodeEvents = (events ?? []).filter((e) => e.destination === node.label);
  const zone = topology.zones.find((z) => z.id === node.zone)!;

  return (
    <div data-testid="node-detail">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line/15 bg-raised/60 text-ink-2">
          <Icon size={20} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="mono truncate text-[15px] font-semibold text-ink">{node.label}</h2>
          <p className="text-[12.5px] text-ink-3">{node.role}</p>
        </div>
      </div>
      <div className="mt-4">
        <Pill tone={node.status === 'healthy' ? 'good' : node.status === 'alert' ? 'bad' : node.status === 'degraded' ? 'warn' : 'neutral'}>
          <Dot color={status.color} /> {status.label}
        </Pill>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4">
        <Field label="IP address">
          <span className="mono">{node.ip}</span>
        </Field>
        <Field label="Zone">{zone.label}</Field>
        <Field label="Type">{titleCase(node.type)}</Field>
        <Field label="Platform">{node.os}</Field>
      </dl>

      <h3 className="eyebrow mb-2 mt-6">Connections ({links.length})</h3>
      <ul className="space-y-1">
        {links.map((link) => {
          const peerId = link.source === node.id ? link.target : link.source;
          const LockIcon = link.encrypted ? Lock : LockOpen;
          return (
            <li key={link.id}>
              <button type="button" onClick={() => onSelect(peerId)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-raised/50">
                <span className="h-0.5 w-4 shrink-0 rounded" style={{ backgroundColor: LINK_COLOR[link.status] }} aria-hidden />
                <span className="mono flex-1 truncate text-ink">{peerId}</span>
                <span className={clsx('text-[11.5px]', link.status === 'normal' ? 'text-ink-3' : 'text-ink')}>{titleCase(link.status)}</span>
                <span className="w-16 text-right tabular-nums text-ink-3">{link.throughputMbps} Mbps</span>
                <LockIcon size={12} className="text-ink-3" aria-label={link.encrypted ? 'Encrypted' : 'Unencrypted'} />
              </button>
            </li>
          );
        })}
      </ul>

      <h3 className="eyebrow mb-2 mt-6">Events targeting this asset · {rangeLabel}</h3>
      {eventsLoading ? (
        <div className="skeleton h-16" role="status" aria-label="Loading events" />
      ) : eventsError ? (
        <p className="text-[12.5px] text-ink-3">Events could not be loaded.</p>
      ) : nodeEvents.length === 0 ? (
        <p className="text-[12.5px] text-ink-3">No events for this asset in the selected range.</p>
      ) : (
        <>
          <p className="mb-2 text-[22px] font-semibold tabular-nums text-ink">{formatNumber(nodeEvents.length)}</p>
          <ul className="space-y-2">
            {nodeEvents.slice(0, 4).map((e) => (
              <li key={e.id} className="flex items-start gap-2.5 text-[12.5px]">
                <SeverityBadge severity={e.severity} className="mt-px w-[70px] shrink-0 justify-center" />
                <span className="min-w-0">
                  <span className="block truncate text-ink">{e.title}</span>
                  <span className="text-ink-3">{relativeTime(e.timestamp)}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
