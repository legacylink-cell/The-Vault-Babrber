from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo
import httpx


# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
MAX_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


# ── Models ────────────────────────────────────────────────────────────────
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


class OfferLeadCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=25)
    email: EmailStr
    location: str = Field(default="argyle", max_length=40)
    consent: bool = True


class OfferLead(OfferLeadCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LoginPayload(BaseModel):
    email: EmailStr
    password: str


class BookingCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    location: str = Field(max_length=40)
    service: str = Field(max_length=60)
    start: str = Field(max_length=40)
    full_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=25)
    email: str = Field(default="", max_length=120)
    barber: str = Field(default="", max_length=60)
    notes: str = Field(default="", max_length=300)


class BookingStatus(BaseModel):
    status: str = Field(max_length=20)


class BookingModePayload(BaseModel):
    mode: str = Field(max_length=10)


class EnquiryCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=25)
    location: str = Field(max_length=40)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=25)
    email: str = Field(default="", max_length=120)
    location: str = Field(max_length=40)
    experience: str = Field(max_length=40)
    licensed: str = Field(max_length=40)
    instagram: str = Field(default="", max_length=80)
    availability: str = Field(max_length=40)
    note: str = Field(default="", max_length=400)


class TrackPayload(BaseModel):
    model_config = ConfigDict(extra="ignore")

    session_id: str = Field(min_length=8, max_length=64)
    type: str = Field(default="pageview", max_length=24)
    path: str = Field(default="/", max_length=200)
    name: str = Field(default="", max_length=60)
    label: str = Field(default="", max_length=80)
    referrer: str = Field(default="", max_length=300)
    device: str = Field(default="desktop", max_length=12)
    host: str = Field(default="", max_length=120)
    source: str = Field(default="", max_length=80)
    duration: int = Field(default=0, ge=0, le=86400)


# Traffic we never count: our own tooling, previews, local dev and bots.
EXCLUDED_HOST_MARKERS = (
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "preview.emergentagent.com",
    "emergentagent.com",
    "e1.app",
    ".local",
)
# Anyone arriving from (or inside) the Emergent tooling is internal, never a customer.
EXCLUDED_REFERRER_MARKERS = (
    "emergent.sh",
    "emergentagent.com",
    "emergent.host",
    "emergent.ai",
    "e1.app",
    "localhost",
    "127.0.0.1",
)
BOT_MARKERS = (
    "bot",
    "crawl",
    "spider",
    "slurp",
    "headless",
    "playwright",
    "puppeteer",
    "phantom",
    "lighthouse",
    "pagespeed",
    "curl",
    "wget",
    "python-requests",
    "axios/",
    "postman",
    "monitor",
    "pingdom",
    "uptime",
)
CONVERSION_EVENTS = {
    "booking_click",
    "call_click",
    "offer_claim",
    "directions_click",
    "enquiry_submit",
    "application_submit",
}
APPLY_LOCATIONS = {"argyle", "lantana", "either"}

# ── In-house booking (plan B while GoHighLevel owns the main funnel) ───────
SHOP_TZ = ZoneInfo("America/Chicago")
OPEN_HOUR = 8
CLOSE_HOUR = 19
SLOT_MINUTES = 30
LEAD_MINUTES = 60
BOOK_AHEAD_DAYS = 30
CHAIRS = {"argyle": 3, "lantana": 3}
# Roster per shop. Keep in sync with BARBERS in src/data/site.js.
BARBERS = {
    "argyle": {
        "joe": "Joe",
        "aj": "AJ",
        "ashley": "Ashley Parker",
        "claire": "Claire Huggins",
        "trae": "Trae",
        "lee": 'Lee "The Fade & Taper King"',
        "jason": "Jason",
    },
    "lantana": {
        "lee": 'Lee "The Fade & Taper King"',
        "jason": "Jason",
        "joseline": "Joseline",
        "lexi": 'Lexi "Styles"',
    },
}
SERVICE_MINUTES = {
    "Men's Cut": 45,
    "Beard Trim": 20,
    "Hot Towel Shave": 30,
    "Eyebrow Trim": 15,
    "Kid's Cut": 30,
    "Shampoo & Style": 30,
    "Women's Cut & Style": 60,
}
BOOKING_STATUSES = ("pending", "confirmed", "cancelled")
BOOKING_MODES = ("auto", "ghl", "direct")
GHL_BOOKING_URLS = (
    "https://thevaultbarberco.com/appointmentbooking-5117-8083",
    "https://thevaultbarberco.com/appointmentbooking-5117-8083-757011",
)
_ghl_health = {"checked_at": None, "ok": True}


