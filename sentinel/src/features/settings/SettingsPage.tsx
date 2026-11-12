import { Check } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Card, CardHeader, Segmented, Select } from '@/components/ui/primitives';
import { DATA_SOURCES } from '@/data/reference';
import { TIME_RANGES } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import { useIncidents } from '@/state/IncidentsContext';

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line/[0.07] py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0 max-w-md">
        <div className="text-[13.5px] font-medium text-ink">{label}</div>
        {hint && <div className="mt-0.5 text-[12.5px] text-ink-3">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full border transition-colors ${checked ? 'border-accent bg-accent' : 'border-line/25 bg-raised'}`}
    >
      <span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-[left] ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

export function SettingsPage() {
  const { prefs, setPref, resetPrefs } = useApp();
  const { analysts, reset, incidents } = useIncidents();
  const [notice, setNotice] = useState<string | null>(null);
  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  };
  const userIncidents = incidents.filter((i) => i.origin === 'user').length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-ok/40 bg-ok/10 px-4 py-2.5 text-[13px] text-ink">
          <Check size={15} className="text-ok" aria-hidden /> {notice}
        </div>
      )}

      <Card className="card-pad">
        <CardHeader title="Appearance" subtitle="Saved in this browser." />
        <Row label="Surface" hint="Deep navy or neutral graphite.">
          <Segmented label="Surface" value={prefs.surface} onChange={(v) => setPref('surface', v)} options={[{ value: 'navy', label: 'Navy' }, { value: 'graphite', label: 'Graphite' }]} />
        </Row>
        <Row label="Table density" hint="Compact fits more rows on screen.">
          <Segmented label="Table density" value={prefs.density} onChange={(v) => setPref('density', v)} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </Row>
        <Row label="Reduce motion" hint="Turns off transitions and animated links. Your system setting is always respected.">
          <Switch label="Reduce motion" checked={prefs.reducedMotion} onChange={(v) => setPref('reducedMotion', v)} />
        </Row>
      </Card>

      <Card className="card-pad">
        <CardHeader title="Defaults" />
        <Row label="Default time range" hint="Also changes when you use the selector in the header.">
          <Select label="Default time range" value={prefs.timeRange} onChange={(v) => setPref('timeRange', v)} options={TIME_RANGES.map((r) => ({ value: r.id, label: r.long }))} />
        </Row>
        <Row label="Rows per page" hint="Used by the event explorer.">
          <Select
            label="Rows per page"
            value={String(prefs.pageSize) as '25' | '50' | '100'}
            onChange={(v) => setPref('pageSize', Number(v) as 25 | 50 | 100)}
            options={[{ value: '25', label: '25' }, { value: '50', label: '50' }, { value: '100', label: '100' }]}
          />
        </Row>
        <Row label="Acting as" hint="Notes and changes you make are attributed to this fictional analyst.">
          <Select label="Acting as" value={prefs.analystId} onChange={(v) => setPref('analystId', v)} options={analysts.map((a) => ({ value: a.id, label: `${a.name} — ${a.role}` }))} />
        </Row>
      </Card>

      <Card className="card-pad">
        <CardHeader title="Demo controls" subtitle="For exercising states that a healthy system rarely shows." />
        <Row label="Simulate API failure" hint="Every read request fails until this is turned off, so you can see error states and retry. Your saved incidents are not affected.">
          <Switch label="Simulate API failure" checked={prefs.simulateFailure} onChange={(v) => setPref('simulateFailure', v)} />
        </Row>
        <Row label="Reset demo incidents" hint={`Restores the seeded incident queue and removes ${userIncidents} incident${userIncidents === 1 ? '' : 's'} you created, plus all your edits.`}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (window.confirm('Reset incidents to the seeded demo data? Your local changes will be removed.')) void reset().then(() => flash('Incidents reset to seeded demo data.'));
            }}
          >
            Reset incidents
          </button>
        </Row>
        <Row label="Reset preferences" hint="Returns every setting on this page to its default.">
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetPrefs();
              flash('Preferences reset to defaults.');
            }}
          >
            Reset preferences
          </button>
        </Row>
      </Card>

      <Card className="card-pad">
        <CardHeader title="Data sources" subtitle="Everything in SENTINEL is simulated. No integrations are connected." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr>
                <th className="th pl-0">Dataset</th>
                <th className="th">Origin</th>
                <th className="th">Notes</th>
                <th className="th pr-0 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {DATA_SOURCES.map((s) => (
                <tr key={s.id} className="border-t border-line/[0.07]">
                  <td className="td pl-0 font-medium text-ink">{s.name}</td>
                  <td className="td">{s.detail}</td>
                  <td className="td">{s.records}</td>
                  <td className="td pr-0 text-right">Simulated</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 border-t border-line/10 pt-4 text-[12.5px] leading-relaxed text-ink-3">
          SENTINEL makes no network requests, performs no scanning and collects no credentials. External addresses are from the RFC 5737 documentation ranges; vulnerability identifiers are not
          real CVE numbers.
        </p>
      </Card>
    </div>
  );
}
