"""Tests for the new auto-flip / kill-switch booking mode endpoints (iter 20)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "Sebastianandbane@icloud.com"
ADMIN_PASSWORD = "Vault2026!"


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{BASE_URL}/api/auth/login",
                      json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module", autouse=True)
def restore_auto(auth_headers):
    yield
    requests.put(f"{BASE_URL}/api/admin/booking-mode",
                 json={"mode": "auto"}, headers=auth_headers, timeout=15)


# --- GET /api/booking/mode (public) ---
def test_get_booking_mode_public_shape():
    r = requests.get(f"{BASE_URL}/api/booking/mode", timeout=15)
    assert r.status_code == 200
    d = r.json()
    for k in ("mode", "ghl_ok", "effective"):
        assert k in d, f"missing key {k}"
    assert d["mode"] in ("auto", "ghl", "direct")
    assert d["effective"] in ("ghl", "direct")
    assert isinstance(d["ghl_ok"], bool)


# --- PUT /api/admin/booking-mode auth ---
def test_put_booking_mode_requires_auth():
    r = requests.put(f"{BASE_URL}/api/admin/booking-mode",
                     json={"mode": "direct"}, timeout=15)
    assert r.status_code in (401, 403), f"expected 401/403, got {r.status_code}"


def test_put_booking_mode_rejects_unknown(auth_headers):
    r = requests.put(f"{BASE_URL}/api/admin/booking-mode",
                     json={"mode": "bogus"}, headers=auth_headers, timeout=15)
    assert r.status_code in (400, 422)


# --- mode transitions ---
def test_set_direct_mode(auth_headers):
    r = requests.put(f"{BASE_URL}/api/admin/booking-mode",
                     json={"mode": "direct"}, headers=auth_headers, timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["mode"] == "direct"
    assert d["effective"] == "direct"
    # verify persistence via public endpoint
    r2 = requests.get(f"{BASE_URL}/api/booking/mode", timeout=15)
    assert r2.json()["mode"] == "direct"
    assert r2.json()["effective"] == "direct"


def test_set_ghl_mode(auth_headers):
    r = requests.put(f"{BASE_URL}/api/admin/booking-mode",
                     json={"mode": "ghl"}, headers=auth_headers, timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["mode"] == "ghl"
    assert d["effective"] == "ghl"


def test_set_auto_mode(auth_headers):
    r = requests.put(f"{BASE_URL}/api/admin/booking-mode",
                     json={"mode": "auto"}, headers=auth_headers, timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["mode"] == "auto"
    # effective is ghl or direct based on health probe
    assert d["effective"] in ("ghl", "direct")
    if d["ghl_ok"]:
        assert d["effective"] == "ghl"


# --- Per-barber availability regression ---
def test_availability_filters_by_barber():
    from datetime import datetime, timedelta
    # pick a date ~3 days out to avoid lead-time issues
    day = (datetime.utcnow() + timedelta(days=3)).strftime("%Y-%m-%d")
    r_any = requests.get(f"{BASE_URL}/api/booking/availability",
                         params={"location": "argyle", "date": day,
                                 "service": "Men's Cut"}, timeout=15)
    r_aj = requests.get(f"{BASE_URL}/api/booking/availability",
                        params={"location": "argyle", "date": day,
                                "service": "Men's Cut", "barber": "aj"}, timeout=15)
    assert r_any.status_code == 200
    assert r_aj.status_code == 200
    any_slots = r_any.json().get("slots", [])
    aj_slots = r_aj.json().get("slots", [])
    # any-slot list should be >= barber-specific list (per-barber narrower)
    assert len(aj_slots) <= len(any_slots)


def test_availability_wrong_barber_for_shop():
    from datetime import datetime, timedelta
    day = (datetime.utcnow() + timedelta(days=3)).strftime("%Y-%m-%d")
    r = requests.get(f"{BASE_URL}/api/booking/availability",
                     params={"location": "argyle", "date": day,
                             "service": "Men's Cut", "barber": "lee"}, timeout=15)
    # lee is at lantana, not argyle -> GET availability may still return slots
    # (400 is enforced on POST /api/booking). Just verify no crash.
    assert r.status_code in (200, 400, 404, 422)
