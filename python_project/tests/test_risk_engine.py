import pytest

from risk_engine import RiskEngine

INSIDE, OUTSIDE = "192.168.10.25", "198.51.100.42"


def alert(log, category="BRUTE_FORCE", severity="HIGH", actor="admin", ip=INSIDE, **entry):
    return {"category": category, "severity_basis": severity, "primary_actor": actor, "ip_address": ip, "log_details": [log(user=actor, ip=ip, **{"status": "failed", **entry})]}


def scores(*alerts):
    return [a["risk_score"] for a in RiskEngine(list(alerts), []).process_all_alerts()]


@pytest.mark.parametrize("severity,expected", [("LOW", 15), ("MEDIUM", 40), ("HIGH", 65), ("CRITICAL", 85)])
def test_starts_from_the_severity(log, severity, expected):
    assert scores(alert(log, severity=severity)) == [expected]


@pytest.mark.parametrize("change,extra", [
    ({"status": "success"}, 15),
    ({"admin": True}, 10),
    ({"ip": OUTSIDE}, 8),
    ({"ip": "10.0.5.14"}, 0),
    ({"ip": "172.16.4.1"}, 0),
])
def test_adds_points_for_what_makes_it_worse(log, change, extra):
    assert scores(alert(log, **change)) == [65 + extra]


def test_the_same_person_again_adds_five_each_up_to_fifteen(log):
    assert scores(*[alert(log) for _ in range(2)]) == [70] * 2
    assert scores(*[alert(log) for _ in range(9)]) == [80] * 9


def test_never_above_one_hundred(log):
    assert scores(alert(log, severity="CRITICAL", status="success", admin=True, ip=OUTSIDE)) == [100]


@pytest.mark.parametrize("score,name", [(0, "LOW"), (30, "LOW"), (31, "MEDIUM"), (60, "MEDIUM"), (61, "HIGH"), (80, "HIGH"), (81, "CRITICAL"), (100, "CRITICAL")])
def test_names_of_the_levels(score, name):
    assert RiskEngine([], []).classify_risk(score) == name


def test_worst_first(log):
    low, high = alert(log, severity="LOW", actor="a"), alert(log, severity="CRITICAL", actor="b", ip="10.0.0.9")
    assert scores(low, high) == [85, 15]