async def ghl_reachable() -> bool:
    """Cached reachability probe for the GoHighLevel funnel (5 min TTL)."""
    now = datetime.now(timezone.utc)
    last = _ghl_health["checked_at"]
    if last and (now - last).total_seconds() < 300:
        return _ghl_health["ok"]
    ok = False
    try:
        async with httpx.AsyncClient(timeout=6.0, follow_redirects=True) as client:
            for url in GHL_BOOKING_URLS:
                try:
                    res = await client.get(url)
                except httpx.HTTPError:
                    continue
                if res.status_code < 400:
                    ok = True
                    break
    except Exception:
        ok = False
    _ghl_health.update(checked_at=now, ok=ok)
    return ok


async def booking_mode_state() -> dict:
    row = await db.settings.find_one({"key": "booking_mode"}, {"_id": 0})
    mode = row["mode"] if row and row.get("mode") in BOOKING_MODES else "auto"
    ghl_ok = await ghl_reachable() if mode == "auto" else _ghl_health["ok"]
    effective = mode
    if mode == "auto":
        effective = "ghl" if ghl_ok else "direct"
    return {
        "mode": mode,
        "ghl_ok": ghl_ok,
        "effective": effective,
        "checked_at": _ghl_health["checked_at"].isoformat()
        if _ghl_health["checked_at"]
        else None,
    }


def parse_shop_day(date_str: str) -> datetime:
    try:
        day = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Use a YYYY-MM-DD date.")
    today = datetime.now(SHOP_TZ).date()
    if day < today or day > today + timedelta(days=BOOK_AHEAD_DAYS):
        raise HTTPException(
            status_code=400, detail=f"Pick a date within the next {BOOK_AHEAD_DAYS} days."
        )
    return datetime.combine(day, datetime.min.time(), tzinfo=SHOP_TZ)


def validate_booking_basics(location: str, service: str) -> int:
    if location not in CHAIRS:
        raise HTTPException(status_code=400, detail="Unknown shop.")
    if service not in SERVICE_MINUTES:
        raise HTTPException(status_code=400, detail="Unknown service.")
    return SERVICE_MINUTES[service]


async def taken_intervals(location: str, day_start: datetime) -> list:
    day_end = day_start + timedelta(days=1)
    rows = await db.bookings.find(
        {
            "location": location,
            "status": {"$ne": "cancelled"},
            "start": {"$gte": day_start.astimezone(timezone.utc).isoformat(),
                      "$lt": day_end.astimezone(timezone.utc).isoformat()},
        },
        {"_id": 0, "start": 1, "end": 1, "barber": 1},
    ).to_list(500)
    return [
        (
            datetime.fromisoformat(r["start"]),
            datetime.fromisoformat(r["end"]),
            r.get("barber", ""),
        )
        for r in rows
    ]


async def barber_intervals(barber: str, day_start: datetime) -> list:
    if not barber:
        return []
    day_end = day_start + timedelta(days=1)
    rows = await db.bookings.find(
        {
            "barber": barber,
            "status": {"$ne": "cancelled"},
            "start": {"$gte": day_start.astimezone(timezone.utc).isoformat(),
                      "$lt": day_end.astimezone(timezone.utc).isoformat()},
        },
        {"_id": 0, "start": 1, "end": 1},
    ).to_list(500)
    return [
        (datetime.fromisoformat(r["start"]), datetime.fromisoformat(r["end"]))
        for r in rows
    ]


