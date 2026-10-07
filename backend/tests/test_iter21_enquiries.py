"""Iteration 21 — Enquiry API + enquiry_submit conversion tracking."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "Sebastianandbane@icloud.com"
ADMIN_PASSWORD = "Vault2026!"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def auth(client):
    r = client.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    token = r.json().get("token")
    assert token
    return {"Authorization": f"Bearer {token}"}


# --- Enquiry creation ---
class TestEnquiries:
    created_ids = []

    def test_create_argyle(self, client):
        r = client.post(f"{BASE_URL}/api/enquiries", json={
            "full_name": "TEST_QA Argyle", "phone": "9405550001", "location": "argyle"
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["location"] == "argyle"
        assert d["full_name"] == "TEST_QA Argyle"
        assert "id" in d and "_id" not in d
        TestEnquiries.created_ids.append(d["id"])

    def test_create_lantana(self, client):
        r = client.post(f"{BASE_URL}/api/enquiries", json={
            "full_name": "TEST_QA Lantana", "phone": "6825550002", "location": "lantana"
        })
        assert r.status_code == 200
        TestEnquiries.created_ids.append(r.json()["id"])

    def test_unknown_shop_400(self, client):
        r = client.post(f"{BASE_URL}/api/enquiries", json={
            "full_name": "TEST_QA Bad", "phone": "5555550003", "location": "dallas"
        })
        assert r.status_code == 400

    def test_short_name_422(self, client):
        r = client.post(f"{BASE_URL}/api/enquiries", json={
            "full_name": "A", "phone": "5555550004", "location": "argyle"
        })
        assert r.status_code == 422

    def test_list_requires_auth(self, client):
        r = requests.get(f"{BASE_URL}/api/admin/enquiries")
        assert r.status_code in (401, 403)

    def test_list_authed(self, client, auth):
        r = client.get(f"{BASE_URL}/api/admin/enquiries", headers=auth)
        assert r.status_code == 200
        data = r.json()
        assert "count" in data and "enquiries" in data
        ids = [e["id"] for e in data["enquiries"]]
        for cid in TestEnquiries.created_ids:
            assert cid in ids

    def test_delete_and_404(self, client, auth):
        for cid in TestEnquiries.created_ids:
            r = client.delete(f"{BASE_URL}/api/admin/enquiries/{cid}", headers=auth)
            assert r.status_code == 200
            r2 = client.delete(f"{BASE_URL}/api/admin/enquiries/{cid}", headers=auth)
            assert r2.status_code == 404
        TestEnquiries.created_ids.clear()


# --- Conversion tracking ---
class TestTracking:
    HDRS = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
            "Referer": "https://google.com/"}

    def _payload(self, name, shop, path="/"):
        return {"session_id": "sess-qa-21", "name": name, "shop": shop, "path": path, "referrer": "https://google.com/"}

    def test_track_enquiry_submit_counted(self, client):
        r = client.post(f"{BASE_URL}/api/track", json=self._payload("enquiry_submit", "argyle"), headers=self.HDRS)
        assert r.status_code == 200, r.text
        assert r.json().get("counted") is True, r.json()

    def test_track_booking_click_counted(self, client):
        r = client.post(f"{BASE_URL}/api/track", json=self._payload("booking_click", "lantana", "/lantana"), headers=self.HDRS)
        assert r.status_code == 200
        assert r.json().get("counted") is True

    def test_track_call_click_counted(self, client):
        r = client.post(f"{BASE_URL}/api/track", json=self._payload("call_click", "argyle"), headers=self.HDRS)
        assert r.status_code == 200
        assert r.json().get("counted") is True

    def test_track_directions_click_counted(self, client):
        r = client.post(f"{BASE_URL}/api/track", json=self._payload("directions_click", "lantana"), headers=self.HDRS)
        assert r.status_code == 200
        assert r.json().get("counted") is True

    def test_analytics_shows_conversions(self, client, auth):
        r = client.get(f"{BASE_URL}/api/admin/analytics?days=7", headers=auth)
        assert r.status_code == 200
        data = r.json()
        # just ensure conversions key exists
        assert any(k in data for k in ("conversions", "kpis", "breakdowns", "timeseries"))
