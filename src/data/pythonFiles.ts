// The files in this list are the real ones in python_project/, read when the page is built.
import mainPy from '../../python_project/main.py?raw';
import log_parserPy from '../../python_project/log_parser.py?raw';
import threat_detectorPy from '../../python_project/threat_detector.py?raw';
import risk_enginePy from '../../python_project/risk_engine.py?raw';
import report_generatorPy from '../../python_project/report_generator.py?raw';
import sample_logsCsv from '../../python_project/sample_logs.csv?raw';
import requirementsTxt from '../../python_project/requirements.txt?raw';
import readmeMd from '../../python_project/README.md?raw';

export interface PythonFile {
  name: string;
  path: string;
  language: string;
  description: string;
  code: string;
}

/** The sample log: one made-up day at one made-up company. */
export const sampleLogs = sample_logsCsv;

export const pythonFiles: PythonFile[] = [
  {
    name: "main.py",
    path: "main.py",
    language: "python",
    description: "The CLI orchestrator. Ingests arguments, coordinates parser, threat detector, and risk engine, and displays beautiful terminal feeds.",
    code: mainPy,
  },
  {
    name: "log_parser.py",
    path: "log_parser.py",
    language: "python",
    description: "Parser module. Ingests raw CSV/JSON fields, normalizes them into dictionary records, converts strings to timestamp/boolean objects, and handles row errors.",
    code: log_parserPy,
  },
  {
    name: "threat_detector.py",
    path: "threat_detector.py",
    language: "python",
    description: "Threat analytics module. Implements sliding window correlation heuristics for brute force, password spraying, impossible travel speed, unauthorized hours, and privilege escalation indicators.",
    code: threat_detectorPy,
  },
  {
    name: "risk_engine.py",
    path: "risk_engine.py",
    language: "python",
    description: "The mathematical risk compiler. Calculates risk metrics (0-100) combining base signature severity with security multipliers: compromise outcomes, administrative credentials, public vs private subnets, and repeated alarms.",
    code: risk_enginePy,
  },
  {
    name: "report_generator.py",
    path: "report_generator.py",
    language: "python",
    description: "The Incident Report Compiler. Translates incident metrics, top offenders, chronologies, and detections into highly polished, executive TXT briefs and structured machine JSON records with remediation checklists.",
    code: report_generatorPy,
  },
  {
    name: "sample_logs.csv",
    path: "sample_logs.csv",
    language: "csv",
    description: "A comprehensive sample dataset containing 30 logs with regular activity and multi-stage attack patterns (Brute force attempts and success, Impossible geographical travel VPN logins, Privilege escalation command failures, and Off-hours admin logons).",
    code: sample_logsCsv,
  },
  {
    name: "requirements.txt",
    path: "requirements.txt",
    language: "text",
    description: "The dependencies definition file. This system is designed for maximum portability using the Python Standard Library (3.8+), ensuring zero external dependency bloat.",
    code: requirementsTxt,
  },
  {
    name: "README.md",
    path: "README.md",
    language: "markdown",
    description: "Comprehensive documentation. Explains architecture, security algorithms, mathematical risk modifiers, and enterprise deployment best practices.",
    code: readmeMd,
  },
];