def slot_is_free(
    start: datetime, minutes: int, taken: list, chairs: int, barber_busy: list = ()
) -> bool:
    end = start + timedelta(minutes=minutes)
    if any(s < end and start < e for s, e in barber_busy):
        return False
    return len([1 for s, e, _ in taken if s < end and start < e]) < chairs


def build_slots(
    day_start: datetime, minutes: int, taken: list, chairs: int, barber_busy: list = ()
) -> list:
    cutoff = datetime.now(timezone.utc) + timedelta(minutes=LEAD_MINUTES)
    slots = []
    cursor = day_start.replace(hour=OPEN_HOUR)
    close = day_start.replace(hour=CLOSE_HOUR)
    while cursor + timedelta(minutes=minutes) <= close:
        utc_start = cursor.astimezone(timezone.utc)
        if utc_start >= cutoff:
            slots.append(
                {
                    "start": utc_start.isoformat(),
                    "label": cursor.strftime("%-I:%M %p"),
                    "available": slot_is_free(
                        utc_start, minutes, taken, chairs, barber_busy
                    ),
                }
            )
        cursor += timedelta(minutes=SLOT_MINUTES)
    return slots



def is_countable(payload: TrackPayload, user_agent: str) -> bool:
    host = (payload.host or "").lower()
    if any(marker in host for marker in EXCLUDED_HOST_MARKERS):
        return False
    ua = (user_agent or "").lower()
    if not ua or any(marker in ua for marker in BOT_MARKERS):
        return False
    if payload.path.startswith("/admin"):
        return False
    ref = (payload.referrer or "").lower()
    if any(marker in ref for marker in EXCLUDED_REFERRER_MARKERS):
        return False
    src = (payload.source or "").lower()
    if any(marker in src for marker in EXCLUDED_REFERRER_MARKERS):
        return False
    return True


SOURCE_ALIASES = {
    "ig": "Instagram",
    "insta": "Instagram",
    "instagram": "Instagram",
    "instagram.com": "Instagram",
    "linkinbio": "Instagram",
    "link-in-bio": "Instagram",
    "tt": "TikTok",
    "tiktok": "TikTok",
    "tiktok.com": "TikTok",
    "fb": "Facebook",
    "facebook": "Facebook",
    "facebook.com": "Facebook",
    "meta": "Facebook",
    "google": "Google",
    "google.com": "Google",
    "gmb": "Google Business Profile",
    "gbp": "Google Business Profile",
    "maps": "Google Maps",
    "google maps": "Google Maps",
    "yelp": "Yelp",
    "nextdoor": "Nextdoor",
    "x": "X / Twitter",
    "twitter": "X / Twitter",
    "t.co": "X / Twitter",
    "sms": "Text message",
    "qr": "QR code",
    "flyer": "Flyer / print",
    "email": "Email",
    "direct": "Direct",
}

PAGE_LABELS = {
    "/": "Home page",
    "/argyle": "Argyle shop page",
    "/lantana": "Lantana / Bartonville shop page",
    "/book": "Book a chair",
    "/careers": "Careers / hiring page",
    "/terms": "Terms of service",
    "/privacy": "Privacy policy",
    "/cookies": "Cookie policy",
}


def normalize_source(label: str) -> str:
    """Merge utm_source values and referrer labels into one name per channel."""
    raw = (label or "").strip()
    if not raw:
        return "Direct"
    alias = SOURCE_ALIASES.get(raw.lower())
    if alias:
        return alias
    return raw if raw[:1].isupper() else raw.title()


def page_label(path: str) -> str:
    clean = (path or "/").split("?")[0].rstrip("/") or "/"
    return PAGE_LABELS.get(clean, clean)


