import clsx from 'clsx';
import { AlertOctagon, ArrowDownRight, ArrowRight, ArrowUpRight, HeartPulse, Minus, Siren, Sparkles, Waves, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/api';
import { SeverityLegend, SeverityTrendChart } from '@/components/charts/charts';
import { Card, CardHeader, Dot, Pill, SeverityBadge, SimTag } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { useApiQuery } from '@/hooks/useApiQuery';
import { buildBrief } from '@/lib/brief';
import { formatCompact, formatNumber, pctChange } from '@/lib/format';
import { isActive, statusLabel } from '@/lib/incidents';
import { rangeMeta, relativeTime } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import { useIncidents } from '@/state/IncidentsContext';

function Delta({ current, prev }: { current: number; prev: number }) {
  const change = pctChange(current, prev);
  if (change === null) return <span className="text-[12px] text-ink-3">No prior-period baseline</span>;
  const rounded = Math.round(change);
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-ink-2">
      <Icon size={13} aria-hidden />
      <span className="tabular-nums">{Math.abs(rounded)}%</span>
      <span className="text-ink-3">{rounded > 0 ? 'more' : rounded < 0 ? 'fewer' : 'change'} vs previous period</span>
    </span>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
  footer,
  source,
  loading,
  accent,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  footer: React.ReactNode;
  source: string;
  loading?: boolean;
  accent?: string;
}) {
  return (
    <Card className="card-pad" aria-label={label}>
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line/10 bg-raised/50" style={{ color: accent ?? 'rgb(var(--accent))' }}>
          <Icon size={17} aria-hidden />
        </span>
        <SimTag source={source} />
      </div>
      <div className="eyebrow mt-5">{label}</div>
      {loading ? (
        <div className="skeleton mt-2 h-9 w-28" role="status" aria-label={`Loading ${label}`} />
      ) : (
        <div className="mt-1 text-[32px] font-semibold leading-none tracking-tight text-ink" data-testid={`stat-${label}`}>
          {value}
        </div>
      )}
      <div className="mt-3 min-h-[18px]">{loading ? null : footer}</div>
    </Card>
  );
}

const HEALTH_COLOR = { operational: '#2fb573', degraded: '#f0b429', down: '#e0484a' } as const;
const TONE_COLOR = { attention: '#f0b429', neutral: '#7d8aa3', positive: '#2fb573' } as const;

