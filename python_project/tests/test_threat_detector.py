import pytest

from threat_detector import ThreatDetector

OUTSIDE = "198.51.100.42"


def found(records, **settings):
    records = sorted(records, key=lambda r: r["timestamp"])
    return ThreatDetector(records).analyze(**settings)


def kinds(records, **settings):
    return [a["category"] for a in found(records, **settings)]


def failures(log, times, user="admin", ip=OUTSIDE):
    return [log(at=t, user=user, ip=ip, status="failed") for t in times]


# ---------- Brute force ----------

def test_four_failures_are_not_an_attack(log):
    assert kinds(failures(log, range(0, 40, 10))) == []


def test_five_failures_are_brute_force(log):
    alerts = found(failures(log, range(0, 50, 10)))
    assert [(a["category"], a["severity_basis"], a["primary_actor"], a["ip_address"]) for a in alerts] == [("BRUTE_FORCE", "HIGH", "admin", OUTSIDE)]


def test_an_alert_lists_its_logs_in_order_and_is_dated_by_the_last(log):
    records = failures(log, range(0, 50, 10))
    alert = found(records)[0]
    assert alert["triggered_logs"] == [r["id"] for r in records]
    assert alert["timestamp"] == records[-1]["timestamp"]


def test_slow_failures_stay_outside_the_window(log):
    assert kinds(failures(log, range(0, 500, 100))) == []
    assert kinds(failures(log, range(0, 500, 100)), brute_force_window=400) == ["BRUTE_FORCE"]


def test_the_limit_can_be_changed(log):
    assert kinds(failures(log, range(0, 30, 10)), brute_force_limit=3) == ["BRUTE_FORCE"]


def test_failures_from_two_addresses_are_not_added_up(log):
    assert kinds(failures(log, (0, 10, 20)) + failures(log, (5, 15, 25), ip="203.0.113.7")) == []


def test_getting_in_after_the_failures_is_a_break_in(log):
    alerts = found([*failures(log, range(0, 50, 10)), log(at=65, user="admin", ip=OUTSIDE)])
    assert [(a["category"], a["severity_basis"]) for a in alerts] == [("BRUTE_FORCE_SUCCESS", "CRITICAL")]


def test_one_break_in_is_reported_once(log):
    """Every failure after the fifth used to add the same break-in again."""
    assert kinds([*failures(log, range(0, 80, 10)), log(at=90, user="admin", ip=OUTSIDE)]) == ["BRUTE_FORCE_SUCCESS"]


@pytest.mark.parametrize("login", [
    {"at": 400, "user": "admin", "ip": OUTSIDE},
    {"at": 60, "user": "someone", "ip": OUTSIDE},
    {"at": 60, "user": "admin", "ip": "192.168.10.5"},
])
def test_other_logins_do_not_make_it_a_break_in(log, login):
    assert kinds([*failures(log, range(0, 50, 10)), log(**login)]) == ["BRUTE_FORCE"]


# ---------- Password spraying ----------

def test_one_address_trying_many_names_is_spraying(log):
    alerts = found([log(at=i * 10, user=f"user{i}", ip=OUTSIDE, status="failed") for i in range(5)])
    assert [(a["category"], a["primary_actor"]) for a in alerts] == [("PASSWORD_SPRAY", "MULTIPLE_ACCOUNTS")]


# ---------- Impossible travel ----------

def test_two_places_in_five_minutes(log):
    alerts = found([log(at=0), log(at=300, ip=OUTSIDE)])
    assert [(a["category"], a["ip_address"]) for a in alerts] == [("IMPOSSIBLE_TRAVEL", OUTSIDE)]


def test_two_places_with_time_to_travel(log):
    assert kinds([log(at=0), log(at=601, ip=OUTSIDE)]) == []
    assert kinds([log(at=0), log(at=601, ip=OUTSIDE)], impossible_travel_window=900) == ["IMPOSSIBLE_TRAVEL"]


def test_the_same_place_twice_and_two_different_people(log):
    assert kinds([log(at=0), log(at=60)]) == []
    assert kinds([log(at=0), log(at=60, user="b.jones", ip=OUTSIDE)]) == []


# ---------- Privilege escalation ----------

SHADOW = {"event": "command_execution", "status": "failed", "details": "sudo cat /etc/shadow"}


def test_a_normal_user_reaching_for_admin_files(log):
    assert kinds([log(**SHADOW)]) == ["PRIVILEGE_ESCALATION"]


@pytest.mark.parametrize("change", [{"admin": True}, {"status": "success"}, {"details": "opened q3_plan.pdf"}, {"event": "database_query"}])
def test_what_is_not_privilege_escalation(log, change):
    assert kinds([log(**{**SHADOW, **change})]) == []


# ---------- Odd hours ----------

HOUR = 3600


@pytest.mark.parametrize("hour,expected", [(1, []), (2, ["UNUSUAL_TIME"]), (5, ["UNUSUAL_TIME"]), (6, [])])
def test_logins_between_two_and_five_in_the_morning(log, hour, expected):
    assert kinds([log(at=(hour + 12) * HOUR)]) == expected


def test_an_admin_at_night_is_worse(log):
    assert [found([log(at=15 * HOUR, admin=a)])[0]["severity_basis"] for a in (False, True)] == ["MEDIUM", "HIGH"]


def test_service_accounts_and_repeats_stay_quiet(log):
    assert kinds([log(at=15 * HOUR, user="service_agent"), log(at=15 * HOUR, user="db_sync")]) == []
    assert kinds([log(at=15 * HOUR), log(at=15 * HOUR + 60)]) == ["UNUSUAL_TIME"]


def test_nothing_in_nothing_out():
    assert found([]) == []
