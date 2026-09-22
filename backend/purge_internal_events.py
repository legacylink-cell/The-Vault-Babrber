"""Delete already-collected internal traffic (Emergent tooling, previews, admin) from KPIs.

Keeps genuine customer events. Run: python /app/backend/purge_internal_events.py
"""
import asyncio
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).parent / ".env")

MARKERS = (
    "emergent",
    "e1.app",
    "localhost",
    "127.0.0.1",
)


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    events = await db.site_events.find(
        {}, {"_id": 1, "session_id": 1, "source": 1, "referrer": 1, "path": 1}
    ).to_list(200000)

    bad_sessions = set()
    for e in events:
        blob = f"{e.get('source', '')} {e.get('referrer', '')}".lower()
        if any(m in blob for m in MARKERS) or str(e.get("path", "")).startswith("/admin"):
            bad_sessions.add(e.get("session_id"))

    removed = 0
    if bad_sessions:
        res = await db.site_events.delete_many({"session_id": {"$in": list(bad_sessions)}})
        removed = res.deleted_count

    print(f"internal sessions removed: {len(bad_sessions)} ({removed} events)")
    print(f"events remaining: {await db.site_events.count_documents({})}")


if __name__ == "__main__":
    asyncio.run(main())
