import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/api';
import { ActivityHeatmap, BarList, CHART, SeverityLegend, SeverityTrendChart, TooltipCard } from '@/components/charts/charts';
import { Card, CardHeader, Tabs } from '@/components/ui/primitives';
import { EmptyState, QueryBoundary } from '@/components/ui/states';
import { useApiQuery } from '@/hooks/useApiQuery';
import { formatNumber } from '@/lib/format';
import { INCIDENT_STATUSES } from '@/lib/incidents';
import { SEVERITIES, emptySeverityCounts } from '@/lib/severity';
import { rangeMeta } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import { useIncidents } from '@/state/IncidentsContext';
import type { AnalyticsSummary, SeverityCounts, TrendBucket } from '@/types';

type TabId = 'volume' | 'breakdown' | 'response';

function sumSeverities(trend: TrendBucket[]): SeverityCounts {
  const totals = emptySeverityCounts();
  for (const bucket of trend) for (const s of SEVERITIES) totals[s] += bucket[s];
  return totals;
}

function MttrTooltip({ active, payload }: { active?: boolean; payload?: { payload: AnalyticsSummary['mttr'][number] }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return <TooltipCard title={`Week of ${p.label}`} rows={[{ name: 'MTTR (hours)', value: p.hours, color: CHART.series }, { name: 'Target (hours)', value: p.target, color: CHART.seriesMuted }]} />;
}

export function AnalyticsPage() {
  const { prefs } = useApp();
  const range = prefs.timeRange;
  const meta = rangeMeta(range);
  const query = useApiQuery(() => api.getAnalytics(range), [range]);
  const { incidents } = useIncidents();
  const [tab, setTab] = useState<TabId>('volume');
  const noEvents = (d: AnalyticsSummary) => d.totalEvents === 0;
  const empty = <EmptyState title="No events in this range" message="Widen the time range to see trends." />;

  return (
    <div className="space-y-6">
      <Tabs
        label="Analytics views"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'volume', label: 'Volume & timing' },
          { value: 'breakdown', label: 'Breakdown' },
          { value: 'response', label: 'Response' },
        ]}
      />

      {tab === 'volume' && (
        <div className="space-y-6" role="tabpanel" aria-label="Volume and timing">
          <Card className="card-pad">
            <CardHeader title="Events over time" subtitle={`${meta.long} · stacked by severity`} source="src/data/events.ts" />
            <QueryBoundary query={query} skeletonRows={7} isEmpty={noEvents} empty={empty}>
              {(data) => (
                <>
                  <SeverityTrendChart data={data.trend} variant="bar" height={300} />
                  <div className="mt-4">
                    <SeverityLegend counts={sumSeverities(data.trend)} />
                  </div>
                </>
              )}
            </QueryBoundary>
          </Card>
          <Card className="card-pad">
            <CardHeader title="Activity by day and hour" subtitle={`${meta.long} · local time`} source="src/data/events.ts" />
            <QueryBoundary query={query} skeletonRows={6} isEmpty={noEvents} empty={empty}>
              {(data) => <ActivityHeatmap matrix={data.heatmap} />}
            </QueryBoundary>
          </Card>
        </div>
      )}

      {tab === 'breakdown' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" role="tabpanel" aria-label="Breakdown">
          <Card className="card-pad">
            <CardHeader title="By category" subtitle={meta.long} source="src/data/events.ts" />
            <QueryBoundary query={query} skeletonRows={6} isEmpty={noEvents} empty={empty}>
              {(data) => <BarList items={data.byCategory} />}
            </QueryBoundary>
          </Card>
          <Card className="card-pad">
            <CardHeader title="Most targeted assets" subtitle={meta.long} source="src/data/events.ts" />
            <QueryBoundary query={query} skeletonRows={6} isEmpty={noEvents} empty={empty}>
              {(data) => <BarList items={data.topAssets} />}
            </QueryBoundary>
          </Card>
          <Card className="card-pad">
            <CardHeader title="Response action" subtitle={meta.long} source="src/data/events.ts" />
            <QueryBoundary query={query} skeletonRows={4} isEmpty={noEvents} empty={empty}>
              {(data) => <BarList items={data.byAction} />}
            </QueryBoundary>
          </Card>
        </div>
      )}

      {tab === 'response' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" role="tabpanel" aria-label="Response">
          <Card className="card-pad lg:col-span-2">
            <CardHeader title="Mean time to resolve" subtitle="Hours per week, last 12 weeks · independent of the time-range selector" source="static series in src/api/mockClient.ts" />
            <QueryBoundary query={query} skeletonRows={7}>
              {(data) => (
                <>
                  <div style={{ height: 280 }} role="img" aria-label={`Mean time to resolve fell from ${data.mttr[0].hours} to ${data.mttr[data.mttr.length - 1].hours} hours over 12 weeks against a 12 hour target.`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.mttr} margin={{ top: 12, right: 16, bottom: 0, left: -12 }}>
                        <CartesianGrid stroke={CHART.grid} vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: CHART.tick, fontSize: 11 }} tickLine={false} axisLine={{ stroke: CHART.axis }} minTickGap={24} />
                        <YAxis tick={{ fill: CHART.tick, fontSize: 11 }} tickLine={false} axisLine={false} width={48} domain={[0, 'auto']} unit="h" />
                        <Tooltip content={<MttrTooltip />} cursor={{ stroke: CHART.axis }} />
                        <ReferenceLine y={12} stroke={CHART.seriesMuted} strokeDasharray="4 4" label={{ value: 'Target 12h', position: 'insideTopRight', fill: CHART.tick, fontSize: 11 }} />
                        <Line type="monotone" dataKey="hours" stroke={CHART.series} strokeWidth={2} dot={{ r: 3, fill: CHART.series, stroke: 'rgb(16,24,42)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-3 text-[12.5px] text-ink-3">
                    Latest week: <span className="tabular-nums text-ink">{data.mttr[data.mttr.length - 1].hours}h</span> against a 12h target.
                  </p>
                </>
              )}
            </QueryBoundary>
          </Card>
          <Card className="card-pad">
            <CardHeader title="Incidents by status" subtitle="Live from your local incident queue" source="src/data/incidents.ts + local edits" />
            <BarList items={INCIDENT_STATUSES.map((s) => ({ name: s.label, value: incidents.filter((i) => i.status === s.id).length }))} emptyLabel="No incidents." />
            <p className="mt-4 border-t border-line/10 pt-4 text-[12.5px] text-ink-3">
              <span className="tabular-nums text-ink">{formatNumber(incidents.length)}</span> incidents in total. Change a status in Incidents and this updates.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
