"""Backend tests for /api/offer-leads endpoint."""
import os
import re
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://vault-tx-landing.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


class TestOfferLeads:
    def test_health(self, api_client):
        r = api_client.get(f"{API}/")
        assert r.status_code == 200
        assert "message" in r.json()

    def test_create_offer_lead_success(self, api_client):
        payload = {
            "full_name": "TEST User",
            "phone": "+1-555-123-4567",
            "email": "test_offer@example.com",
            "location": "lantana",
            "consent": True,
        }
        r = api_client.post(f"{API}/offer-leads", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data and isinstance(data["id"], str)
        assert "code" in data
        assert re.match(r"^VAULT15-[A-F0-9]{5}$", data["code"]), data["code"]
        assert data["full_name"] == payload["full_name"]
        assert data["email"] == payload["email"]
        assert data["location"] == "lantana"

    def test_create_offer_lead_argyle(self, api_client):
        payload = {
            "full_name": "TEST Argyle",
            "phone": "5551234567",
            "email": "test_argyle@example.com",
            "location": "argyle",
            "consent": True,
        }
        r = api_client.post(f"{API}/offer-leads", json=payload)
        assert r.status_code == 200
        assert r.json()["location"] == "argyle"

    def test_invalid_email_returns_422(self, api_client):
        payload = {
            "full_name": "TEST Bad",
            "phone": "5551234567",
            "email": "not-an-email",
            "location": "argyle",
            "consent": True,
        }
        r = api_client.post(f"{API}/offer-leads", json=payload)
        assert r.status_code == 422

    def test_missing_fields_returns_422(self, api_client):
        r = api_client.post(f"{API}/offer-leads", json={"email": "x@y.com"})
        assert r.status_code == 422

    def test_short_name_returns_422(self, api_client):
        r = api_client.post(f"{API}/offer-leads", json={
            "full_name": "A",
            "phone": "5551234567",
            "email": "a@b.com",
            "location": "argyle",
            "consent": True,
        })
        assert r.status_code == 422
