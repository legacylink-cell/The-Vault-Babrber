"""Backend tests for The Vault Barber Co. — admin auth + Lead Inbox + public assets."""
import os
import time
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN_EMAIL = "shop@thevaultbarberco.com"
ADMIN_PASSWORD = "VaultChair2026!"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["token"]


class TestAuth:
    def test_login_success(self, s):
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 20
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"].get("role") == "admin"

    def test_login_wrong_password(self, s):
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "definitely-wrong-xyz"})
        assert r.status_code == 401

    def test_me_with_bearer(self, s, token):
        r = s.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_me_no_auth(self, s):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_admin_leads_unauth(self):
        r = requests.get(f"{API}/admin/offer-leads")
        assert r.status_code == 401

    def test_admin_leads_authed(self, s, token):
        r = s.get(f"{API}/admin/offer-leads", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        data = r.json()
        assert "count" in data and "leads" in data
        assert isinstance(data["leads"], list)
        assert data["count"] == len(data["leads"])


class TestBruteForce:
    def test_lockout_at_sixth_attempt(self):
        # Iteration 5: brute force now keyed on email only (not per-pod IP), so
        # exactly 5 fails then the 6th must return 429 regardless of which pod serves it.
        # Use unique email to avoid polluting real admin lockout
        email = f"bf-iter5-{int(time.time())}@example.com"
        statuses = []
        for i in range(6):
            r = requests.post(f"{API}/auth/login", json={"email": email, "password": f"wrong-{i}"})
            statuses.append(r.status_code)
            time.sleep(0.05)
        # First 5 must be 401, the 6th must be 429
        assert statuses[:5] == [401] * 5, f"Expected 5 x 401, got {statuses}"
        assert statuses[5] == 429, f"Expected 429 on 6th attempt, got {statuses}"

    def test_real_admin_still_logs_in_after_bf(self):
        # Real admin uses a different email, should be unaffected by bf test above.
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200


class TestMongoAdminSeed:
    def test_admin_has_bcrypt_hash_and_email_index(self):
        mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
        db_name = os.environ.get("DB_NAME", "test_database")
        client = MongoClient(mongo_url)
        db = client[db_name]
        user = db.users.find_one({"email": ADMIN_EMAIL})
        assert user is not None
        assert user["password_hash"].startswith("$2b$"), user["password_hash"][:5]
        indexes = list(db.users.list_indexes())
        email_idx = [i for i in indexes if "email" in i["key"]]
        assert email_idx, "No email index"
        assert email_idx[0].get("unique") is True


class TestOfferLead:
    def test_public_offer_lead_and_appears_in_admin(self, s, token):
        payload = {
            "full_name": "TEST_Iter4 Lead",
            "phone": "555-000-1234",
            "email": "test_iter4@example.com",
            "location": "argyle",
            "consent": True,
        }
        r = requests.post(f"{API}/offer-leads", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["code"].startswith("VAULT15-")
        assert len(d["code"]) == len("VAULT15-XXXXX")
        # Should appear in admin list
        r2 = s.get(f"{API}/admin/offer-leads", headers={"Authorization": f"Bearer {token}"})
        assert r2.status_code == 200
        found = [l for l in r2.json()["leads"] if l.get("email") == "test_iter4@example.com"]
        assert found, "New lead not visible in admin leads"


class TestPublicAssets:
    @pytest.mark.parametrize("path", [
        "/favicon.ico",
        "/favicon-32.png",
        "/favicon-512.png",
        "/apple-touch-icon.png",
        "/og-share.jpg",
        "/site.webmanifest",
        "/sitemap.xml",
        "/robots.txt",
    ])
    def test_asset_200(self, path):
        r = requests.get(f"{BASE_URL}{path}", allow_redirects=True)
        assert r.status_code == 200, f"{path} returned {r.status_code}"

    def test_robots_disallow_admin(self):
        r = requests.get(f"{BASE_URL}/robots.txt")
        assert "Disallow: /admin" in r.text
        assert "vault.mozeid.com" in r.text

    def test_sitemap_has_all_pages(self):
        r = requests.get(f"{BASE_URL}/sitemap.xml")
        txt = r.text
        assert "vault.mozeid.com/argyle" in txt
        assert "vault.mozeid.com/lantana" in txt
        assert "vault.mozeid.com/</loc>" in txt or "vault.mozeid.com/\"" in txt or "vault.mozeid.com/<" in txt