def classify_source(referrer: str, source: str, host: str) -> str:
    if source:
        return normalize_source(source[:40])
    if not referrer:
        return "Direct"
    ref = referrer.lower()
    if host and host.lower() in ref:
        return "Direct"
    for needle, label in (
        ("google", "Google"),
        ("bing", "Bing"),
        ("duckduckgo", "DuckDuckGo"),
        ("yahoo", "Yahoo"),
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
        ("fb.", "Facebook"),
        ("tiktok", "TikTok"),
        ("t.co", "X / Twitter"),
        ("twitter", "X / Twitter"),
        ("yelp", "Yelp"),
        ("nextdoor", "Nextdoor"),
        ("maps", "Google Maps"),
    ):
        if needle in ref:
            return label
    try:
        return ref.split("//")[-1].split("/")[0].replace("www.", "")[:40] or "Referral"
    except Exception:
        return "Referral"


# ── Auth helpers ──────────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
    }
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        header = request.headers.get("Authorization", "")
        if header.startswith("Bearer "):
            token = header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")

    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def check_lockout(identifier: str):
    record = await db.login_attempts.find_one({"identifier": identifier})
    if not record:
        return
    if record.get("count", 0) < MAX_ATTEMPTS:
        return
    last = datetime.fromisoformat(record["last_attempt"])
    if datetime.now(timezone.utc) - last < timedelta(minutes=LOCKOUT_MINUTES):
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed attempts. Try again in {LOCKOUT_MINUTES} minutes.",
        )
    await db.login_attempts.delete_one({"identifier": identifier})


# ── Public routes ─────────────────────────────────────────────────────────
@api_router.get("/")
async def root():
    return {"message": "Hello World"}


@api_router.post("/offer-leads", response_model=OfferLead)
async def create_offer_lead(payload: OfferLeadCreate):
    code = f"VAULT15-{uuid.uuid4().hex[:5].upper()}"
    lead = OfferLead(**payload.model_dump(), code=code)

    doc = lead.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.offer_leads.insert_one(doc)

    return lead


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    return status_checks


# ── Auth routes ───────────────────────────────────────────────────────────
@api_router.post("/auth/login")
async def login(payload: LoginPayload, request: Request, response: Response):
    email = payload.email.lower()
    identifier = f"email:{email}"
    await check_lockout(identifier)

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"count": 1},
                "$set": {"last_attempt": datetime.now(timezone.utc).isoformat()},
            },
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    await db.login_attempts.delete_one({"identifier": identifier})
    token = create_access_token(user["id"], user["email"])
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=43200,
        path="/",
    )
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "role": user.get("role", "admin")},
    }


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api_router.post("/track")
async def track(payload: TrackPayload, request: Request):
    user_agent = request.headers.get("user-agent", "")
    if not is_countable(payload, user_agent):
        return {"ok": True, "counted": False}

    now = datetime.now(timezone.utc)
    doc = {
        "session_id": payload.session_id,
        "type": payload.type,
        "path": payload.path,
        "name": payload.name,
        "label": payload.label,
        "device": payload.device if payload.device in ("mobile", "tablet", "desktop") else "desktop",
        "source": classify_source(payload.referrer, payload.source, payload.host),
        "referrer": payload.referrer,
        "duration": payload.duration,
        "created_at": now.isoformat(),
        "day": now.date().isoformat(),
    }
    await db.site_events.insert_one(doc)
    return {"ok": True, "counted": True}


