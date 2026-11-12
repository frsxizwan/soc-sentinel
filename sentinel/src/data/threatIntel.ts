import type { Severity, ThreatIndicator } from '@/types';
import { COUNTRIES, INTEL_FEEDS } from './reference';
import { DAY, ago, createRng } from './seed';

/**
 * SIMULATED threat-intelligence indicators.
 *
 * Every address is drawn from the RFC 5737 documentation ranges
 * (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24). These are reserved for
 * examples and can never identify a real host, so nothing here is a claim
 * about any real-world IP address.
 */

const DOC_PREFIXES = ['192.0.2', '198.51.100', '203.0.113'] as const;

const CATEGORIES: readonly (readonly [string, number, string[]])[] = [
  ['Scanner', 26, ['port-scan', 'recon']],
  ['Brute force', 20, ['ssh', 'credential-stuffing']],
  ['Botnet C2', 10, ['beaconing', 'c2']],
  ['Phishing host', 12, ['phishing', 'lookalike-domain']],
  ['Malware distribution', 10, ['dropper', 'payload-host']],
  ['Anonymising proxy', 12, ['proxy', 'anonymiser']],
  ['Unclassified', 10, ['low-confidence']],
];

export function scoreToSeverity(score: number): Severity {
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 40) return 'medium';
  if (score >= 20) return 'low';
  return 'info';
}

function generate(): ThreatIndicator[] {
  const rng = createRng(4107);
  const used = new Set<string>();
  const out: ThreatIndicator[] = [];
  while (out.length < 48) {
    const ip = `${rng.pick(DOC_PREFIXES)}.${rng.int(2, 254)}`;
    if (used.has(ip)) continue;
    used.add(ip);
    const [category, , tags] = rng.weighted(CATEGORIES.map((c) => [c, c[1]] as const));
    const base = category === 'Unclassified' ? rng.int(4, 35) : category === 'Anonymising proxy' ? rng.int(20, 60) : rng.int(35, 98);
    out.push({
      ip,
      countryCode: rng.weighted(COUNTRIES.map((c) => [c.code, c.weight] as const)),
      riskScore: base,
      severity: scoreToSeverity(base),
      category,
      feed: rng.pick(INTEL_FEEDS),
      tags: tags.slice(0, rng.int(1, tags.length)),
      firstSeen: ago(rng.int(3, 180) * DAY),
    });
  }
  return out.sort((a, b) => b.riskScore - a.riskScore);
}

export const INDICATORS: ThreatIndicator[] = generate();
