import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '@/lib/format';
import { SEVERITIES, SEVERITY_META } from '@/lib/severity';
import type { Severity, SeverityCounts, TrendBucket } from '@/types';

export const CHART = {
  grid: 'rgba(148,170,210,0.10)',
  axis: 'rgba(148,170,210,0.22)',
  tick: '#808da7',
  series: '#3987e5',
  seriesMuted: '#5b6b8c',
};

const axisProps = {
  tick: { fill: CHART.tick, fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: CHART.axis },
} as const;

interface TooltipRow {
  name: string;
  value: number;
  color: string;
}

export function TooltipCard({ title, rows, total }: { title: string; rows: TooltipRow[]; total?: number }) {
  return (
    <div className="min-w-[150px] rounded-xl border border-line/20 bg-surface/95 px-3 py-2.5 text-[12px] shadow-2xl backdrop-blur">
      <div className="mb-1.5 font-medium text-ink">{title}</div>
      {rows.map((row) => (
        <div key={row.name} className="flex items-center justify-between gap-4 py-px text-ink-2">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: row.color }} />
            {row.name}
          </span>
          <span className="tabular-nums text-ink">{formatNumber(row.value)}</span>
        </div>
      ))}
      {total !== undefined && (
        <div className="mt-1.5 flex justify-between border-t border-line/10 pt-1.5 text-ink-2">
          <span>Total</span>
          <span className="tabular-nums text-ink">{formatNumber(total)}</span>
        </div>
      )}
    </div>
  );
}

function SeverityTooltip({ active, payload }: { active?: boolean; payload?: { payload: TrendBucket }[] }) {
  if (!active || !payload?.length) return null;
  const bucket = payload[0].payload;
  return (
    <TooltipCard
      title={bucket.label}
      total={bucket.total}
      rows={SEVERITIES.map((s) => ({ name: SEVERITY_META[s].label, value: bucket[s], color: SEVERITY_META[s].color }))}
    />
  );
}

export function SeverityLegend({ counts }: { counts?: SeverityCounts }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
      {SEVERITIES.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: SEVERITY_META[s].color }} aria-hidden />
          {SEVERITY_META[s].label}
          {counts && <span className="tabular-nums text-ink-3">{formatNumber(counts[s])}</span>}
        </li>
      ))}
    </ul>
  );
}

// Stacked bottom-up: the most severe sits on the baseline where it is easiest to read.
const STACK_ORDER: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

/** Event volume over time, stacked by severity. `variant` picks area (overview) or bars (analytics). */
export function SeverityTrendChart({ data, variant = 'area', height = 260 }: { data: TrendBucket[]; variant?: 'area' | 'bar'; height?: number }) {
  const common = { data, margin: { top: 8, right: 8, bottom: 0, left: -12 } };
  const axes = (
    <>
      <CartesianGrid stroke={CHART.grid} vertical={false} />
      <XAxis dataKey="label" {...axisProps} minTickGap={36} interval="preserveStartEnd" />
      <YAxis {...axisProps} axisLine={false} allowDecimals={false} width={48} />
      <Tooltip content={<SeverityTooltip />} cursor={variant === 'area' ? { stroke: CHART.axis } : { fill: 'rgba(148,170,210,0.06)' }} />
    </>
  );
  return (
    <div style={{ height }} role="img" aria-label="Event volume over time, stacked by severity. A table of the same data is available in the event explorer.">
      <ResponsiveContainer width="100%" height="100%">
        {variant === 'area' ? (
          <AreaChart {...common}>
            {axes}
            {STACK_ORDER.map((s) => (
              <Area
                key={s}
                type="monotone"
                dataKey={s}
                name={SEVERITY_META[s].label}
                stackId="sev"
                stroke={SEVERITY_META[s].color}
                strokeWidth={1.5}
                fill={SEVERITY_META[s].color}
                fillOpacity={0.28}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        ) : (
          <BarChart {...common} barCategoryGap="22%">
            {axes}
            {STACK_ORDER.map((s, i) => (
              <Bar
                key={s}
                dataKey={s}
                name={SEVERITY_META[s].label}
                stackId="sev"
                fill={SEVERITY_META[s].color}
                stroke="rgb(16,24,42)"
                strokeWidth={1}
                radius={i === STACK_ORDER.length - 1 ? [3, 3, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

/** Ranked horizontal bars in plain HTML: one hue, value labels, keyboard-reachable rows. */
export function BarList({
  items,
  color = CHART.series,
  colorFor,
  unit = '',
  emptyLabel = 'No data in this range.',
  onSelect,
  scale,
}: {
  /** Override the max and total, for one ranking split across several lists. */
  scale?: { max: number; total: number };
  items: { name: string; value: number; hint?: string }[];
  color?: string;
  colorFor?: (name: string) => string;
  unit?: string;
  emptyLabel?: string;
  onSelect?: (name: string) => void;
}) {
  const max = scale?.max ?? Math.max(1, ...items.map((i) => i.value));
  const total = scale?.total ?? items.reduce((sum, i) => sum + i.value, 0);
  if (total === 0) return <p className="py-8 text-center text-[13px] text-ink-3">{emptyLabel}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const pct = total ? Math.round((item.value / total) * 100) : 0;
        const body = (
          <>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="truncate text-ink-2">
                {item.name}
                {item.hint && <span className="ml-2 text-ink-3">{item.hint}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-ink">
                {formatNumber(item.value)}
                {unit} <span className="text-ink-3">· {pct}%</span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-raised/70">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${Math.max((item.value / max) * 100, item.value ? 1.5 : 0)}%`, backgroundColor: colorFor?.(item.name) ?? color }}
              />
            </div>
          </>
        );
        return (
          <li key={item.name}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(item.name)} className="block w-full rounded-md text-left hover:opacity-90">
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Day-of-week by hour heatmap. One hue; darker (nearer the surface) means fewer events. */
export function ActivityHeatmap({ matrix }: { matrix: number[][] }) {
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null);
  const max = Math.max(1, ...matrix.flat());
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px]">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: '36px repeat(24, minmax(0, 1fr))' }}>
            {matrix.map((row, d) => (
              <div key={d} className="contents">
                <span className="self-center text-[11px] text-ink-3">{DAYS[d]}</span>
                {row.map((value, h) => (
                  <button
                    key={h}
                    type="button"
                    aria-label={`${DAYS[d]} ${String(h).padStart(2, '0')}:00, ${value} events`}
                    onMouseEnter={() => setHover({ d, h })}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover({ d, h })}
                    onBlur={() => setHover(null)}
                    className="h-6 rounded-[4px] border border-transparent hover:border-ink/60 focus-visible:border-ink"
                    style={{ backgroundColor: `rgba(57,135,229,${value === 0 ? 0.06 : 0.14 + (value / max) * 0.86})` }}
                  />
                ))}
              </div>
            ))}
            <span />
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="pt-1 text-center text-[10px] tabular-nums text-ink-3">
                {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-ink-3">
        <span aria-live="polite" className="min-h-[1.2em] text-ink-2">
          {hover ? `${DAYS[hover.d]} ${String(hover.h).padStart(2, '0')}:00 — ${formatNumber(matrix[hover.d][hover.h])} events` : 'Hover or focus a cell for its count.'}
        </span>
        <span className="flex items-center gap-2">
          Fewer
          <span className="h-2 w-28 rounded-full" style={{ background: 'linear-gradient(90deg, rgba(57,135,229,0.10), rgba(57,135,229,1))' }} />
          More · peak {formatNumber(max)}
        </span>
      </div>
    </div>
  );
}
