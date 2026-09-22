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
CONVERSION_EVENTS = {"booking_click", "call_click", "offer_claim", "directions_click"}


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


def classify_source(referrer: str, source: str, host: str) -> str:
    if source:
        return source[:40]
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
    return {
        "range_days": days,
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
        "top_pages": tally("path", pageviews)[:8],
        "sources": tally("source", [{"source": s["source"]} for s in session_list])[:8],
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