@api_router.get("/admin/analytics")
async def admin_analytics(days: int = 30, user: dict = Depends(get_current_user)):
    days = max(1, min(days, 365))
    since = datetime.now(timezone.utc) - timedelta(days=days - 1)
    since_day = since.date().isoformat()

    events = await db.site_events.find(
        {"day": {"$gte": since_day}}, {"_id": 0}
    ).to_list(200000)

    # safety net for rows collected before an exclusion rule existed
    def is_internal(e: dict) -> bool:
        blob = f"{e.get('source', '')} {e.get('referrer', '')}".lower()
        return any(m in blob for m in EXCLUDED_REFERRER_MARKERS) or str(
            e.get("path", "")
        ).startswith("/admin")

    internal_sessions = {
        e.get("session_id") for e in events if is_internal(e)
    }
    events = [
        e for e in events if e.get("session_id") not in internal_sessions
    ]

    pageviews = [e for e in events if e.get("type") == "pageview"]
    sessions = {}
    for e in events:
        sid = e.get("session_id")
        s = sessions.setdefault(sid, {"views": 0, "duration": 0, "device": e.get("device"), "source": e.get("source"), "converted": False})
        if e.get("type") == "pageview":
            s["views"] += 1
        if e.get("type") == "session_end":
            s["duration"] = max(s["duration"], e.get("duration", 0))
        if e.get("name") in CONVERSION_EVENTS or e.get("type") in CONVERSION_EVENTS:
            s["converted"] = True

    def tally(key, items):
        counts = {}
        for it in items:
            counts[it.get(key) or "Unknown"] = counts.get(it.get(key) or "Unknown", 0) + 1
        return [{"label": k, "value": v} for k, v in sorted(counts.items(), key=lambda x: -x[1])]

    session_list = list(sessions.values())
    durations = [s["duration"] for s in session_list if s["duration"] > 0]
    single_view = len([s for s in session_list if s["views"] <= 1])
    conversions = [e for e in events if e.get("name") in CONVERSION_EVENTS]

    by_day = {}
    for i in range(days):
        d = (since + timedelta(days=i)).date().isoformat()
        by_day[d] = {"day": d, "visitors": set(), "pageviews": 0, "conversions": 0}
    for e in events:
        bucket = by_day.get(e.get("day"))
        if not bucket:
            continue
        bucket["visitors"].add(e.get("session_id"))
        if e.get("type") == "pageview":
            bucket["pageviews"] += 1
        if e.get("name") in CONVERSION_EVENTS:
            bucket["conversions"] += 1

    timeseries = [
        {
            "day": v["day"],
            "label": v["day"][5:],
            "visitors": len(v["visitors"]),
            "pageviews": v["pageviews"],
            "conversions": v["conversions"],
        }
        for v in by_day.values()
    ]

    leads_total = await db.offer_leads.count_documents({})
    leads_recent = await db.offer_leads.count_documents(
        {"created_at": {"$gte": since.isoformat()}}
    )

    visitors = len(sessions)

    # "Last 24 hours" strip — everything that happened since yesterday.
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    recent_events = [e for e in events if (e.get("created_at") or "") >= cutoff]
    last24 = {
        "visitors": len({e.get("session_id") for e in recent_events}),
        "pageviews": len([e for e in recent_events if e.get("type") == "pageview"]),
        "conversions": len(
            [e for e in recent_events if e.get("name") in CONVERSION_EVENTS]
        ),
        "bookings": await db.bookings.count_documents(
            {"created_at": {"$gte": cutoff}}
        ),
        "enquiries": await db.enquiries.count_documents(
            {"created_at": {"$gte": cutoff}}
        ),
        "leads": await db.offer_leads.count_documents(
            {"created_at": {"$gte": cutoff}}
        ),
        "applications": await db.applications.count_documents(
            {"created_at": {"$gte": cutoff}}
        ),
    }

    return {
        "range_days": days,
        "last24": last24,
        "kpis": {
            "visitors": visitors,
            "pageviews": len(pageviews),
            "views_per_visit": round(len(pageviews) / visitors, 2) if visitors else 0,
            "avg_duration": round(sum(durations) / len(durations)) if durations else 0,
            "bounce_rate": round(single_view / visitors * 100) if visitors else 0,
            "conversions": len(conversions),
            "conversion_rate": round(
                len([s for s in session_list if s["converted"]]) / visitors * 100, 1
            )
            if visitors
            else 0,
            "leads_total": leads_total,
            "leads_in_range": leads_recent,
        },
        "timeseries": timeseries,
        "top_pages": [
            {
                "label": page_label(p["label"]),
                "path": p["label"],
                "value": p["value"],
            }
            for p in tally(
                "path",
                [
                    {"path": (e.get("path") or "/").split("?")[0].rstrip("/") or "/"}
                    for e in pageviews
                ],
            )[:8]
        ],
        "sources": tally(
            "source",
            [{"source": normalize_source(s["source"])} for s in session_list],
        )[:8],
        "devices": tally("device", [{"device": s["device"]} for s in session_list]),
        "actions": tally("label", conversions)[:10],
    }


