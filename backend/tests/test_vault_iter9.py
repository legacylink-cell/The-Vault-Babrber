"""Iteration 9 regression: admin auth, offer leads endpoints, and static asset availability."""
import os
import re
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "shop@thevaultbarberco.com"
ADMIN_PASSWORD = "VaultChair2026!"


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json().get("token") or r.json().get("access_token")


# --- Admin auth ---
class TestAdminAuth:
    def test_login_success(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("token") or body.get("access_token")

    def test_login_wrong_password(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong-pw-test"}, timeout=15)
        assert r.status_code in (401, 403)


# --- Offer leads ---
class TestOfferLeads:
    def test_offer_leads_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/admin/offer-leads", timeout=15)
        assert r.status_code == 401

    def test_offer_leads_authenticated(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/admin/offer-leads", headers={"Authorization": f"Bearer {admin_token}"}, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert isinstance(body, list) or isinstance(body.get("leads"), list)

    def test_post_offer_lead_valid(self):
        r = requests.post(f"{BASE_URL}/api/offer-leads", json={
            "full_name": "TEST_User", "email": "test_iter9@example.com", "phone": "9404072288", "location": "Argyle"
        }, timeout=15)
        assert r.status_code in (200, 201), r.text
        body = r.json()
        code = body.get("code") or body.get("promo_code") or body.get("offerCode")
        assert code and re.match(r"^VAULT15-", code), f"bad code: {body}"

    def test_post_offer_lead_invalid_email(self):
        r = requests.post(f"{BASE_URL}/api/offer-leads", json={
            "full_name": "TEST_User", "email": "not-an-email", "phone": "9404072288", "location": "Argyle"
        }, timeout=15)
        assert r.status_code == 422


# --- Static assets ---
STATIC_ASSETS = [
    "/logo-112.webp", "/logo-224.webp", "/logo-112.png", "/logo-224.png",
    "/fonts/barlowcondensed-700.woff2", "/fonts/barlowcondensed-800.woff2",
    "/fonts/cinzel-400.woff2", "/fonts/plusjakartasans-400.woff2",
    "/hero-640.webp", "/hero-1280.webp",
]


@pytest.mark.parametrize("path", STATIC_ASSETS)
def test_static_asset_200(path):
    r = requests.get(f"{BASE_URL}{path}", timeout=15)
    assert r.status_code == 200, f"{path} -> {r.status_code}"
    # None (other than JS bundle) should exceed 120KB
    size = len(r.content)
    assert size < 120_000, f"{path} too large: {size} bytes"