export function OverviewPage() {
  const { prefs } = useApp();
  const range = prefs.timeRange;
  const meta = rangeMeta(range);
  const query = useApiQuery(() => api.getOverview(range), [range]);
  const incidentState = useIncidents();
  const active = incidentState.incidents.filter(isActive);
  const data = query.data;
  const loading = query.status === 'loading';

  if (query.status === 'error') {
    return (
      <Card>
        <ErrorState message={query.error ?? 'Unknown error'} onRetry={query.refetch} />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total events"
          icon={Waves}
          value={data ? formatCompact(data.totalEvents) : '—'}
          loading={loading}
          source="src/data/events.ts"
          footer={data && <Delta current={data.totalEvents} prev={data.prevTotalEvents} />}
        />
        <StatTile
          label="Critical alerts"
          icon={AlertOctagon}
          accent="#e0484a"
          value={data ? formatNumber(data.criticalAlerts) : '—'}
          loading={loading}
          source="src/data/events.ts"
          footer={data && <Delta current={data.criticalAlerts} prev={data.prevCriticalAlerts} />}
        />
        <StatTile
          label="Active incidents"
          icon={Siren}
          accent="#ec835a"
          value={String(active.length)}
          loading={incidentState.status === 'loading'}
          source="src/data/incidents.ts + local edits"
          footer={
            <span className="text-[12px] text-ink-3">
              <span className="tabular-nums text-ink-2">{active.filter((i) => i.priority === 'P1').length}</span> P1 ·{' '}
              <span className="tabular-nums text-ink-2">{active.filter((i) => !i.ownerId).length}</span> unassigned
            </span>
          }
        />
        <StatTile
          label="System health"
          icon={HeartPulse}
          accent="#2fb573"
          value={data ? `${data.healthScore}%` : '—'}
          loading={loading}
          source="src/data/reference.ts"
          footer={
            data && (
              <span className="text-[12px] text-ink-3">
                <span className="tabular-nums text-ink-2">{data.health.filter((h) => h.status === 'operational').length}</span> of {data.health.length} components operational
              </span>
            )
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="card-pad xl:col-span-2">
          <CardHeader title="Event volume by severity" subtitle={`${meta.long} · ${data ? `${formatNumber(data.totalEvents)} events, ${data.blockedPct}% blocked or quarantined` : 'loading'}`} source="src/data/events.ts" />
          {loading || !data ? (
            <LoadingState rows={6} />
          ) : data.totalEvents === 0 ? (
            <EmptyState title="No events in this range" message="Widen the time range to see activity." />
          ) : (
            <>
              <SeverityTrendChart data={data.trend} height={320} />
              <div className="mt-4">
                <SeverityLegend counts={data.severityCounts} />
              </div>
            </>
          )}
        </Card>

        <Card className="card-pad">
          <CardHeader title="Sentinel Brief" subtitle="Rule-based summary, not generated by an AI model" />
          {loading || !data ? (
            <LoadingState rows={4} />
          ) : (
            <ul className="space-y-3">
              {buildBrief(data, incidentState.incidents, meta.long).map((item, i) => (
                <li key={i} className="flex gap-3 text-[13px] leading-relaxed text-ink-2">
                  <span className="mt-[7px]">
                    <Dot color={TONE_COLOR[item.tone]} />
                  </span>
                  <span>
                    <span className="sr-only">{item.tone === 'attention' ? 'Needs attention: ' : ''}</span>
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 flex items-start gap-2 border-t border-line/10 pt-4 text-[12px] text-ink-3">
            <Sparkles size={13} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Computed from threshold rules in <span className="mono">src/lib/brief.ts</span>. A model-backed brief can replace it behind the same interface.
            </span>
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="card-pad">
          <CardHeader
            title="Active incidents"
            source="src/data/incidents.ts + local edits"
            actions={
              <Link to="/incidents" className="btn btn-ghost h-7 px-2 text-[12px]">
                View all <ArrowRight size={12} aria-hidden />
              </Link>
            }
          />
          {incidentState.status === 'loading' ? (
            <LoadingState rows={4} />
          ) : incidentState.status === 'error' ? (
            <ErrorState message={incidentState.error ?? 'Unknown error'} onRetry={incidentState.reload} />
          ) : active.length === 0 ? (
            <EmptyState title="No active incidents" message="Everything in the queue is resolved." />
          ) : (
            <ul className="-mx-2 space-y-1">
              {active.slice(0, 5).map((incident) => (
                <li key={incident.id}>
                  <Link to={`/incidents?open=${incident.id}`} className="block rounded-xl px-2 py-2.5 transition-colors hover:bg-raised/50">
                    <div className="flex items-center gap-2">
                      <Pill tone={incident.priority === 'P1' ? 'bad' : incident.priority === 'P2' ? 'warn' : 'neutral'}>{incident.priority}</Pill>
                      <span className="mono text-ink-3">{incident.id}</span>
                      <span className="ml-auto text-[11.5px] text-ink-3">{statusLabel(incident.status)}</span>
                    </div>
                    <div className="mt-1.5 truncate text-[13px] font-medium text-ink">{incident.title}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="card-pad">
          <CardHeader
            title="Latest high-severity events"
            source="src/data/events.ts"
            actions={
              <Link to="/events" className="btn btn-ghost h-7 px-2 text-[12px]">
                Explore <ArrowRight size={12} aria-hidden />
              </Link>
            }
          />
          {loading || !data ? (
            <LoadingState rows={4} />
          ) : data.recentCritical.length === 0 ? (
            <EmptyState title="Nothing high or critical" message={`No high-severity events in the ${meta.long.toLowerCase()}.`} />
          ) : (
            <ul className="space-y-3">
              {data.recentCritical.map((event) => (
                <li key={event.id} className="flex items-start gap-3">
                  <SeverityBadge severity={event.severity} className="mt-0.5 w-[74px] justify-center" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] text-ink">{event.title}</div>
                    <div className="truncate text-[12px] text-ink-3">
                      <span className="mono">{event.destination}</span> · {relativeTime(event.timestamp)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="card-pad">
          <CardHeader title="System health" subtitle="Monitoring platform components" source="src/data/reference.ts" />
          {loading || !data ? (
            <LoadingState rows={5} />
          ) : (
            <ul className="divide-y divide-line/[0.07]">
              {data.health.map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <Dot color={HEALTH_COLOR[h.status]} pulse={h.status !== 'operational'} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{h.component}</span>
                  <span className={clsx('text-[12px] capitalize', h.status === 'operational' ? 'text-ink-3' : 'text-ink')}>{h.status}</span>
                  <span className="w-14 text-right text-[12px] tabular-nums text-ink-3">{h.uptimePct}%</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
