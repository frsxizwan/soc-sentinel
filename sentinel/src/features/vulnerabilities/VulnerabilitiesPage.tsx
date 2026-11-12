import { Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '@/api';
import { BarList } from '@/components/charts/charts';
import { Card, CardHeader, Pill, SearchInput, Select, SeverityBadge, SortHeader, nextSort, type SortDir } from '@/components/ui/primitives';
import { EmptyState, QueryBoundary } from '@/components/ui/states';
import { useApiQuery } from '@/hooks/useApiQuery';
import { titleCase } from '@/lib/format';
import { SEVERITIES, SEVERITY_META } from '@/lib/severity';
import { formatDate, relativeTime } from '@/lib/time';
import type { Severity, Vulnerability, VulnStatus } from '@/types';

type SortKey = 'score' | 'dueAt' | 'asset' | 'id';

const STATUS_TONE: Record<VulnStatus, 'bad' | 'warn' | 'good' | 'neutral'> = {
  open: 'bad',
  in_remediation: 'warn',
  patched: 'good',
  accepted: 'neutral',
};

const isUnresolved = (v: Vulnerability) => v.status === 'open' || v.status === 'in_remediation';
const isOverdue = (v: Vulnerability, now: number) => isUnresolved(v) && Date.parse(v.dueAt) < now;

export function VulnerabilitiesPage() {
  const query = useApiQuery(() => api.getVulnerabilities(), []);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'overdue' | VulnStatus>('all');
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'score', dir: 'desc' });
  const [expanded, setExpanded] = useState<string | null>(null);
  const now = Date.now();

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = (query.data ?? []).filter(
      (v) =>
        (status === 'all' || (status === 'overdue' ? isOverdue(v, now) : v.status === status)) &&
        (severity === 'all' || v.severity === severity) &&
        (!q || [v.id, v.title, v.asset, v.component].some((s) => s.toLowerCase().includes(q))),
    );
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      return av === bv ? a.id.localeCompare(b.id) : (av < bv ? -1 : 1) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, search, status, severity, sort]);

  const onSort = (key: SortKey) => setSort((s) => nextSort(s, key));
  const clear = () => {
    setSearch('');
    setStatus('all');
    setSeverity('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-accent/25 bg-accent/[0.07] px-4 py-3 text-[13px] leading-relaxed text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <p>
          <strong className="font-medium text-ink">Mock records.</strong> Identifiers use a <span className="mono">SIM-</span> prefix and are not real CVE numbers. Component names are generic and
          no record describes a real product flaw. No scanning is performed.
        </p>
      </div>

      <QueryBoundary query={query} skeletonRows={4}>
        {(data) => {
          const unresolved = data.filter(isUnresolved);
          const stats = [
            { label: 'Unresolved', value: unresolved.length, hint: `of ${data.length} tracked` },
            { label: 'Critical unresolved', value: unresolved.filter((v) => v.severity === 'critical').length, hint: '7-day remediation target' },
            { label: 'Past due', value: data.filter((v) => isOverdue(v, now)).length, hint: 'beyond remediation date' },
            { label: 'Actively exploited', value: unresolved.filter((v) => v.exploitMaturity === 'active').length, hint: 'simulated exploit status' },
          ];
          return (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="grid grid-cols-2 gap-4 xl:col-span-2">
                {stats.map((s) => (
                  <Card key={s.label} className="card-pad" aria-label={s.label}>
                    <div className="eyebrow">{s.label}</div>
                    <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight tabular-nums text-ink">{s.value}</div>
                    <div className="mt-2 text-[12px] text-ink-3">{s.hint}</div>
                  </Card>
                ))}
              </div>
              <Card className="card-pad">
                <CardHeader title="Unresolved by severity" source="src/data/vulnerabilities.ts" />
                <BarList
                  items={SEVERITIES.filter((s) => s !== 'info').map((s) => ({ name: SEVERITY_META[s].label, value: unresolved.filter((v) => v.severity === s).length }))}
                  colorFor={(name) => SEVERITY_META[name.toLowerCase() as Severity].color}
                  onSelect={(name) => setSeverity(name.toLowerCase() as Severity)}
                  emptyLabel="Nothing unresolved."
                />
              </Card>
            </div>
          );
        }}
      </QueryBoundary>

      <Card>
        <div className="card-pad pb-4">
          <CardHeader title="Vulnerability records" subtitle="Click a row for description and remediation." source="src/data/vulnerabilities.ts" />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput label="Search vulnerabilities" placeholder="Search ID, title, asset, component…" value={search} onChange={setSearch} className="min-w-[220px] flex-1" />
            <Select
              label="Filter by status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'overdue', label: 'Past due' },
                { value: 'open', label: 'Open' },
                { value: 'in_remediation', label: 'In remediation' },
                { value: 'patched', label: 'Patched' },
                { value: 'accepted', label: 'Risk accepted' },
              ]}
            />
            <Select
              label="Filter by severity"
              value={severity}
              onChange={setSeverity}
              options={[{ value: 'all', label: 'All severities' }, ...SEVERITIES.filter((s) => s !== 'info').map((s) => ({ value: s, label: SEVERITY_META[s].label }))]}
            />
          </div>
        </div>
        <QueryBoundary query={query} skeletonRows={8}>
          {(data) =>
            rows.length === 0 ? (
              <EmptyState
                title="No vulnerabilities match"
                message="Try a different search term or clear the filters."
                action={
                  <button type="button" className="btn" onClick={clear}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse">
                  <thead>
                    <tr>
                      <SortHeader label="ID" column="id" sort={sort} onSort={onSort} />
                      <th className="th">Title</th>
                      <SortHeader label="Score" column="score" sort={sort} onSort={onSort} />
                      <SortHeader label="Asset" column="asset" sort={sort} onSort={onSort} />
                      <th className="th">Status</th>
                      <SortHeader label="Due" column="dueAt" sort={sort} onSort={onSort} />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((v) => {
                      const open = expanded === v.id;
                      const toggle = () => setExpanded(open ? null : v.id);
                      return (
                        <VulnRow key={v.id} vuln={v} open={open} onToggle={toggle} overdue={isOverdue(v, now)} />
                      );
                    })}
                  </tbody>
                </table>
                <p className="border-t border-line/10 px-4 py-3 text-[12.5px] text-ink-3">
                  {rows.length} of {data.length} records
                </p>
              </div>
            )
          }
        </QueryBoundary>
      </Card>
    </div>
  );
}

