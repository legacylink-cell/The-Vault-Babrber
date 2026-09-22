"""Iteration 15: analytics tracking + admin analytics + regression."""
import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN_EMAIL = "shop@thevaultbarberco.com"
ADMIN_PASS = "VaultChair2026!"

NORMAL_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
PROD_HOST = "www.vault.mozeid.com"


def sid():
    return uuid.uuid4().hex  # 32 chars


def post_track(body, ua=NORMAL_UA):
    headers = {"Content-Type": "application/json"}
    if ua is not None:
        headers["User-Agent"] = ua
    return requests.post(f"{API}/track", json=body, headers=headers, timeout=10)


# ── Login fixture ─────────────────────────────────────────────
@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS}, timeout=10)
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="module")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


# ── Track exclusion tests ─────────────────────────────────────
class TestTrackExclusions:
    def test_bot_ua_curl(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST}, ua="curl/7.88")
        assert r.status_code == 200
        assert r.json()["counted"] is False

    def test_bot_ua_python_requests(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST}, ua="python-requests/2.31")
        assert r.json()["counted"] is False

    def test_bot_ua_headless(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST}, ua="Mozilla/5.0 HeadlessChrome/120")
        assert r.json()["counted"] is False

    def test_bot_ua_playwright(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST}, ua="Playwright/1.40")
        assert r.json()["counted"] is False

    def test_host_localhost(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": "localhost"})
        assert r.json()["counted"] is False

    def test_host_127(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": "127.0.0.1"})
        assert r.json()["counted"] is False

    def test_host_preview(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": "vault-tx-landing.preview.emergentagent.com"})
        assert r.json()["counted"] is False

    def test_host_any_emergent(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": "xyz.emergentagent.com"})
        assert r.json()["counted"] is False

    def test_path_admin(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/admin", "host": PROD_HOST})
        assert r.json()["counted"] is False

    def test_path_admin_leads(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/admin/leads", "host": PROD_HOST})
        assert r.json()["counted"] is False

    def test_empty_ua(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST}, ua="")
        assert r.json()["counted"] is False

    def test_normal_ua_counted(self):
        r = post_track({"session_id": sid(), "type": "pageview", "path": "/", "host": PROD_HOST})
        assert r.status_code == 200
        assert r.json()["counted"] is True

    def test_short_session_id_rejected(self):
        r = post_track({"session_id": "abc", "type": "pageview", "path": "/", "host": PROD_HOST})
        assert r.status_code == 422


# ── Analytics endpoint ────────────────────────────────────────
class TestAnalyticsEndpoint:
    def test_requires_auth(self):
        r = requests.get(f"{API}/admin/analytics", timeout=10)
        assert r.status_code == 401

    def test_with_auth_200(self, auth_headers):
        r = requests.get(f"{API}/admin/analytics?days=30", headers=auth_headers, timeout=10)
        assert r.status_code == 200
        d = r.json()
        kpis = d["kpis"]
        for k in ("visitors", "pageviews", "views_per_visit", "avg_duration",
                  "bounce_rate", "conversions", "conversion_rate", "leads_total", "leads_in_range"):
            assert k in kpis
        for k in ("timeseries", "top_pages", "sources", "devices", "actions"):
            assert isinstance(d[k], list)

    @pytest.mark.parametrize("days", [7, 30, 90])
    def test_timeseries_length_matches_days(self, auth_headers, days):
        r = requests.get(f"{API}/admin/analytics?days={days}", headers=auth_headers, timeout=10)
        assert r.status_code == 200
        assert len(r.json()["timeseries"]) == days

    def test_seeded_events_appear(self, auth_headers):
        s1, s2 = sid(), sid()
        # Two distinct sessions, both count
        post_track({"session_id": s1, "type": "pageview", "path": "/seed-test-a", "host": PROD_HOST, "referrer": "https://www.google.com/"})
        post_track({"session_id": s1, "type": "pageview", "path": "/seed-test-a", "host": PROD_HOST})
        post_track({"session_id": s2, "type": "pageview", "path": "/seed-test-b", "host": PROD_HOST, "referrer": "https://www.instagram.com/"})
        post_track({"session_id": s2, "type": "event", "name": "booking_click", "label": "Booking click · Argyle", "path": "/seed-test-b", "host": PROD_HOST})
        post_track({"session_id": s2, "type": "event", "name": "call_click", "label": "Call click", "path": "/seed-test-b", "host": PROD_HOST})
        post_track({"session_id": s1, "type": "session_end", "duration": 125, "path": "/seed-test-a", "host": PROD_HOST})
        # Direct source
        s3 = sid()
        post_track({"session_id": s3, "type": "pageview", "path": "/seed-test-c", "host": PROD_HOST, "referrer": ""})

        time.sleep(0.5)
        r = requests.get(f"{API}/admin/analytics?days=30", headers=auth_headers, timeout=10)
        d = r.json()
        pages = {p["label"] for p in d["top_pages"]}
        assert "/seed-test-a" in pages
        assert "/seed-test-b" in pages
        sources = {s["label"] for s in d["sources"]}
        assert "Google" in sources
        assert "Instagram" in sources
        assert "Direct" in sources
        actions = {a["label"] for a in d["actions"]}
        assert any("Booking" in a for a in actions)
        assert any("Call" in a for a in actions)
        # avg_duration > 0 because we posted a 125s session_end
        assert d["kpis"]["avg_duration"] > 0
        assert d["kpis"]["visitors"] >= 3

    def test_excluded_events_absent(self, auth_headers):
        # excluded pageview to /admin should NOT appear
        excluded_sid = "excluded_" + uuid.uuid4().hex
        r = post_track({"session_id": excluded_sid, "type": "pageview", "path": "/admin", "host": PROD_HOST})
        assert r.json()["counted"] is False
        # bot session must not count
        bot_sid = "botsid_" + uuid.uuid4().hex
        post_track({"session_id": bot_sid, "type": "pageview", "path": "/", "host": PROD_HOST}, ua="curl/8")
        time.sleep(0.3)
        d = requests.get(f"{API}/admin/analytics?days=30", headers=auth_headers, timeout=10).json()
        pages = {p["label"] for p in d["top_pages"]}
        assert "/admin" not in pages
        # Session count shouldn't include excluded ids; can't check by id, but ensure no events with those sids
        # (indirectly) — we skip direct DB introspection


# ── Regression: auth + leads ──────────────────────────────────
class TestAuthRegression:
    def test_login_ok(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS}, timeout=10)
        assert r.status_code == 200
        assert "token" in r.json()

    def test_login_wrong(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong-pw"}, timeout=10)
        assert r.status_code in (401, 429)  # 429 possible if a lockout is active

    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me", timeout=10)
        assert r.status_code == 401

    def test_me_with_auth(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=10)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL


class TestLeadsRegression:
    def test_offer_leads_requires_auth(self):
        r = requests.get(f"{API}/admin/offer-leads", timeout=10)
        assert r.status_code == 401

    def test_offer_leads_ok(self, auth_headers):
        r = requests.get(f"{API}/admin/offer-leads", headers=auth_headers, timeout=10)
        assert r.status_code == 200
        assert "leads" in r.json()

    def test_create_offer_lead(self):
        r = requests.post(f"{API}/offer-leads", json={
            "full_name": "TEST_Iter15 QA",
            "phone": "555-0100",
            "email": "TEST_iter15@example.com",
            "location": "argyle",
            "consent": True,
        }, timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert d["code"].startswith("VAULT15-")

    def test_create_offer_lead_invalid_email(self):
        r = requests.post(f"{API}/offer-leads", json={
            "full_name": "Bad",
            "phone": "555-0100",
            "email": "not-an-email",
            "location": "argyle",
        }, timeout=10)
        assert r.status_code == 422


class TestBruteForce:
    def test_lockout_after_5(self):
        # Use a distinct email to avoid interfering with other tests
        email = f"bruteforce+{uuid.uuid4().hex[:6]}@example.com"
        codes = []
        for _ in range(6):
            r = requests.post(f"{API}/auth/login", json={"email": email, "password": "wrong"}, timeout=10)
            codes.append(r.status_code)
        assert 429 in codes, f"expected 429 in {codes}"
