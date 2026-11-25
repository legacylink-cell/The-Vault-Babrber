# Iteration 23: barber applications (careers) + last24 dashboard strip + application_submit conversion
import os
import uuid
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN_EMAIL = "Sebastianandbane@icloud.com"
ADMIN_PASSWORD = "Vault2026!"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"


def _payload(**kw):
    p = {
        "full_name": "TEST_Applicant Jones",
        "phone": "940-555-0100",
        "email": "test_applicant@example.com",
        "location": "argyle",
        "experience": "3-7 years",
        "licensed": "Licensed barber",
        "instagram": "@test_cutsbyjones",
        "availability": "Full-time",
        "note": "TEST_ note",
    }
    p.update(kw)
    return p


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"login failed {r.status_code}")
    s.headers.update({"Authorization": f"Bearer {r.json()['token']}"})
    return s


@pytest.fixture(scope="module")
def created_ids(admin):
    ids = []
    yield ids
    for i in ids:
        admin.delete(f"{BASE_URL}/api/admin/applications/{i}")


@pytest.fixture(scope="module")
def track_sessions():
    sids = []
    yield sids
    if sids:
        db = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))[os.environ.get("DB_NAME", "test_database")]
        db.site_events.delete_many({"session_id": {"$in": sids}})


# Applications CRUD
class TestApplications:
    def test_create_strips_at_and_persists(self, admin, created_ids):
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload())
        assert r.status_code == 200, r.text
        d = r.json()
        created_ids.append(d["id"])
        assert d["instagram"] == "test_cutsbyjones"
        assert d["location"] == "argyle"
        assert "_id" not in d
        lst = admin.get(f"{BASE_URL}/api/admin/applications").json()
        row = next(a for a in lst["applications"] if a["id"] == d["id"])
        assert row["full_name"] == "TEST_Applicant Jones"
        assert row["experience"] == "3-7 years"
        assert lst["count"] == len(lst["applications"])

    @pytest.mark.parametrize("loc", ["lantana", "either"])
    def test_other_locations(self, loc, created_ids):
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload(location=loc, email="", instagram=""))
        assert r.status_code == 200
        created_ids.append(r.json()["id"])
        assert r.json()["location"] == loc

    def test_bad_location(self):
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload(location="dallas"))
        assert r.status_code == 400
        assert "shop" in r.json()["detail"].lower()

    def test_short_name_422(self):
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload(full_name="A"))
        assert r.status_code == 422
        # detail is a list (pydantic) - frontend must handle non-string detail
        assert isinstance(r.json()["detail"], list)

    def test_missing_fields_422(self):
        r = requests.post(f"{BASE_URL}/api/applications", json={"full_name": "TEST_X", "phone": "9405550100"})
        assert r.status_code == 422

    def test_list_requires_auth(self):
        assert requests.get(f"{BASE_URL}/api/admin/applications").status_code == 401

    def test_delete_requires_auth(self):
        assert requests.delete(f"{BASE_URL}/api/admin/applications/x").status_code == 401

    def test_delete_then_404(self, admin):
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload(full_name="TEST_Delete Me"))
        aid = r.json()["id"]
        assert admin.delete(f"{BASE_URL}/api/admin/applications/{aid}").status_code == 200
        ids = [a["id"] for a in admin.get(f"{BASE_URL}/api/admin/applications").json()["applications"]]
        assert aid not in ids
        assert admin.delete(f"{BASE_URL}/api/admin/applications/{aid}").status_code == 404


# Dashboard last24 strip + application_submit conversion
class TestLast24:
    KEYS = ["visitors", "pageviews", "conversions", "bookings", "enquiries", "leads", "applications"]

    def test_last24_shape(self, admin):
        d = admin.get(f"{BASE_URL}/api/admin/analytics?days=7").json()
        assert set(self.KEYS) <= set(d["last24"].keys())
        for k in self.KEYS:
            assert isinstance(d["last24"][k], int)

    def test_last24_applications_increments(self, admin, created_ids):
        before = admin.get(f"{BASE_URL}/api/admin/analytics?days=7").json()["last24"]["applications"]
        r = requests.post(f"{BASE_URL}/api/applications", json=_payload(full_name="TEST_Count Me"))
        created_ids.append(r.json()["id"])
        after = admin.get(f"{BASE_URL}/api/admin/analytics?days=7").json()["last24"]["applications"]
        assert after == before + 1

    def test_application_submit_counts_as_conversion(self, admin, track_sessions):
        before = admin.get(f"{BASE_URL}/api/admin/analytics?days=7").json()
        sid = f"TEST_{uuid.uuid4().hex[:16]}"
        track_sessions.append(sid)
        h = {"User-Agent": UA}
        base = {"session_id": sid, "path": "/careers", "host": "thevaultbarber.co", "referrer": "https://www.google.com/", "device": "mobile"}
        r1 = requests.post(f"{BASE_URL}/api/track", json={**base, "type": "pageview"}, headers=h)
        r2 = requests.post(f"{BASE_URL}/api/track", json={**base, "type": "event", "name": "application_submit", "label": "Application · lantana"}, headers=h)
        assert r1.json()["counted"] and r2.json()["counted"]
        after = admin.get(f"{BASE_URL}/api/admin/analytics?days=7").json()
        assert after["last24"]["conversions"] == before["last24"]["conversions"] + 1
        assert after["last24"]["visitors"] == before["last24"]["visitors"] + 1
        assert after["last24"]["pageviews"] == before["last24"]["pageviews"] + 1
