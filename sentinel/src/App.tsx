import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/states';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { EventsPage } from '@/features/events/EventsPage';
import { IncidentsPage } from '@/features/incidents/IncidentsPage';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ThreatIntelPage } from '@/features/threat-intel/ThreatIntelPage';
import { TopologyPage } from '@/features/topology/TopologyPage';
import { VulnerabilitiesPage } from '@/features/vulnerabilities/VulnerabilitiesPage';
import { AppProvider } from '@/state/AppContext';
import { IncidentsProvider } from '@/state/IncidentsContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <IncidentsProvider>{children}</IncidentsProvider>
    </AppProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="threats" element={<ThreatIntelPage />} />
        <Route path="topology" element={<TopologyPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="vulnerabilities" element={<VulnerabilitiesPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<EmptyState title="Page not found" message="That screen doesn’t exist. Use the navigation to get back on track." />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}
