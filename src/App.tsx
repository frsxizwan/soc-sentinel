import { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Terminal, 
  Database, 
  Sliders, 
  FileText, 
  FolderCode, 
  BookOpen, 
  User, 
  ExternalLink,
  X,
  Layers
} from 'lucide-react';

// Core security logic & helpers
import { 
  LogRecord, 
  SecurityAlert, 
  SecurityMetrics, 
  RuleSettings, 
  parseCSVLogs, 
  detectThreats, 
  processAlertRisks, 
  compileSecurityMetrics,
  getRemediationPlaybook
} from './utils/securityEngine';

// Child view components
import DashboardView from './components/DashboardView';
import LogViewer from './components/LogViewer';
import RulesEditor from './components/RulesEditor';
import TerminalSimulation from './components/TerminalSimulation';
import IncidentReportViewer from './components/IncidentReportViewer';
import CodeExplorer from './components/CodeExplorer';
import GuideView from './components/GuideView';
import { sampleLogs } from './data/pythonFiles';

const tabs = [
  { id: 'dashboard', label: 'SOC Dashboard', icon: Layers },
  { id: 'logs', label: 'Security Log Viewer', icon: Database },
  { id: 'rules', label: 'Rule Configurator', icon: Sliders },
  { id: 'terminal', label: 'Execution Console', icon: Terminal },
  { id: 'report', label: 'Triage Incident Report', icon: FileText },
  { id: 'code', label: 'Python Codebase', icon: FolderCode },
  { id: 'guide', label: 'SOC Portfolio Guide', icon: BookOpen },
];

