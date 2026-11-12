import { Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '@/api';
import { BarList } from '@/components/charts/charts';
import { Card, CardHeader, Pill, SearchInput, Select, SeverityBadge, SortHeader, nextSort, type SortDir } from '@/components/ui/primitives';
import { EmptyState, QueryBoundary } from '@/components/ui/states';
import { COUNTRY_NAME } from '@/data/reference';
import { useApiQuery } from '@/hooks/useApiQuery';
import { formatNumber } from '@/lib/format';
import { SEVERITIES, SEVERITY_META } from '@/lib/severity';
import { formatDate, rangeMeta, relativeTime } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import type { IndicatorRow, Severity } from '@/types';

type SortKey = 'riskScore' | 'hits' | 'ip' | 'lastSeen';

function RiskMeter({ score, severity }: { score: number; severity: Severity }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-raised/80" aria-hidden>
        <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: SEVERITY_META[severity].color }} />
      </div>
      <span className="w-6 text-right tabular-nums text-ink">{score}</span>
    </div>
  );
}

export function ThreatIntelPage() {
  const { prefs } = useApp();
  const range = prefs.timeRange;
  const query = useApiQuery(() => api.getThreatIntel(range), [range]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'riskScore', dir: 'desc' });
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(() => {
    const all = query.data?.indicators ?? [];
    const q = search.trim().toLowerCase();
    const filtered = all.filter(
      (i) =>
        (category === 'all' || i.category === category) &&
        (severity === 'all' || i.severity === severity) &&
        (!q || [i.ip, i.category, i.feed, COUNTRY_NAME[i.countryCode], ...i.tags].some((v) => v.toLowerCase().includes(q))),
    );
    const dir = sort.dir === 'asc' ? 1 : -1;
    const value = (i: IndicatorRow) => (sort.key === 'lastSeen' ? i.lastSeen ?? '' : i[sort.key]);
    return [...filtered].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir;
    });
  }, [query.data, search, category, severity, sort]);

  const categories = useMemo(() => [...new Set((query.data?.indicators ?? []).map((i) => i.category))].sort(), [query.data]);
  const onSort = (key: SortKey) => setSort((s) => nextSort(s, key));
  const clear = () => {
    setSearch('');
    setCategory('all');
    setSeverity('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-accent/25 bg-accent/[0.07] px-4 py-3 text-[13px] leading-relaxed text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <p>
          <strong className="font-medium text-ink">Simulated intelligence.</strong> All addresses come from the RFC 5737 documentation ranges, which are never routed on the internet.
          Reputation scores, categories and countries are generated for this demo and say nothing about any real IP address, network or country.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <CardHeader title="Simulated origin by country" subtitle={`External-source events · ${rangeMeta(range).long.toLowerCase()}`} source="src/data/events.ts × reference.ts" />
          <QueryBoundary query={query} skeletonRows={6}>
            {(data) => (
              <div className="grid grid-cols-1 gap-x-10 gap-y-2.5 md:grid-cols-2">
                {[data.countries.slice(0, 6), data.countries.slice(6)].map((half, i) => (
                  <BarList
                    key={i}
                    items={half.map((c) => ({ name: c.name, value: c.events, hint: `${c.indicators} IPs` }))}
                    scale={{ max: Math.max(1, data.countries[0]?.events ?? 0), total: data.externalEvents }}
                    emptyLabel={i === 0 ? 'No external events in this range.' : ''}
                  />
                ))}
              </div>
            )}
          </QueryBoundary>
        </Card>

        <Card className="card-pad">
          <CardHeader title="Indicators by severity" subtitle="All tracked indicators" source="src/data/threatIntel.ts" />
          <QueryBoundary query={query} skeletonRows={5}>
            {(data) => (
              <>
                <BarList
                  items={SEVERITIES.map((s) => ({ name: SEVERITY_META[s].label, value: data.severityCounts[s] }))}
                  colorFor={(name) => SEVERITY_META[name.toLowerCase() as Severity].color}
                  onSelect={(name) => setSeverity(name.toLowerCase() as Severity)}
                />
                <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line/10 pt-4">
                  <div>
                    <dt className="eyebrow">Indicators</dt>
                    <dd className="mt-1 text-[22px] font-semibold tabular-nums text-ink">{data.indicators.length}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow">External events</dt>
                    <dd className="mt-1 text-[22px] font-semibold tabular-nums text-ink">{formatNumber(data.externalEvents)}</dd>
                  </div>
                </dl>
              </>
            )}
          </QueryBoundary>
        </Card>
      </div>

      <Card>
        <div className="card-pad pb-4">
          <CardHeader title="IP reputation" subtitle="Click a row for indicator details. Selecting a severity bar above filters this table." source="src/data/threatIntel.ts" />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput label="Search indicators" placeholder="Search IP, category, tag, country…" value={search} onChange={setSearch} className="min-w-[220px] flex-1" />
            <Select label="Filter by category" value={category} onChange={setCategory} options={[{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))]} />
            <Select
              label="Filter by severity"
              value={severity}
              onChange={setSeverity}
              options={[{ value: 'all', label: 'All severities' }, ...SEVERITIES.map((s) => ({ value: s, label: SEVERITY_META[s].label }))]}
            />
          </div>
        </div>
        <QueryBoundary query={query} skeletonRows={8}>
          {() =>
            rows.length === 0 ? (
              <EmptyState
                title="No indicators match"
                message="Try a different search term or clear the filters."
                action={
                  <button type="button" className="btn" onClick={clear}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead>
                    <tr>
                      <SortHeader label="IP address" column="ip" sort={sort} onSort={onSort} />
                      <SortHeader label="Risk score" column="riskScore" sort={sort} onSort={onSort} />
                      <th className="th">Severity</th>
                      <th className="th">Category</th>
                      <th className="th">Country (simulated)</th>
                      <SortHeader label="Hits" column="hits" sort={sort} onSort={onSort} align="right" />
                      <SortHeader label="Last seen" column="lastSeen" sort={sort} onSort={onSort} />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((i) => (
                      <IndicatorRows key={i.ip} indicator={i} open={selected === i.ip} onToggle={() => setSelected((s) => (s === i.ip ? null : i.ip))} />
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-line/10 px-4 py-3 text-[12.5px] text-ink-3">
                  {rows.length} of {query.data?.indicators.length ?? 0} indicators
                </p>
              </div>
            )
          }
        </QueryBoundary>
      </Card>
    </div>
  );
}

function IndicatorRows({ indicator: i, open, onToggle }: { indicator: IndicatorRow; open: boolean; onToggle: () => void }) {
  return (
    <>
      <tr
        className="row cursor-pointer"
        onClick={onToggle}
        tabIndex={0}
        aria-expanded={open}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle())}
      >
        <td className="td mono text-ink">{i.ip}</td>
        <td className="td">
          <RiskMeter score={i.riskScore} severity={i.severity} />
        </td>
        <td className="td">
          <SeverityBadge severity={i.severity} />
        </td>
        <td className="td">{i.category}</td>
        <td className="td">{COUNTRY_NAME[i.countryCode]}</td>
        <td className="td text-right tabular-nums text-ink">{formatNumber(i.hits)}</td>
        <td className="td whitespace-nowrap">{i.lastSeen ? relativeTime(i.lastSeen) : <span className="text-ink-3">Not in range</span>}</td>
      </tr>
      {open && (
        <tr className="border-t border-line/[0.07] bg-surface/60">
          <td colSpan={7} className="px-4 py-4">
            <dl className="grid grid-cols-2 gap-4 text-[13px] md:grid-cols-4">
              <div>
                <dt className="eyebrow mb-1">Feed</dt>
                <dd className="text-ink">{i.feed}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">First seen</dt>
                <dd className="text-ink">{formatDate(i.firstSeen)}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Tags</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {i.tags.map((t) => (
                    <Pill key={t}>{t}</Pill>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Address range</dt>
                <dd className="text-ink">RFC 5737 documentation block — not a real host</dd>
              </div>
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
