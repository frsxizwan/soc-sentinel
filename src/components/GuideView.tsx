// src/components/GuideView.tsx
import { Award, ShieldAlert, BookOpen, Terminal, CheckCircle2 } from 'lucide-react';

export default function GuideView() {
  return (
    <div tabIndex={0} role="region" aria-label="Guide" className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-8 h-[calc(100vh-140px)] min-h-[500px] overflow-y-auto max-w-5xl mx-auto">
      {/* Page Title */}
      <div className="border-b border-slate-800 pb-4 flex items-center gap-2.5">
        <Award className="w-6 h-6 text-cyan-400" />
        <div>
          <h3 className="font-semibold text-slate-100 text-base">Cybersecurity Portfolio Triage Guide</h3>
          <p className="text-xs text-slate-400 mt-0.5">How a SOC team could use a tool like this one. It is my own project and has only run on made-up logs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left Column: Playbook Workflow */}
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-cyan-400">
            <BookOpen className="w-4 h-4" />
            <h4 className="text-sm font-semibold uppercase tracking-wider text-xs">Where it would fit</h4>
          </div>

          <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
            <div className="space-y-1">
              <h5 className="font-semibold text-slate-200 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                1. Automated SIEM Triggering
              </h5>
              <p className="text-slate-400 pl-3">
                A SIEM (Security Information and Event Management) system collects logs from routers, Active Directory and firewalls. A script like this could run every 5 minutes, as a cron job or a cloud function, and raise an alert when a rule matches.
              </p>
            </div>

            <div className="space-y-1">
              <h5 className="font-semibold text-slate-200 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                2. Forensic Endpoint Triage
              </h5>
              <p className="text-slate-400 pl-3">
                During an incident, infected devices are often cut off from the network. The script needs nothing but Python, so an analyst could copy it to an isolated workstation, give it the exported logs as a CSV file and see which accounts were taken over, without reaching the SIEM.
              </p>
            </div>

            <div className="space-y-1">
              <h5 className="font-semibold text-slate-200 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                3. Automated SOAR Containment
              </h5>
              <p className="text-slate-400 pl-3">
                The machine-readable <code className="font-mono text-slate-200">soc_incident_report.json</code> file that this script writes always has the same structure. A SOAR platform (like Cortex XSOAR) could read it and start a playbook: revoke login tokens, lock an account in Active Directory, or block an address on the firewall. That connection is not built here.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Key Design Choices */}
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-cyan-400">
            <Terminal className="w-4 h-4" />
            <h4 className="text-sm font-semibold uppercase tracking-wider text-xs">Why it is built this way</h4>
          </div>

          <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
            <div className="bg-slate-950/50 p-4 border border-slate-800 rounded-xl space-y-2">
              <h5 className="font-bold text-slate-200 flex items-center gap-1 text-xs">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                It remembers, a simple text search does not
              </h5>
              <p className="text-slate-400 text-xs leading-relaxed">
                One log line says very little. A few failed logins are normal, and so is a login that works. This tool looks at them <strong className="font-semibold text-slate-200">together</strong>: it finds the failed logins that come from one address, checks if a successful login follows, and then raises the alert to <strong className="font-semibold text-slate-200">CRITICAL</strong>, because somebody probably got in.
              </p>
            </div>

            <div className="bg-slate-950/50 p-4 border border-slate-800 rounded-xl space-y-2">
              <h5 className="font-bold text-slate-200 flex items-center gap-1 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Nothing to install
              </h5>
              <p className="text-slate-400 text-xs leading-relaxed">
                The tool uses only the <strong className="font-semibold text-slate-200">Python standard library</strong> (<code className="font-mono">csv</code>, <code className="font-mono">json</code>, <code className="font-mono">datetime</code>, <code className="font-mono">re</code>), so it runs on Windows, Linux and macOS without installing packages, and it never sends the logs anywhere.
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* MITRE ATT&CK Info banner */}
      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl text-xs text-slate-400 leading-relaxed">
        <strong className="text-slate-200 block mb-1">MITRE ATT&CK techniques the rules look for:</strong>
        <ul className="list-disc pl-5 space-y-1 mt-1 text-slate-400 text-xs">
          <li><strong>T1110 (Brute Force)</strong>: Guessing passwords for one account, or trying a few on many accounts (password spraying).</li>
          <li><strong>T1078 (Valid Accounts)</strong>: Logging in with somebody else's account. Impossible travel and logins at odd hours point to it.</li>
          <li><strong>T1548 (Abuse Elevation Control Mechanism)</strong>: Trying sudo or protected files without having the rights.</li>
        </ul>
      </div>
    </div>
  );
}
