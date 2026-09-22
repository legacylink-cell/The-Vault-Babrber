"""Purge synthetic/QA data so the shop portal only ever shows real activity.

Run:  python /app/backend/purge_test_data.py
"""
import asyncio
import os
import re
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).parent / ".env")

TEST_EMAIL_DOMAINS = ("example.com", "example.org", "test.com", "mailinator.com")
TEST_NAME_PATTERN = re.compile(r"\b(test|qa|dummy|sample|bot|playwright|automation)\b", re.I)


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]

    leads = await db.offer_leads.find({}, {"_id": 1, "full_name": 1, "email": 1}).to_list(5000)
    junk = [
        l["_id"]
        for l in leads
        if any(l.get("email", "").lower().endswith(d) for d in TEST_EMAIL_DOMAINS)
        or TEST_NAME_PATTERN.search(l.get("full_name", ""))
        or TEST_NAME_PATTERN.search(l.get("email", ""))
    ]
    if junk:
        await db.offer_leads.delete_many({"_id": {"$in": junk}})

    events = await db.site_events.delete_many({})
    await db.status_checks.delete_many({})

    print(f"removed {len(junk)} test leads, {events.deleted_count} events")
    print(f"remaining leads: {await db.offer_leads.count_documents({})}")


if __name__ == "__main__":
    asyncio.run(main())
