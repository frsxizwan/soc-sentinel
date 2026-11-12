import type { NetworkLink, NetworkNode, NetworkZone, Topology } from '@/types';

/**
 * SIMULATED network topology for a fictional mid-size organisation.
 * Internal addresses are RFC 1918; "external" peers use RFC 5737 documentation ranges.
 * Coordinates are laid out for a 980 x 620 SVG viewBox.
 */

export const ZONES: NetworkZone[] = [
  { id: 'external', label: 'External', x: 20, y: 60, w: 120, h: 500 },
  { id: 'perimeter', label: 'Perimeter', x: 180, y: 250, w: 120, h: 120 },
  { id: 'dmz', label: 'DMZ', x: 340, y: 40, w: 280, h: 200 },
  { id: 'core', label: 'Core', x: 340, y: 255, w: 280, h: 110 },
  { id: 'servers', label: 'Server VLAN', x: 670, y: 40, w: 290, h: 300 },
  { id: 'users', label: 'User VLAN', x: 340, y: 385, w: 460, h: 215 },
  { id: 'cloud', label: 'Cloud VPC', x: 840, y: 385, w: 120, h: 215 },
];

const n = (
  id: string,
  type: NetworkNode['type'],
  zone: NetworkNode['zone'],
  ip: string,
  status: NetworkNode['status'],
  role: string,
  os: string,
  x: number,
  y: number,
): NetworkNode => ({ id, label: id, type, zone, ip, status, role, os, x, y });

export const NODES: NetworkNode[] = [
  n('internet', 'internet', 'external', '—', 'healthy', 'Public internet (simulated peer)', '—', 80, 310),
  n('cdn-edge', 'cloud', 'external', '198.51.100.10', 'healthy', 'Content delivery edge', 'Managed service', 80, 150),
  n('partner-vpn', 'cloud', 'external', '203.0.113.40', 'healthy', 'Partner site-to-site VPN', 'Managed service', 80, 470),
  n('fw-edge-01', 'firewall', 'perimeter', '10.0.0.1', 'healthy', 'Edge firewall / NAT', 'FirewallOS 9.2', 240, 310),
  n('waf-01', 'firewall', 'dmz', '10.10.0.5', 'healthy', 'Web application firewall', 'WAF 4.1', 400, 100),
  n('mail-gw-01', 'server', 'dmz', '10.10.0.25', 'degraded', 'Mail security gateway', 'Linux 6.1', 400, 190),
  n('web-01', 'server', 'dmz', '10.10.1.11', 'healthy', 'Public web frontend', 'Linux 6.1', 560, 100),
  n('web-02', 'server', 'dmz', '10.10.1.12', 'alert', 'Public web frontend', 'Linux 6.1', 560, 190),
  n('core-rtr-01', 'router', 'core', '10.0.1.1', 'healthy', 'Core router', 'RouterOS 17', 400, 310),
  n('sw-core-01', 'switch', 'core', '10.0.1.2', 'healthy', 'Core switch', 'SwitchOS 12', 560, 310),
  n('auth-01', 'server', 'servers', '10.30.0.10', 'healthy', 'Identity provider', 'Linux 6.1', 730, 100),
  n('siem-01', 'server', 'servers', '10.30.0.20', 'healthy', 'Log collector', 'Linux 6.1', 900, 100),
  n('app-01', 'server', 'servers', '10.30.1.11', 'healthy', 'Application server', 'Linux 6.1', 730, 190),
  n('app-02', 'server', 'servers', '10.30.1.12', 'healthy', 'Application server', 'Linux 6.1', 730, 280),
  n('db-primary', 'database', 'servers', '10.30.2.10', 'healthy', 'Primary database', 'Linux 6.1', 900, 190),
  n('db-replica', 'database', 'servers', '10.30.2.11', 'degraded', 'Read replica', 'Linux 6.1', 900, 280),
  n('sw-access-02', 'switch', 'users', '10.20.0.2', 'healthy', 'Access switch, floor 2', 'SwitchOS 12', 400, 490),
  n('ws-fin-014', 'workstation', 'users', '10.20.4.14', 'alert', 'Finance workstation', 'Desktop OS 14', 560, 440),
  n('ws-eng-031', 'workstation', 'users', '10.20.6.31', 'healthy', 'Engineering workstation', 'Desktop OS 14', 560, 540),
  n('ws-hr-007', 'workstation', 'users', '10.20.5.7', 'healthy', 'HR workstation', 'Desktop OS 13', 730, 440),
  n('cam-lobby-02', 'iot', 'users', '10.20.9.2', 'offline', 'Lobby camera', 'Embedded 2.4', 730, 540),
  n('k8s-prod', 'cloud', 'cloud', '10.40.0.10', 'healthy', 'Container cluster', 'Managed Kubernetes', 900, 440),
  n('obj-store', 'database', 'cloud', '10.40.0.30', 'healthy', 'Object storage', 'Managed service', 900, 540),
];

const l = (
  source: string,
  target: string,
  throughputMbps: number,
  status: NetworkLink['status'] = 'normal',
  encrypted = true,
): NetworkLink => ({ id: `${source}__${target}`, source, target, throughputMbps, status, encrypted });

export const LINKS: NetworkLink[] = [
  l('internet', 'fw-edge-01', 842, 'elevated', false),
  l('cdn-edge', 'fw-edge-01', 410),
  l('partner-vpn', 'fw-edge-01', 36),
  l('fw-edge-01', 'waf-01', 388, 'elevated'),
  l('fw-edge-01', 'mail-gw-01', 22),
  l('fw-edge-01', 'core-rtr-01', 512),
  l('waf-01', 'web-01', 190),
  l('waf-01', 'web-02', 198, 'elevated'),
  l('web-01', 'app-01', 120),
  l('web-02', 'app-01', 96),
  l('core-rtr-01', 'sw-core-01', 470),
  l('sw-core-01', 'auth-01', 44),
  l('sw-core-01', 'app-01', 160),
  l('sw-core-01', 'app-02', 140),
  l('auth-01', 'siem-01', 12),
  l('app-01', 'db-primary', 210),
  l('app-02', 'db-primary', 180),
  l('db-primary', 'db-replica', 75, 'elevated'),
  l('core-rtr-01', 'sw-access-02', 130),
  l('sw-access-02', 'ws-fin-014', 8, 'blocked', false),
  l('sw-access-02', 'ws-eng-031', 24, 'normal', false),
  l('sw-access-02', 'ws-hr-007', 6, 'normal', false),
  l('sw-access-02', 'cam-lobby-02', 0, 'blocked', false),
  l('sw-core-01', 'k8s-prod', 260),
  l('k8s-prod', 'obj-store', 150),
];

export const TOPOLOGY: Topology = { nodes: NODES, links: LINKS, zones: ZONES };

/** Internal assets that can be the destination of an event. */
export const ASSETS = NODES.filter((node) => node.zone !== 'external');