function VulnRow({ vuln: v, open, onToggle, overdue }: { vuln: Vulnerability; open: boolean; onToggle: () => void; overdue: boolean }) {
  return (
    <>
      <tr className="row cursor-pointer" tabIndex={0} aria-expanded={open} onClick={onToggle} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle())}>
        <td className="td mono whitespace-nowrap text-ink">{v.id}</td>
        <td className="td max-w-[340px]">
          <span className="block truncate text-ink">{v.title}</span>
          <span className="text-[12px] text-ink-3">{v.component}</span>
        </td>
        <td className="td">
          <span className="flex items-center gap-2">
            <span className="w-7 tabular-nums text-ink">{v.score.toFixed(1)}</span>
            <SeverityBadge severity={v.severity} />
          </span>
        </td>
        <td className="td mono">{v.asset}</td>
        <td className="td">
          <Pill tone={STATUS_TONE[v.status]}>{v.status === 'accepted' ? 'Risk accepted' : titleCase(v.status)}</Pill>
        </td>
        <td className="td whitespace-nowrap">
          {formatDate(v.dueAt)}
          {overdue && (
            <Pill tone="bad" className="ml-2">
              Past due
            </Pill>
          )}
        </td>
      </tr>
      {open && (
        <tr className="border-t border-line/[0.07] bg-surface/60">
          <td colSpan={6} className="px-4 py-4">
            <dl className="grid grid-cols-1 gap-4 text-[13px] md:grid-cols-[2fr_2fr_1fr_1fr]">
              <div>
                <dt className="eyebrow mb-1">Description</dt>
                <dd className="text-ink-2">{v.description}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Remediation</dt>
                <dd className="text-ink-2">{v.remediation}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Exploit status (simulated)</dt>
                <dd className="text-ink">{titleCase(v.exploitMaturity)}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Published</dt>
                <dd className="text-ink">
                  {formatDate(v.publishedAt)} <span className="text-ink-3">· {relativeTime(v.publishedAt)}</span>
                </dd>
              </div>
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
