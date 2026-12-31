"""The whole tool on the sample log. The browser version is tested against the same expected_alerts.json."""
import json
import subprocess
import sys

from conftest import PROJECT
from log_parser import LogParser
from risk_engine import RiskEngine
from threat_detector import ThreatDetector


def test_sample_alerts():
    records = LogParser(str(PROJECT / "sample_logs.csv")).parse_logs()
    alerts = RiskEngine(ThreatDetector(records).analyze(), records).process_all_alerts()
    seen = [
        {
            "category": a["category"], "actor": a["primary_actor"], "ip": a["ip_address"], "score": a["risk_score"], "level": a["risk_classification"],
            "time": a["timestamp"].strftime("%Y-%m-%dT%H:%M:%SZ"), "logs": a["triggered_logs"],
        }
        for a in alerts
    ]
    assert seen == json.loads((PROJECT / "tests" / "expected_alerts.json").read_text(encoding="utf-8"))


def test_command_line_writes_both_reports(tmp_path):
    run = subprocess.run([sys.executable, str(PROJECT / "main.py"), "--file", str(PROJECT / "sample_logs.csv")], cwd=tmp_path, capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert run.returncode == 0, run.stderr
    text, data = (tmp_path / "soc_incident_report.txt").read_text(encoding="utf-8"), json.loads((tmp_path / "soc_incident_report.json").read_text(encoding="utf-8"))
    assert "BRUTE_FORCE_SUCCESS" in text and "185.220.101.5" in text
    assert len(json.dumps(data)) > 1000


def test_command_line_says_when_the_file_is_missing(tmp_path):
    run = subprocess.run([sys.executable, str(PROJECT / "main.py"), "--file", "nothing.csv"], cwd=tmp_path, capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert run.returncode == 1
    assert "does not exist" in run.stdout