const home = import.meta.env.VITE_HOME_URL;

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [ruleSettings, setRuleSettings] = useState<RuleSettings>({
    bruteForceLimit: 5,
    bruteForceWindow: 300, // 5 mins
    travelWindow: 600 // 10 mins
  });

  // State for forensic overlay modal
  const [selectedIncident, setSelectedIncident] = useState<SecurityAlert | null>(null);

  const closeIncident = useRef<HTMLButtonElement>(null);
  const openedFrom = useRef<HTMLElement | null>(null);
  const inspect = (alert: SecurityAlert) => {
    openedFrom.current = document.activeElement as HTMLElement | null;
    setSelectedIncident(alert);
  };

  // The incident window: the keyboard starts on Close, Escape closes it, and the focus goes back to where it came from
  useEffect(() => {
    if (!selectedIncident) return;
    closeIncident.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelectedIncident(null);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openedFrom.current?.focus();
    };
  }, [selectedIncident]);

  // Parse logs on mount
  useEffect(() => {
    const parsed = parseCSVLogs(sampleLogs);
    setLogs(parsed);
  }, []);

  // Compute threat detections dynamically based on logs and current settings
  const rawAlerts = detectThreats(logs, ruleSettings);
  const alerts = processAlertRisks(rawAlerts, logs);
  const metrics = compileSecurityMetrics(alerts);

  const handleAddLog = (newLog: Omit<LogRecord, 'id'>) => {
    setLogs(prev => {
      const nextId = prev.length > 0 ? Math.max(...prev.map(l => l.id)) + 1 : 1;
      const parsedLog: LogRecord = {
        ...newLog,
        id: nextId
      };
      // Append and sort chronologically
      return [...prev, parsedLog].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    });
  };

  const handleResetLogs = () => {
    const parsed = parseCSVLogs(sampleLogs);
    setLogs(parsed);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* 1. TOP BAR BRAND HEADER */}
      <header className="bg-slate-950 border-b border-slate-900 px-6 py-3 flex flex-col sm:flex-row gap-4 items-center justify-between shadow-2xl relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-red-600 rounded flex items-center justify-center shadow-inner relative overflow-hidden group">
            <div className="w-4 h-4 border-2 border-white rotate-45 transition-transform group-hover:rotate-90 duration-500" />
            <div className="absolute inset-0 bg-red-500/20 blur" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-white tracking-tight uppercase">
                SOC <span className="text-red-500 italic">SENTINEL</span>
              </span>
              <span className="text-[11px] font-mono text-red-400 font-bold bg-red-950/40 px-1.5 py-0.5 rounded border border-red-800/40">
                SAMPLE DATA
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">Automated Security Log Analyzer & Threat Detection System</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {home && (
            <a href={home} className="shrink-0 py-1.5 text-xs font-semibold text-slate-200 underline underline-offset-4 hover:text-white">
              ← {import.meta.env.VITE_HOME_LABEL ?? 'Back'}
            </a>
          )}
          <div className="hidden sm:flex items-center gap-3 bg-slate-900 px-4 py-1.5 rounded-lg border border-slate-800">
            <div className="text-right">
              <span className="text-[11px] uppercase tracking-widest text-slate-400 font-bold leading-none block mb-0.5">Made by</span>
              <span className="text-xs font-semibold text-slate-200 block">Faris Izwan</span>
            </div>
            <div className="p-1.5 bg-slate-950 border border-slate-800 rounded text-slate-400">
              <User className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </header>

      {/* 2. BODY CONTENT LAYOUT */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left hand Sidebar Nav */}
        <nav className="md:w-64 md:shrink-0 bg-slate-950 border-b md:border-b-0 md:border-r border-slate-900 p-4 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-x-visible">
          <div className="hidden md:block pb-2 mb-2 border-b border-slate-900">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase font-mono">Triage Workspace</span>
          </div>

          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`shrink-0 md:w-full whitespace-nowrap flex items-center gap-3 px-3 py-2.5 md:py-2 rounded text-xs font-semibold transition-all text-left border ${
                activeTab === id
                  ? 'bg-slate-900 border-slate-700 text-white font-bold shadow-md'
                  : 'border-transparent text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
              }`}
            >
              <span className={`w-1 h-3 rounded-full ${activeTab === id ? 'bg-red-500' : 'bg-transparent'}`} />
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}

          {/* Project Context Sidebar Widget */}
          <div className="hidden md:block mt-auto p-3 bg-slate-900/50 rounded border border-slate-900">
            <p className="text-[11px] uppercase text-slate-400 font-bold mb-1 font-mono">Project Context</p>
            <p className="text-xs text-slate-400 leading-tight italic font-mono">Rules and scoring by Faris Izwan</p>
          </div>
        </nav>

        {/* Main Display Pane */}
        <main className="flex-1 min-w-0 p-4 md:p-6 overflow-y-auto bg-[#07090e] relative z-10 select-text">
          {activeTab === 'dashboard' && (
            <DashboardView 
              alerts={alerts} 
              metrics={metrics} 
              logs={logs}
              onTabChange={setActiveTab}
              onAlertSelect={inspect}
            />
          )}

          {activeTab === 'logs' && (
            <LogViewer 
              logs={logs} 
              onAddLog={handleAddLog} 
              onResetLogs={handleResetLogs} 
            />
          )}

          {activeTab === 'rules' && (
            <RulesEditor 
              settings={ruleSettings} 
              onSettingsChange={setRuleSettings} 
              triggeredAlertCount={alerts.length}
            />
          )}

          {activeTab === 'terminal' && (
            <TerminalSimulation 
              logs={logs} 
              alerts={alerts} 
              metrics={metrics}
              ruleSettings={ruleSettings}
            />
          )}

          {activeTab === 'report' && (
            <IncidentReportViewer 
              alerts={alerts} 
              metrics={metrics} 
              logs={logs}
              ruleSettings={ruleSettings}
            />
          )}

          {activeTab === 'code' && (
            <CodeExplorer />
          )}

          {activeTab === 'guide' && (
            <GuideView />
          )}
        </main>
      </div>

      {/* 3. FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-800 px-6 py-2.5 text-[11px] text-slate-400 font-mono flex flex-col sm:flex-row items-center justify-between select-none relative z-20">
        <span>Sample data only. Nothing you change here leaves this browser.</span>
      </footer>

      {/* 4. FORENSIC TRIAGE OVERLAY DIALOG MODAL */}
      {selectedIncident && (
        <div role="dialog" aria-modal="true" aria-label={selectedIncident.title} className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-red-500" />
                <span className="font-mono text-xs font-bold text-slate-400">FORENSIC INVESTIGATION FILE</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-red-950/60 text-red-400 border border-red-900/40 rounded">
                  {selectedIncident.alert_id}
                </span>
              </div>
              <button
                ref={closeIncident}
                aria-label="Close"
                onClick={() => setSelectedIncident(null)}
                className="p-1 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 transition-all active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              
              {/* Core Alert Summary */}
              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-slate-100 text-sm">
                  {selectedIncident.title}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-800">
                  {selectedIncident.details}
                </p>
              </div>

              {/* Alert Meta metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 text-center">
                  <span className="text-[11px] uppercase font-semibold text-slate-400 tracking-wider block">Risk Level</span>
                  <span className={`text-xs font-bold block mt-0.5 ${
                    selectedIncident.risk_classification === 'CRITICAL' ? 'text-red-400' : selectedIncident.risk_classification === 'HIGH' ? 'text-amber-400' : 'text-slate-300'
                  }`}>
                    {selectedIncident.risk_classification}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 text-center">
                  <span className="text-[11px] uppercase font-semibold text-slate-400 tracking-wider block">Score Index</span>
                  <span className="text-sm font-extrabold font-mono block mt-0.5 text-slate-100">
                    {selectedIncident.risk_score}/100
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 text-center">
                  <span className="text-[11px] uppercase font-semibold text-slate-400 tracking-wider block">Target User</span>
                  <span className="text-xs font-semibold block mt-0.5 text-slate-200 truncate" title={selectedIncident.primary_actor}>
                    {selectedIncident.primary_actor}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 text-center">
                  <span className="text-[11px] uppercase font-semibold text-slate-400 tracking-wider block">Attacking IP</span>
                  <span className="text-xs font-mono block mt-0.5 text-slate-200 truncate" title={selectedIncident.ip_address}>
                    {selectedIncident.ip_address}
                  </span>
                </div>
              </div>

              {/* Connected events / forensic evidence */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wide block">Forensic Log Evidence</span>
                
                <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-900/40 text-[11px] font-mono">
                    {logs.filter(l => selectedIncident.triggered_logs.includes(l.id)).map((ev) => (
                      <div key={ev.id} className="p-2.5 hover:bg-slate-900/20 flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">[{ev.id}]</span>
                          <span className="text-slate-400">{ev.timestamp.toISOString().replace('T', ' ').substring(0, 19)}</span>
                          <span className="font-semibold text-slate-300">{ev.username}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-1 rounded border text-[11px] uppercase ${ev.status === 'failed' ? 'bg-red-950/40 text-rose-400 border-rose-900/30' : 'bg-green-950/40 text-emerald-400 border-emerald-900/30'}`}>
                            {ev.status}
                          </span>
                          <span className="text-slate-400 font-sans max-w-xs truncate" title={ev.details}>{ev.details}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Remediation steps list */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wide block">Containment Incident Playbook (NIST SP 800-61)</span>
                
                <div className="space-y-2">
                  {(selectedIncident.remediation_playbook || getRemediationPlaybook(selectedIncident.category)).map((step, sIdx) => (
                    <div key={sIdx} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Modal Footer actions */}
            <div className="bg-slate-950 px-5 py-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">TRIAGE LEVEL: COMPLETED</span>
              <button
                onClick={() => {
                  setSelectedIncident(null);
                  setActiveTab('report');
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded shadow active:scale-95 transition-all"
              >
                <span>Navigate to full report</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
