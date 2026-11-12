import clsx from 'clsx';
import {
  Activity,
  BarChart3,
  Bug,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Network,
  Radar,
  RotateCw,
  ScrollText,
  Settings,
  ShieldCheck,
  Siren,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Segmented, Select } from '@/components/ui/primitives';
import { isActive } from '@/lib/incidents';
import { TIME_RANGES } from '@/lib/time';
import { useApp } from '@/state/AppContext';
import { useIncidents } from '@/state/IncidentsContext';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  usesRange: boolean;
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, title: 'Security overview', description: 'Posture at a glance', usesRange: true },
  { to: '/threats', label: 'Threat intel', icon: Radar, title: 'Threat intelligence', description: 'Indicator reputation and origin', usesRange: true },
  { to: '/topology', label: 'Network', icon: Network, title: 'Network topology', description: 'Assets, zones and connections', usesRange: true },
  { to: '/events', label: 'Events', icon: ScrollText, title: 'Event explorer', description: 'Search and filter security events', usesRange: true },
  { to: '/incidents', label: 'Incidents', icon: Siren, title: 'Incident management', description: 'Triage, ownership and timeline', usesRange: false },
  { to: '/vulnerabilities', label: 'Vulnerabilities', icon: Bug, title: 'Vulnerability overview', description: 'Exposure and remediation', usesRange: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, title: 'Security analytics', description: 'Trends and patterns', usesRange: true },
  { to: '/settings', label: 'Settings', icon: Settings, title: 'Settings', description: 'Preferences and demo controls', usesRange: false },
];

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 text-accent shadow-glow">
        <ShieldCheck size={18} aria-hidden />
      </span>
      <div className="leading-tight">
        <div className="text-[14px] font-semibold tracking-[0.18em] text-ink">SENTINEL</div>
        <div className="text-[11px] text-ink-3">Security command center</div>
      </div>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { incidents } = useIncidents();
  const activeCount = incidents.filter(isActive).length;
  return (
    <nav aria-label="Primary" className="mt-8 flex-1 space-y-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive: current }) =>
            clsx(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors',
              current ? 'bg-accent/[0.12] text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.28)]' : 'text-ink-2 hover:bg-raised/50 hover:text-ink',
            )
          }
        >
          <item.icon size={17} aria-hidden className="shrink-0 opacity-90" />
          <span className="flex-1">{item.label}</span>
          {item.to === '/incidents' && activeCount > 0 && (
            <span className="rounded-full bg-raised px-1.5 py-px text-[11px] tabular-nums text-ink-2" aria-label={`${activeCount} active incidents`}>
              {activeCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  const { actor } = useIncidents();
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line/10 bg-surface/60 p-3 text-[12px] leading-relaxed text-ink-3">
        <div className="mb-1 flex items-center gap-1.5 font-medium text-ink-2">
          <FlaskConical size={12} aria-hidden /> Simulated environment
        </div>
        Every metric, address and record is generated demo data. Nothing is scanned or contacted.
      </div>
      <div className="flex items-center gap-3 px-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-raised text-[11px] font-semibold text-ink">{actor.initials}</span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13px] font-medium text-ink">{actor.name}</div>
          <div className="truncate text-[11.5px] text-ink-3">{actor.role} · demo user</div>
        </div>
      </div>
    </div>
  );
}

export function AppShell() {
  const { prefs, setPref, refresh } = useApp();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = NAV.find((item) => (item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to))) ?? NAV[0];

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    document.title = `${current.title} · SENTINEL (simulated)`;
  }, [current.title]);

  const rangeOptions = TIME_RANGES.map((r) => ({ value: r.id, label: r.label, title: r.long }));

  return (
    <div className="min-h-screen lg:pl-[264px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line/10 bg-surface/60 px-4 py-6 backdrop-blur-xl lg:flex">
        <Brand />
        <NavList />
        <SidebarFooter />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} aria-hidden />
          <aside role="dialog" aria-modal="true" aria-label="Navigation" className="relative flex h-full w-[284px] max-w-[86vw] animate-fade-in flex-col border-r border-line/15 bg-surface px-4 py-5">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" className="btn btn-ghost h-9 w-9 px-0" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
                <X size={18} />
              </button>
            </div>
            <NavList onNavigate={() => setMenuOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-line/10 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1480px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <button type="button" className="btn btn-ghost h-9 w-9 shrink-0 px-0 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-semibold tracking-tight text-ink sm:text-[19px]">{current.title}</h1>
            <p className="hidden truncate text-[12.5px] text-ink-3 sm:block">{current.description}</p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-line/15 bg-surface/70 px-2.5 py-1 text-[11.5px] text-ink-2 xl:inline-flex">
            <Activity size={12} className="text-ok" aria-hidden /> Demo dataset · no live connections
          </span>
          {current.usesRange && (
            <>
              <div className="hidden md:block">
                <Segmented label="Time range" value={prefs.timeRange} onChange={(v) => setPref('timeRange', v)} options={rangeOptions} />
              </div>
              <div className="md:hidden">
                <Select label="Time range" value={prefs.timeRange} onChange={(v) => setPref('timeRange', v)} options={TIME_RANGES.map((r) => ({ value: r.id, label: r.label }))} />
              </div>
            </>
          )}
          <button type="button" className="btn h-9 w-9 shrink-0 px-0" onClick={refresh} aria-label="Refresh data" title="Refresh data">
            <RotateCw size={15} />
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div key={location.pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
