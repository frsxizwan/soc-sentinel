from datetime import datetime, timezone

import pytest

from log_parser import LogParser


def parse(path):
    parser = LogParser(path)
    return parser, parser.parse_logs()


def test_reads_every_field(csv_file):
    _, records = parse(csv_file('2026-07-01T09:00:15Z, a.vance ,192.168.10.25,login,success,"Desk, 2nd floor",TRUE'))
    record = records[0]
    assert record["timestamp"] == datetime(2026, 7, 1, 9, 0, 15, tzinfo=timezone.utc)
    assert (record["username"], record["details"], record["is_admin"]) == ("a.vance", "Desk, 2nd floor", True)


@pytest.mark.parametrize("text,expected", [("true", True), ("1", True), ("yes", True), ("false", False), ("0", False), ("", False)])
def test_admin_flag(csv_file, text, expected):
    _, records = parse(csv_file(f"2026-07-01T09:00:15Z,a,10.0.0.1,login,success,x,{text}"))
    assert records[0]["is_admin"] is expected


def test_sorts_by_time(csv_file):
    _, records = parse(csv_file(
        "2026-07-01T10:00:00Z,late,10.0.0.1,login,success,x,false",
        "2026-07-01T02:00:00Z,early,10.0.0.1,login,success,x,false",
    ))
    assert [r["username"] for r in records] == ["early", "late"]


def test_every_time_is_utc(csv_file):
    """Times with a zone, with another zone and without any zone must be comparable, or sorting them fails."""
    _, records = parse(csv_file(
        "2026-07-01T11:00:00+08:00,kl,10.0.0.1,login,success,x,false",
        "2026-07-01 02:00:00,plain,10.0.0.1,login,success,x,false",
        "2026-07-01T04:00:00Z,utc,10.0.0.1,login,success,x,false",
    ))
    assert [(r["username"], r["timestamp"].hour) for r in records] == [("plain", 2), ("kl", 3), ("utc", 4)]


def test_skips_and_counts_broken_rows(csv_file):
    parser, records = parse(csv_file(
        "yesterday,a,10.0.0.1,login,success,x,false",
        "2026-07-01T09:00:00Z,b",
        "2026-07-01T09:00:00Z,c,10.0.0.1,login,success,x,false",
    ))
    assert [r["username"] for r in records] == ["c"]
    assert parser.get_summary()["errors_skipped"] == 2


def test_empty_log(csv_file):
    parser, records = parse(csv_file())
    assert records == []
    assert parser.get_summary() == {"total_parsed": 0, "errors_skipped": 0, "span_start": None, "span_end": None}


def test_stops_when_a_column_is_missing(csv_file):
    with pytest.raises(SystemExit):
        parse(csv_file("2026-07-01T09:00:00Z,a", head="timestamp,username"))


def test_stops_when_the_file_is_missing(tmp_path):
    with pytest.raises(SystemExit):
        parse(str(tmp_path / "nothing.csv"))
