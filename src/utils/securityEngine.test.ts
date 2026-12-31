import { describe, expect, it } from 'vitest';
import expected from '../../python_project/tests/expected_alerts.json';
import { sampleLogs } from '../data/pythonFiles';
import { compileSecurityMetrics, compileTextReport, detectThreats, getRemediationPlaybook, parseCSVLogs, processAlertRisks, type RuleSettings } from './securityEngine';

const usual: RuleSettings = { bruteForceLimit: 5, bruteForceWindow: 300, travelWindow: 600 };
const HEAD = 'timestamp,username,ip_address,event_type,status,details,is_admin';
const parse = (...rows: string[]) => parseCSVLogs([HEAD, ...rows].join('\n'));
const run = (csv: string, settings: Partial<RuleSettings> = {}) => {
  const logs = parseCSVLogs(csv);
  return processAlertRisks(detectThreats(logs, { ...usual, ...settings }), logs);
};
const kinds = (rows: string[], settings: Partial<RuleSettings> = {}) => run([HEAD, ...rows].join('\n'), settings).map((a) => a.category);
/** Failed logins, ten seconds apart. */
const failures = (n: number) => Array.from({ length: n }, (_, i) => `2026-07-01T12:${String(Math.floor(i / 6)).padStart(2, '0')}:${String((i % 6) * 10).padStart(2, '0')}Z,admin,198.51.100.42,login,failed,Wrong password,true`);

describe('the sample day', () => {
  it('gives the same alerts as the Python tool', () => {
    const seen = run(sampleLogs).map((a) => ({
      category: a.category, actor: a.primary_actor, ip: a.ip_address, score: a.risk_score, level: a.risk_classification,
      time: a.timestamp.toISOString().replace('.000Z', 'Z'), logs: a.triggered_logs,
    }));
    expect(seen).toEqual(expected);
  });

  it('adds up in the numbers and in the report', () => {
    const alerts = run(sampleLogs);
    const metrics = compileSecurityMetrics(alerts);
    expect(metrics).toEqual({ max_score: 100, avg_score: 73.4, counts: { LOW: 0, MEDIUM: 3, HIGH: 0, CRITICAL: 4 } });
    const report = compileTextReport(alerts, { totalParsed: 30, errorsSkipped: 0 }, metrics);
    expect(report).toContain('ACTION REQUIRED - 7 alerts triggered');
    for (const a of alerts) expect(report).toContain(a.alert_id);
  });

  it('is quiet when there is nothing to report', () => {
    const metrics = compileSecurityMetrics([]);
    expect(metrics.max_score).toBe(0);
    expect(compileTextReport([], { totalParsed: 0, errorsSkipped: 0 }, metrics)).toContain('SECURITY STATUS: SECURE');
  });
});

describe('reading the log', () => {
  it('puts every time in UTC, whatever the visitor\'s time zone', () => {
    const logs = parse('2026-07-01T11:00:00+08:00,kl,10.0.0.1,login,success,x,false', '2026-07-01 02:00:00,plain,10.0.0.1,login,success,x,false', '2026-07-01T04:00:00Z,utc,10.0.0.1,login,success,x,false');
    expect(logs.map((l) => [l.username, l.timestamp.getUTCHours()])).toEqual([['plain', 2], ['kl', 3], ['utc', 4]]);
  });

  it('skips broken rows and keeps commas inside quotes', () => {
    const logs = parse('yesterday,a,10.0.0.1,login,success,x,false', '2026-07-01T09:00:00Z,b', '2026-07-01T09:00:00Z,c,10.0.0.1,login,success,"Desk, 2nd floor",true');
    expect(logs.map((l) => [l.username, l.details, l.is_admin])).toEqual([['c', 'Desk, 2nd floor', true]]);
  });
});

describe('the rules', () => {
  it('needs five failures in the window for brute force', () => {
    expect(kinds(failures(4))).toEqual([]);
    expect(kinds(failures(5))).toEqual(['BRUTE_FORCE']);
    expect(kinds(failures(3), { bruteForceLimit: 3 })).toEqual(['BRUTE_FORCE']);
    expect(kinds(failures(5), { bruteForceWindow: 30 })).toEqual([]);
  });

  it('reports one break-in once', () => {
    expect(kinds([...failures(8), '2026-07-01T12:01:30Z,admin,198.51.100.42,login,success,In,true'])).toEqual(['BRUTE_FORCE_SUCCESS']);
  });

  it('knows the night in UTC', () => {
    const at = (time: string) => kinds([`2026-07-01T${time}Z,a.vance,192.168.10.25,login,success,x,false`]);
    expect([at('01:59:00'), at('02:00:00'), at('05:59:00'), at('06:00:00'), at('18:30:00')]).toEqual([[], ['UNUSUAL_TIME'], ['UNUSUAL_TIME'], [], []]);
  });

  it('sees one person in two places', () => {
    const rows = ['2026-07-01T12:00:00Z,a,192.168.10.25,login,success,x,false', '2026-07-01T12:09:00Z,a,45.223.10.12,login,success,x,false'];
    expect(kinds(rows)).toEqual(['IMPOSSIBLE_TRAVEL']);
    expect(kinds(rows, { travelWindow: 300 })).toEqual([]);
  });

  it('has something to do for every kind of alert, and for one it does not know', () => {
    for (const kind of [...new Set(expected.map((e) => e.category)), 'BRUTE_FORCE', 'SOMETHING_NEW']) expect(getRemediationPlaybook(kind).length).toBeGreaterThan(2);
  });
});
