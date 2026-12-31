<div align="center">
<img width="1200" height="475" alt="GHBanner" src="src/1.png" />
</div>

🛡️ SOC Sentinel: Automated Security Log Analyzer & Threat Detection Engine
📌 Overview

SOC Sentinel is a Python-based Security Operations Center (SOC) simulation tool designed to automatically analyze system logs, detect suspicious activity, and generate structured incident reports. It mimics real-world SOC workflows used in cybersecurity operations.

🚨 Features
Log parsing from CSV-based security logs
Detection of brute force attacks and suspicious login behavior
Risk scoring system (0–100 severity scale)
SOC-style incident report generation
Real-time threat detection output
Modular architecture for scalability

🧠 Threat Detection Capabilities
Brute force attack detection
Multiple IP login anomaly detection
Privilege escalation pattern detection
Unusual login time detection
Repeated authentication failure analysis

⚙️ Tech Stack
Python 3.x
No external APIs required
CSV-based log processing

▶️ Try it
In the browser: https://faris-studio-omega.vercel.app/soc-sentinel (one made-up day of logs, nothing you change leaves your browser)

On your computer:

```bash
cd python_project && python3 main.py --file sample_logs.csv   # the Python tool
npm install && npm run dev                                    # the browser version
```

✅ Tests

```bash
pytest        # the parser, every rule, the scoring, and the whole sample day
npm test      # the browser version, which must give the same alerts as Python
```

Both read `python_project/tests/expected_alerts.json`, so the two versions cannot drift apart. The tests found and fixed four things:

- one break-in was reported again for every extra failed login
- a time without a zone stopped the parser
- alerts were dated by their first event instead of their last
- the browser version counted night hours in the visitor's own time zone
