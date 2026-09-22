"""Iteration 16 backend regression tests"""
import os
import time
import uuid
import requests
import pytest

BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
ADMIN_EMAIL = "shop@thevaultbarberco.com"
ADMIN_PW = "VaultChair2026!"


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{BASE}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PW})
    assert r.status_code == 200, r.text
    return r.json()["token"]


def test_login_ok():
    r = requests.post(f"{BASE}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PW})
    assert r.status_code == 200
    j = r.json()
    assert "token" in j and "user" in j


def test_login_bad_pw():
    r = requests.post(f"{BASE}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
    assert r.status_code == 401


def test_auth_me_401_without_bearer():
    r = requests.get(f"{BASE}/api/auth/me")
    assert r.status_code == 401


def test_auth_me_ok(token):
    r = requests.get(f"{BASE}/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == ADMIN_EMAIL


def test_admin_leads_401():
    r = requests.get(f"{BASE}/api/admin/offer-leads")
    assert r.status_code == 401


def test_admin_leads_ok(token):
    r = requests.get(f"{BASE}/api/admin/offer-leads", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    j = r.json()
    assert "count" in j and "leads" in j


def test_admin_analytics_401():
    r = requests.get(f"{BASE}/api/admin/analytics")
    assert r.status_code == 401


def test_admin_analytics_ok(token):
    r = requests.get(f"{BASE}/api/admin/analytics?days=30", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200


def test_offer_lead_create():
    email = f"TEST_iter16_{uuid.uuid4().hex[:6]}@example.com"
    r = requests.post(f"{BASE}/api/offer-leads", json={
        "full_name": "TEST Iter16", "phone": "555-111-2222", "email": email, "shop": "argyle"
    })
    assert r.status_code == 200, r.text
    j = r.json()
    assert j.get("code", "").startswith("VAULT15")


def test_offer_lead_invalid_email():
    r = requests.post(f"{BASE}/api/offer-leads", json={
        "full_name": "X", "phone": "555", "email": "notanemail", "shop": "argyle"
    })
    assert r.status_code == 422


def test_track_bot_excluded():
    r = requests.post(f"{BASE}/api/track", json={
        "session_id": "sess-iter16-01", "type": "pageview", "path": "/", "host": "www.vault.mozeid.com"
    }, headers={"User-Agent": "Googlebot/2.1"})
    assert r.status_code == 200
    assert r.json().get("counted") is False


def test_track_localhost_excluded():
    r = requests.post(f"{BASE}/api/track", json={
        "session_id": "sess-iter16-02", "type": "pageview", "path": "/", "host": "localhost"
    }, headers={"User-Agent": "Mozilla/5.0"})
    assert r.json().get("counted") is False


def test_track_emergent_host_excluded():
    r = requests.post(f"{BASE}/api/track", json={
        "session_id": "sess-iter16-03", "type": "pageview", "path": "/", "host": "foo.emergentagent.com"
    }, headers={"User-Agent": "Mozilla/5.0"})
    assert r.json().get("counted") is False


def test_track_admin_path_excluded():
    r = requests.post(f"{BASE}/api/track", json={
        "session_id": "sess-iter16-04", "type": "pageview", "path": "/admin", "host": "www.vault.mozeid.com"
    }, headers={"User-Agent": "Mozilla/5.0"})
    assert r.json().get("counted") is False


def test_brute_force_lockout():
    # Use unique email to avoid tripping other tests
    email = f"brute_{uuid.uuid4().hex[:6]}@example.com"
    codes = []
    for _ in range(6):
        r = requests.post(f"{BASE}/api/auth/login", json={"email": email, "password": "wrong"})
        codes.append(r.status_code)
    assert 429 in codes, f"Expected 429 in {codes}"


def test_sitemap():
    r = requests.get(f"{BASE}/sitemap.xml")
    assert r.status_code == 200
    body = r.text
    assert "<?xml" in body
    for slug in ["/", "/argyle", "/lantana", "/terms", "/privacy", "/cookies"]:
        assert f"https://www.vault.mozeid.com{slug}" in body, f"missing {slug}"


def test_robots():
    r = requests.get(f"{BASE}/robots.txt")
    assert r.status_code == 200
    assert "Disallow: /admin" in r.text
    assert "vault.mozeid.com/sitemap.xml" in r.text
    assert "Allow: /" in r.text
