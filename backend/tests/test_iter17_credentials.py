"""Iteration 17 — admin credential rotation to Sebastianandbane@icloud.com / Vault2026!.

Verifies:
- NEW creds work (case-sensitive input + lowercase form)
- OLD creds fully revoked
- Only one admin user in Mongo, lowercase email
- Brute force still triggers 429 (uses throwaway email, NOT the real admin)
- Persistence across a backend restart
- Regression: offer-leads, /api/track exclusions, analytics shape
"""
import os
import time
import subprocess
import pytest
import requests
from pymongo import MongoClient

BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

NEW_EMAIL = "Sebastianandbane@icloud.com"
NEW_EMAIL_LC = "sebastianandbane@icloud.com"
NEW_PASSWORD = "Vault2026!"
OLD_EMAIL = "shop@thevaultbarberco.com"
OLD_PASSWORD = "VaultChair2026!"


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL, "password": NEW_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["token"]


class TestNewCredentials:
    def test_login_new_creds_mixed_case(self):
        r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL, "password": NEW_PASSWORD})
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and len(d["token"]) > 20
        assert d["user"]["role"] == "admin"
        assert d["user"]["email"].lower() == NEW_EMAIL_LC

    def test_login_new_creds_lowercase(self):
        r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL_LC, "password": NEW_PASSWORD})
        assert r.status_code == 200, r.text
        assert r.json()["user"]["email"].lower() == NEW_EMAIL_LC

    def test_token_works_on_auth_me(self, token):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        assert r.json()["email"].lower() == NEW_EMAIL_LC

    def test_token_works_on_admin_offer_leads(self, token):
        r = requests.get(f"{API}/admin/offer-leads", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        d = r.json()
        assert "count" in d and "leads" in d

    def test_token_works_on_admin_analytics(self, token):
        r = requests.get(f"{API}/admin/analytics?days=7", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        d = r.json()
        # sanity keys
        assert any(k in d for k in ("kpis", "totals", "summary"))


class TestOldCredentialsRevoked:
    def test_old_email_old_password_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": OLD_EMAIL, "password": OLD_PASSWORD})
        assert r.status_code in (401, 429)

    def test_old_email_new_password_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": OLD_EMAIL, "password": NEW_PASSWORD})
        assert r.status_code in (401, 429)

    def test_new_email_old_password_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL, "password": OLD_PASSWORD})
        assert r.status_code in (401, 429)


class TestMongoSingleAdmin:
    def test_exactly_one_admin_lowercase_bcrypt(self):
        mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
        db_name = os.environ.get("DB_NAME", "test_database")
        client = MongoClient(mongo_url)
        db = client[db_name]
        all_users = list(db.users.find({}))
        assert len(all_users) == 1, f"Expected 1 user, found {len(all_users)}: {[u.get('email') for u in all_users]}"
        u = all_users[0]
        assert u["email"] == NEW_EMAIL_LC, f"Email is not lowercase: {u['email']}"
        assert u.get("role") == "admin"
        assert u["password_hash"].startswith("$2b$")
        # confirm old admin gone
        old = db.users.find_one({"email": OLD_EMAIL})
        assert old is None


class TestBruteForceThrowaway:
    def test_lockout_on_throwaway_email(self):
        email = f"bf-iter17-{int(time.time())}@example.com"
        statuses = []
        for i in range(6):
            r = requests.post(f"{API}/auth/login", json={"email": email, "password": f"wrong-{i}"})
            statuses.append(r.status_code)
            time.sleep(0.05)
        assert statuses[:5] == [401] * 5, statuses
        assert statuses[5] == 429, statuses

    def test_real_admin_still_logs_in(self):
        r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL, "password": NEW_PASSWORD})
        assert r.status_code == 200


class TestPersistenceAcrossRestart:
    def test_restart_preserves_new_creds(self):
        subprocess.run(["sudo", "supervisorctl", "restart", "backend"], check=True, capture_output=True)
        # wait for backend to come back
        for _ in range(30):
            try:
                r = requests.get(f"{API}/", timeout=2)
                if r.status_code < 500:
                    break
            except Exception:
                pass
            time.sleep(1)
        # login with new creds
        r = requests.post(f"{API}/auth/login", json={"email": NEW_EMAIL, "password": NEW_PASSWORD})
        assert r.status_code == 200, r.text
        # old creds still rejected (may be 401 or 429 depending on lockout state)
        r2 = requests.post(f"{API}/auth/login", json={"email": OLD_EMAIL, "password": OLD_PASSWORD})
        assert r2.status_code in (401, 429)
        # Mongo still has exactly one user, lowercase
        mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
        db_name = os.environ.get("DB_NAME", "test_database")
        db = MongoClient(mongo_url)[db_name]
        users = list(db.users.find({}))
        assert len(users) == 1
        assert users[0]["email"] == NEW_EMAIL_LC


class TestRegressionOfferLeads:
    def test_offer_lead_ok(self):
        r = requests.post(f"{API}/offer-leads", json={
            "full_name": "TEST_iter17 Lead",
            "phone": "555-111-2222",
            "email": "test_iter17@example.com",
            "location": "argyle",
            "consent": True,
        })
        assert r.status_code == 200
        assert r.json()["code"].startswith("VAULT15-")

    def test_offer_lead_invalid_email_422(self):
        r = requests.post(f"{API}/offer-leads", json={
            "full_name": "TEST bad",
            "phone": "555-000-0000",
            "email": "not-an-email",
            "location": "argyle",
            "consent": True,
        })
        assert r.status_code == 422


class TestTrackExclusions:
    def _post(self, payload, ua="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"):
        payload = {"session_id": "iter17testsession", **payload}
        return requests.post(f"{API}/track", json=payload, headers={"User-Agent": ua})

    def test_bot_ua_not_counted(self):
        r = self._post({"path": "/", "host": "www.vault.mozeid.com"}, ua="Googlebot/2.1")
        assert r.status_code == 200
        assert r.json().get("counted") is False

    def test_localhost_host_not_counted(self):
        r = self._post({"path": "/", "host": "localhost"})
        assert r.json().get("counted") is False

    def test_emergent_preview_host_not_counted(self):
        r = self._post({"path": "/", "host": "vault-tx-landing.preview.emergentagent.com"})
        assert r.json().get("counted") is False

    def test_admin_path_not_counted(self):
        r = self._post({"path": "/admin", "host": "www.vault.mozeid.com"})
        assert r.json().get("counted") is False

    def test_normal_visitor_counted(self):
        r = self._post({"path": "/", "host": "www.vault.mozeid.com"})
        assert r.status_code == 200
        assert r.json().get("counted") is True


class TestAnalyticsShape:
    def test_analytics_unauth(self):
        r = requests.get(f"{API}/admin/analytics?days=7")
        assert r.status_code == 401

    def test_analytics_shape(self, token):
        r = requests.get(f"{API}/admin/analytics?days=30", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        d = r.json()
        # Loose shape check - must contain kpi-style totals + a timeseries + breakdowns
        keys = set(d.keys())
        # heuristic: must have some sort of series and breakdown
        assert any("series" in k or "timeseries" in k for k in keys), keys
        assert any("break" in k or "by_" in k or "top" in k for k in keys), keys
