import { AlertTriangle, Inbox, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import type { QueryState } from '@/hooks/useApiQuery';

export function LoadingState({ rows = 5, label = 'Loading data' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-3 p-1">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-9" style={{ width: `${100 - (i % 3) * 12}%`, opacity: 1 - i * 0.12 }} />
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-line/15 bg-raised/50 text-ink-3">
        <Inbox size={18} aria-hidden />
      </span>
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-[13px] text-ink-3">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-sev-critical/40 bg-sev-critical/10 text-sev-critical">
        <AlertTriangle size={18} aria-hidden />
      </span>
      <h3 className="text-[14px] font-semibold text-ink">Couldn’t load this data</h3>
      <p className="mt-1 max-w-md text-[13px] text-ink-3">{message}</p>
      {onRetry && (
        <button type="button" className="btn mt-4" onClick={onRetry}>
          <RotateCw size={14} aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

/** Renders the loading, error or empty state for a query, otherwise its children. */
export function QueryBoundary<T>({
  query,
  children,
  skeletonRows,
  isEmpty,
  empty,
}: {
  query: QueryState<T>;
  children: (data: T) => ReactNode;
  skeletonRows?: number;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
}) {
  if (query.status === 'loading') return <LoadingState rows={skeletonRows} />;
  if (query.status === 'error' || query.data === undefined) return <ErrorState message={query.error ?? 'Unknown error'} onRetry={query.refetch} />;
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyState title="Nothing to show" message="No records match the selected time range." />}</>;
  return <>{children(query.data)}</>;
}
