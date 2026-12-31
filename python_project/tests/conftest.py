"""Shared helpers: the modules live one folder up, and most tests only need a few log lines."""
import sys
from datetime import datetime, timedelta, timezone
from itertools import count
from pathlib import Path

import pytest

PROJECT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT))

NOON = datetime(2026, 7, 1, 12, 0, 0, tzinfo=timezone.utc)


@pytest.fixture
def log():
    """Builds one parsed record. `at` is in seconds after noon UTC."""
    ids = count(1)

    def make(at=0, user="a.vance", ip="192.168.10.25", event="login", status="success", details="", admin=False):
        time = NOON + timedelta(seconds=at)
        return {
            "id": next(ids), "timestamp": time, "raw_timestamp": time.isoformat(), "username": user, "ip_address": ip,
            "event_type": event, "status": status, "details": details, "is_admin": admin,
        }

    return make


@pytest.fixture
def csv_file(tmp_path):
    header = "timestamp,username,ip_address,event_type,status,details,is_admin"

    def write(*rows, head=header):
        path = tmp_path / "logs.csv"
        path.write_text("\n".join([head, *rows]) + "\n", encoding="utf-8")
        return str(path)

    return write