@api_router.get("/admin/offer-leads")
async def admin_offer_leads(user: dict = Depends(get_current_user)):
    leads = (
        await db.offer_leads.find({}, {"_id": 0})
        .sort("created_at", -1)
        .to_list(500)
    )
    return {"count": len(leads), "leads": leads}


@api_router.delete("/admin/offer-leads/{lead_id}")
async def delete_offer_lead(lead_id: str, user: dict = Depends(get_current_user)):
    result = await db.offer_leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found.")
    return {"deleted": lead_id}


@api_router.get("/booking/availability")
async def booking_availability(location: str, date: str, service: str, barber: str = ""):
    minutes = validate_booking_basics(location, service)
    if barber and barber not in BARBERS[location]:
        raise HTTPException(status_code=400, detail="That barber isn't at this shop.")
    day_start = parse_shop_day(date)
    taken = await taken_intervals(location, day_start)
    busy = await barber_intervals(barber, day_start)
    slots = build_slots(day_start, minutes, taken, CHAIRS[location], busy)
    return {
        "location": location,
        "service": service,
        "barber": barber,
        "date": date,
        "duration": minutes,
        "hours": f"{OPEN_HOUR}:00 - {CLOSE_HOUR}:00",
        "slots": slots,
    }


@api_router.post("/booking")
async def create_booking(payload: BookingCreate):
    minutes = validate_booking_basics(payload.location, payload.service)
    try:
        start = datetime.fromisoformat(payload.start)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid time.")
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    start = start.astimezone(timezone.utc)

    local = start.astimezone(SHOP_TZ)
    if local.minute % SLOT_MINUTES or local.second:
        raise HTTPException(status_code=400, detail="Pick one of the listed times.")
    if local.hour < OPEN_HOUR or (
        local + timedelta(minutes=minutes)
    ) > local.replace(hour=CLOSE_HOUR, minute=0, second=0, microsecond=0):
        raise HTTPException(status_code=400, detail="That time is outside shop hours.")
    if start < datetime.now(timezone.utc) + timedelta(minutes=LEAD_MINUTES):
        raise HTTPException(
            status_code=400, detail="Please pick a time at least an hour out, or call the shop."
        )

    day_start = local.replace(hour=0, minute=0, second=0, microsecond=0)
    taken = await taken_intervals(payload.location, day_start)
    barber = payload.barber.strip()
    if barber and barber not in BARBERS[payload.location]:
        raise HTTPException(status_code=400, detail="That barber isn't at this shop.")
    busy = await barber_intervals(barber, day_start)
    if not slot_is_free(start, minutes, taken, CHAIRS[payload.location], busy):
        detail = (
            f"{BARBERS[payload.location][barber]} just got booked for that time. Pick another slot."
            if barber and any(s < start + timedelta(minutes=minutes) and start < e for s, e in busy)
            else "That slot just filled up. Pick another time."
        )
        raise HTTPException(status_code=409, detail=detail)

    duplicate = await db.bookings.find_one(
        {
            "phone": payload.phone,
            "start": start.isoformat(),
            "status": {"$ne": "cancelled"},
        }
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="You already have that time booked.")

    doc = {
        "id": str(uuid.uuid4()),
        "code": f"VB-{uuid.uuid4().hex[:5].upper()}",
        "location": payload.location,
        "service": payload.service,
        "barber": barber,
        "barber_name": BARBERS[payload.location].get(barber, ""),
        "full_name": payload.full_name.strip(),
        "phone": payload.phone.strip(),
        "email": payload.email.strip(),
        "notes": payload.notes.strip(),
        "duration": minutes,
        "start": start.isoformat(),
        "end": (start + timedelta(minutes=minutes)).isoformat(),
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.bookings.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/booking/mode")
async def get_booking_mode():
    return await booking_mode_state()


@api_router.put("/admin/booking-mode")
async def set_booking_mode(
    payload: BookingModePayload, user: dict = Depends(get_current_user)
):
    if payload.mode not in BOOKING_MODES:
        raise HTTPException(status_code=400, detail="Unknown booking mode.")
    await db.settings.update_one(
        {"key": "booking_mode"},
        {"$set": {"mode": payload.mode, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    if payload.mode == "auto":
        _ghl_health["checked_at"] = None
    return await booking_mode_state()


@api_router.get("/admin/bookings")
async def admin_bookings(user: dict = Depends(get_current_user)):
    rows = (
        await db.bookings.find({}, {"_id": 0}).sort("start", -1).to_list(1000)
    )
    return {"count": len(rows), "bookings": rows}


@api_router.patch("/admin/bookings/{booking_id}")
async def update_booking_status(
    booking_id: str, payload: BookingStatus, user: dict = Depends(get_current_user)
):
    if payload.status not in BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown status.")
    result = await db.bookings.update_one(
        {"id": booking_id}, {"$set": {"status": payload.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found.")
    return {"id": booking_id, "status": payload.status}


@api_router.delete("/admin/bookings/{booking_id}")
async def delete_booking(booking_id: str, user: dict = Depends(get_current_user)):
    result = await db.bookings.delete_one({"id": booking_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found.")
    return {"deleted": booking_id}


@api_router.post("/enquiries")
async def create_enquiry(payload: EnquiryCreate, request: Request):
    if payload.location not in CHAIRS:
        raise HTTPException(status_code=400, detail="Pick one of our two shops.")
    doc = {
        "id": str(uuid.uuid4()),
        "full_name": payload.full_name.strip(),
        "phone": payload.phone.strip(),
        "location": payload.location,
        "status": "new",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.enquiries.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/admin/enquiries")
async def admin_enquiries(user: dict = Depends(get_current_user)):
    rows = (
        await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    )
    return {"count": len(rows), "enquiries": rows}


@api_router.delete("/admin/enquiries/{enquiry_id}")
async def delete_enquiry(enquiry_id: str, user: dict = Depends(get_current_user)):
    result = await db.enquiries.delete_one({"id": enquiry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry not found.")
    return {"deleted": enquiry_id}


@api_router.post("/applications")
async def create_application(payload: ApplicationCreate):
    if payload.location not in APPLY_LOCATIONS:
        raise HTTPException(status_code=400, detail="Pick a shop, or either shop.")
    doc = {
        "id": str(uuid.uuid4()),
        "full_name": payload.full_name.strip(),
        "phone": payload.phone.strip(),
        "email": payload.email.strip(),
        "location": payload.location,
        "experience": payload.experience.strip(),
        "licensed": payload.licensed.strip(),
        "instagram": payload.instagram.strip().lstrip("@"),
        "availability": payload.availability.strip(),
        "note": payload.note.strip(),
        "status": "new",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.applications.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/admin/applications")
async def admin_applications(user: dict = Depends(get_current_user)):
    rows = (
        await db.applications.find({}, {"_id": 0})
        .sort("created_at", -1)
        .to_list(1000)
    )
    return {"count": len(rows), "applications": rows}


@api_router.delete("/admin/applications/{application_id}")
async def delete_application(
    application_id: str, user: dict = Depends(get_current_user)
):
    result = await db.applications.delete_one({"id": application_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Application not found.")
    return {"deleted": application_id}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.site_events.create_index("day")
    await db.site_events.create_index("session_id")
    await db.site_events.create_index([("created_at", -1)])
    await db.bookings.create_index([("location", 1), ("start", 1)])
    await db.bookings.create_index("id", unique=True)

    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_password = os.environ["ADMIN_PASSWORD"]

    # single-admin shop portal: drop any stale admin that is no longer the configured one
    await db.users.delete_many({"role": "admin", "email": {"$ne": admin_email}})

    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "The Vault Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )
        logger.info("Updated admin password for %s", admin_email)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
