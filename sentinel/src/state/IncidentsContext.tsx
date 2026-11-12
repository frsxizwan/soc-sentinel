import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '@/api';
import { ANALYSTS } from '@/data/reference';
import { createIncident } from '@/lib/incidents';
import type { Analyst, Incident, NewIncidentInput } from '@/types';
import { useApp } from './AppContext';

interface IncidentsContextValue {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  incidents: Incident[];
  analysts: Analyst[];
  /** The analyst the demo user is acting as. */
  actor: Analyst;
  update: (id: string, change: (incident: Incident, actor: Analyst) => Incident) => void;
  create: (input: NewIncidentInput) => Incident;
  reset: () => Promise<void>;
  reload: () => void;
}

const IncidentsContext = createContext<IncidentsContextValue | null>(null);

/**
 * Holds the incident queue. Reads and writes go through the API contract, so
 * replacing localStorage persistence with a real backend needs no UI changes.
 */
export function IncidentsProvider({ children }: { children: ReactNode }) {
  const { prefs, refreshKey } = useApp();
  const [status, setStatus] = useState<IncidentsContextValue['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const latest = useRef<Incident[]>([]);
  latest.current = incidents;

  const actor = useMemo(() => ANALYSTS.find((a) => a.id === prefs.analystId) ?? ANALYSTS[0], [prefs.analystId]);

  useEffect(() => {
    let alive = true;
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    api
      .listIncidents()
      .then((list) => {
        if (!alive) return;
        setIncidents(list);
        setError(null);
        setStatus('ready');
      })
      .catch((e: Error) => {
        if (!alive) return;
        setError(e.message);
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [refreshKey, reloadKey]);

  const commit = useCallback((next: Incident[]) => {
    latest.current = next;
    setIncidents(next);
    void api.saveIncidents(next);
  }, []);

  const update = useCallback<IncidentsContextValue['update']>(
    (id, change) => commit(latest.current.map((incident) => (incident.id === id ? change(incident, actor) : incident))),
    [actor, commit],
  );

  const create = useCallback<IncidentsContextValue['create']>(
    (input) => {
      const incident = createIncident(input, actor.name, latest.current);
      commit([incident, ...latest.current]);
      return incident;
    },
    [actor, commit],
  );

  const reset = useCallback(async () => {
    const seed = await api.resetIncidents();
    latest.current = seed;
    setIncidents(seed);
    setError(null);
    setStatus('ready');
  }, []);

  const reload = useCallback(() => setReloadKey((n) => n + 1), []);

  const value = useMemo(
    () => ({ status, error, incidents, analysts: ANALYSTS, actor, update, create, reset, reload }),
    [status, error, incidents, actor, update, create, reset, reload],
  );
  return <IncidentsContext.Provider value={value}>{children}</IncidentsContext.Provider>;
}

export function useIncidents(): IncidentsContextValue {
  const ctx = useContext(IncidentsContext);
  if (!ctx) throw new Error('useIncidents must be used inside <IncidentsProvider>');
  return ctx;
}
