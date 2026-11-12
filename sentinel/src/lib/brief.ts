import type { Incident, OverviewSummary } from '@/types';
import { formatNumber, pctChange } from './format';
import { isActive } from './incidents';

export interface BriefItem {
  tone: 'attention' | 'neutral' | 'positive';
  text: string;
}

/**
 * The "Sentinel Brief" is a RULE-BASED summary: plain threshold checks over the
 * numbers already on screen. It is not produced by a language model.
 *
 * This function is the seam for a real one: a backend could replace it with a
 * model call that receives the same inputs and returns the same BriefItem[].
 */
export function buildBrief(overview: OverviewSummary, incidents: Incident[], rangeLabel: string): BriefItem[] {
  const items: BriefItem[] = [];
  const period = rangeLabel.toLowerCase();

  const critDelta = pctChange(overview.criticalAlerts, overview.prevCriticalAlerts);
  if (overview.criticalAlerts === 0) {
    items.push({ tone: 'positive', text: `No critical alerts in the ${period}.` });
  } else if (critDelta !== null && critDelta >= 15) {
    items.push({ tone: 'attention', text: `Critical alerts are up ${Math.round(critDelta)}% against the previous period (${overview.criticalAlerts} vs ${overview.prevCriticalAlerts}).` });
  } else if (critDelta !== null && critDelta <= -15) {
    items.push({ tone: 'positive', text: `Critical alerts are down ${Math.abs(Math.round(critDelta))}% against the previous period.` });
  } else {
    items.push({ tone: 'neutral', text: `${overview.criticalAlerts} critical alerts in the ${period}, in line with the previous period.` });
  }

  const active = incidents.filter(isActive);
  const unassignedUrgent = active.filter((i) => !i.ownerId && (i.priority === 'P1' || i.priority === 'P2'));
  if (unassignedUrgent.length > 0) {
    items.push({ tone: 'attention', text: `${unassignedUrgent.length} P1/P2 incident${unassignedUrgent.length > 1 ? 's have' : ' has'} no owner: ${unassignedUrgent.map((i) => i.id).join(', ')}.` });
  } else if (active.length > 0) {
    items.push({ tone: 'neutral', text: `${active.length} active incident${active.length > 1 ? 's' : ''}; every P1/P2 has an owner.` });
  } else {
    items.push({ tone: 'positive', text: 'No active incidents.' });
  }

  if (overview.topAsset) {
    items.push({ tone: 'neutral', text: `Most targeted asset: ${overview.topAsset.asset} (${formatNumber(overview.topAsset.count)} events).` });
  }

  if (overview.overdueVulnerabilities > 0) {
    items.push({ tone: 'attention', text: `${overview.overdueVulnerabilities} vulnerabilities are past their remediation date.` });
  }

  const degraded = overview.health.filter((h) => h.status !== 'operational');
  if (degraded.length > 0) {
    items.push({ tone: 'attention', text: `Degraded platform component${degraded.length > 1 ? 's' : ''}: ${degraded.map((h) => h.component).join(', ')}.` });
  }

  return items;
}
