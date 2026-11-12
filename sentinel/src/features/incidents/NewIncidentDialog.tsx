import { useEffect, useState } from 'react';
import { Drawer, Select } from '@/components/ui/primitives';
import { ASSETS } from '@/data/topology';
import { PRIORITIES } from '@/lib/incidents';
import { SEVERITIES, SEVERITY_META } from '@/lib/severity';
import { useIncidents } from '@/state/IncidentsContext';
import type { IncidentPriority, Severity } from '@/types';

export function NewIncidentDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { create, analysts } = useIncidents();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [priority, setPriority] = useState<IncidentPriority>('P3');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [ownerId, setOwnerId] = useState('none');
  const [asset, setAsset] = useState('none');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setSummary('');
    setPriority('P3');
    setSeverity('medium');
    setOwnerId('none');
    setAsset('none');
    setTouched(false);
  }, [open]);

  const titleError = title.trim().length < 4 ? 'Enter a title of at least 4 characters.' : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (titleError) return;
    const incident = create({
      title,
      summary: summary.trim() || 'No summary provided.',
      priority,
      severity,
      ownerId: ownerId === 'none' ? null : ownerId,
      affectedAssets: asset === 'none' ? [] : [asset],
    });
    onCreated(incident.id);
  };

  return (
    <Drawer open={open} onClose={onClose} title="New incident" subtitle="Saved as a demo incident in this browser only.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <label className="block">
          <span className="eyebrow mb-1.5 block">Title</span>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short description of what happened"
            aria-invalid={touched && !!titleError}
            aria-describedby="new-incident-title-error"
            autoFocus
          />
          {touched && titleError && (
            <span id="new-incident-title-error" role="alert" className="mt-1.5 block text-[12px] text-sev-high">
              {titleError}
            </span>
          )}
        </label>
        <label className="block">
          <span className="eyebrow mb-1.5 block">Summary</span>
          <textarea className="input" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What is known so far, and what is the suspected impact?" />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="eyebrow mb-1.5 block">Priority</span>
            <Select label="Priority" className="w-full" value={priority} onChange={setPriority} options={PRIORITIES.map((p) => ({ value: p, label: p }))} />
          </label>
          <label className="block">
            <span className="eyebrow mb-1.5 block">Severity</span>
            <Select label="Severity" className="w-full" value={severity} onChange={setSeverity} options={SEVERITIES.map((s) => ({ value: s, label: SEVERITY_META[s].label }))} />
          </label>
          <label className="block">
            <span className="eyebrow mb-1.5 block">Owner</span>
            <Select label="Owner" className="w-full" value={ownerId} onChange={setOwnerId} options={[{ value: 'none', label: 'Unassigned' }, ...analysts.map((a) => ({ value: a.id, label: a.name }))]} />
          </label>
          <label className="block">
            <span className="eyebrow mb-1.5 block">Affected asset</span>
            <Select label="Affected asset" className="w-full" value={asset} onChange={setAsset} options={[{ value: 'none', label: 'None' }, ...ASSETS.map((a) => ({ value: a.id, label: a.label }))]} />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create incident
          </button>
        </div>
      </form>
    </Drawer>
  );
}
