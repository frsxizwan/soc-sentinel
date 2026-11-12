import type { Severity, Vulnerability, VulnStatus } from '@/types';
import { DAY, SIM_NOW, createRng } from './seed';

/**
 * SIMULATED vulnerability records in a CVE-like shape.
 *
 * Identifiers use a "SIM-" prefix on purpose: none of these is a real CVE,
 * the component names are generic, and no record describes a real product flaw.
 * The remediation SLA per severity mirrors a common policy shape.
 */

interface Template {
  title: string;
  component: string;
  score: number;
  description: string;
  remediation: string;
  assets: string[];
}

const TEMPLATES: Template[] = [
  { title: 'Remote code execution in request parser', component: 'web-framework 4.2', score: 9.8, description: 'A crafted request body can cause the parser to execute attacker-controlled input. Simulated record.', remediation: 'Upgrade web-framework to 4.2.9 or later.', assets: ['web-01', 'web-02'] },
  { title: 'Authentication bypass in admin console', component: 'admin-console 2.7', score: 9.1, description: 'The console accepts a malformed session token as valid under specific conditions. Simulated record.', remediation: 'Apply vendor patch 2.7.4 and restrict console access to the management VLAN.', assets: ['fw-edge-01', 'core-rtr-01'] },
  { title: 'Privilege escalation via service misconfiguration', component: 'init-service 1.14', score: 7.8, description: 'A world-writable unit file allows a local user to gain elevated privileges. Simulated record.', remediation: 'Correct file permissions and deploy hardened baseline.', assets: ['app-01', 'app-02', 'auth-01'] },
  { title: 'SQL injection in reporting endpoint', component: 'reports-api 3.0', score: 8.6, description: 'A sort parameter is concatenated into a query without validation. Simulated record.', remediation: 'Deploy reports-api 3.0.6 with parameterised queries.', assets: ['app-01', 'app-02'] },
  { title: 'Outdated TLS configuration', component: 'tls-terminator 1.1', score: 5.3, description: 'Legacy protocol versions and weak cipher suites remain enabled. Simulated record.', remediation: 'Disable legacy protocols and adopt the modern cipher profile.', assets: ['mail-gw-01', 'web-01', 'waf-01'] },
  { title: 'Default credentials on embedded device', component: 'camera-firmware 2.4', score: 8.8, description: 'Device ships with a documented default administrator password. Simulated record.', remediation: 'Rotate credentials and upgrade firmware to 2.6.', assets: ['cam-lobby-02'] },
  { title: 'Deserialisation flaw in message queue client', component: 'mq-client 5.5', score: 8.1, description: 'Untrusted messages are deserialised without type restrictions. Simulated record.', remediation: 'Upgrade mq-client to 5.5.3 and enable allow-listing.', assets: ['app-01', 'k8s-prod'] },
  { title: 'Kernel information disclosure', component: 'linux-kernel 6.1', score: 4.7, description: 'A local user can read limited kernel memory through a debug interface. Simulated record.', remediation: 'Apply the current kernel maintenance release.', assets: ['db-primary', 'db-replica', 'siem-01', 'web-02'] },
  { title: 'Cross-site scripting in search results', component: 'web-framework 4.2', score: 6.1, description: 'Search terms are reflected without output encoding. Simulated record.', remediation: 'Upgrade web-framework to 4.2.9 or later.', assets: ['web-01', 'web-02'] },
  { title: 'Unpatched browser engine', component: 'desktop-browser 121', score: 7.5, description: 'Installed browser is several releases behind the supported channel. Simulated record.', remediation: 'Enforce automatic updates via endpoint management.', assets: ['ws-fin-014', 'ws-eng-031', 'ws-hr-007'] },
  { title: 'Container runtime escape', component: 'container-runtime 1.7', score: 8.4, description: 'A crafted image can gain access to the host filesystem. Simulated record.', remediation: 'Upgrade container-runtime to 1.7.12 and re-roll node pools.', assets: ['k8s-prod'] },
  { title: 'Publicly readable storage bucket policy', component: 'object-store policy', score: 6.5, description: 'A bucket policy grants list access to unauthenticated principals. Simulated record.', remediation: 'Remove the public statement and enable access-point restrictions.', assets: ['obj-store'] },
  { title: 'Verbose error messages disclose stack traces', component: 'reports-api 3.0', score: 3.1, description: 'Unhandled errors return framework internals to the client. Simulated record.', remediation: 'Enable production error handling.', assets: ['app-02'] },
  { title: 'SNMP community string left at default', component: 'switch-os 12', score: 5.9, description: 'Read access to device configuration is possible with a well-known community string. Simulated record.', remediation: 'Migrate to SNMPv3 with per-device credentials.', assets: ['sw-core-01', 'sw-access-02'] },
  { title: 'Missing security headers', component: 'web-framework 4.2', score: 2.6, description: 'Responses omit content-security and frame-options headers. Simulated record.', remediation: 'Enable the hardened header middleware.', assets: ['web-01'] },
];

export function cvssToSeverity(score: number): Severity {
  if (score >= 9) return 'critical';
  if (score >= 7) return 'high';
  if (score >= 4) return 'medium';
  if (score > 0) return 'low';
  return 'info';
}

/** Remediation SLA in days, by severity. */
export const SLA_DAYS: Record<Severity, number> = { critical: 7, high: 30, medium: 60, low: 90, info: 180 };

function generate(): Vulnerability[] {
  const rng = createRng(77);
  const out: Vulnerability[] = [];
  let seq = 4101;
  for (const t of TEMPLATES) {
    for (const asset of t.assets) {
      const severity = cvssToSeverity(t.score);
      const publishedDaysAgo = rng.int(2, 110);
      const published = SIM_NOW - publishedDaysAgo * DAY;
      const status = rng.weighted<VulnStatus>([
        ['open', 45],
        ['in_remediation', 28],
        ['patched', 20],
        ['accepted', 7],
      ]);
      out.push({
        id: `SIM-2026-${seq++}`,
        title: t.title,
        description: t.description,
        remediation: t.remediation,
        severity,
        score: t.score,
        asset,
        component: t.component,
        status,
        exploitMaturity: t.score >= 9 ? 'active' : t.score >= 7.5 ? rng.pick(['proof-of-concept', 'none'] as const) : 'none',
        publishedAt: new Date(published).toISOString(),
        dueAt: new Date(published + SLA_DAYS[severity] * DAY).toISOString(),
      });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

export const VULNERABILITIES: Vulnerability[] = generate();
