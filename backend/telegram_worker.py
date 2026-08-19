import asyncio
from telethon import TelegramClient
from telethon.tl.types import Message
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import engine
from sqlmodel import Session, select
from models import InternshipListing
from cleaner import is_internship_listing, extract_salary, extract_duration, extract_location, extract_field, extract_smart_title_and_company
from datetime import datetime

API_ID = os.getenv("TELEGRAM_API_ID", "12345678")
API_HASH = os.getenv("TELEGRAM_API_HASH", "your_telegram_api_hash")

CHANNELS = ["internshipscambodia", "internshiphub_kh", "cambodiajobs_intern"]

async def scrape_telegram_channels():
    print("📡 Connecting to Telegram...")
    client = TelegramClient("internkh_session", API_ID, API_HASH)
    await client.start()

    for channel in CHANNELS:
        try:
            print(f"🔍 Reading Channel: @{channel}...")
            async for message in client.iter_messages(channel, limit=30):
                if not message.text:
                    continue

                text = message.text

                # Check if it passes the internship filter
                if is_internship_listing(text[:100], text):
                    with Session(engine) as session:
                        link = f"https://t.me/{channel}/{message.id}"
                        existing = session.exec(select(InternshipListing).where(InternshipListing.link == link)).first()
                        if not existing:
                            # Dynamic Extraction from real message
                            smart_title, smart_company = extract_smart_title_and_company(text, channel)
                            extracted_salary = extract_salary(text)
                            extracted_dur = extract_duration(text)
                            extracted_loc = extract_location(text)
                            extracted_fld = extract_field(smart_title, text)

                            # Real message post date
                            post_date = message.date.replace(tzinfo=None) if message.date else datetime.utcnow()

                            new_listing = InternshipListing(
                                title=smart_title[:100],
                                company=smart_company[:100],
                                field=extracted_fld,
                                location=extracted_loc,
                                duration=extracted_dur,
                                paid=True if (extracted_salary and extracted_salary != "Unpaid") else (False if extracted_salary == "Unpaid" else None),
                                stipend=extracted_salary,
                                description=text[:800],
                                requirements="Check the original Telegram post for application instructions and contact details.",
                                source="Telegram",
                                link=link,
                                is_active=True,
                                date_added=post_date,
                                date_updated=post_date
                            )
                            session.add(new_listing)
                            session.commit()
                            print(f"✅ Saved from Telegram: {smart_title} at {smart_company} | Field: {extracted_fld}")
        except Exception as e:
            print(f"Notice: Could not read @{channel} ({e})")

    await client.disconnect()


if __name__ == "__main__":
    asyncio.run(scrape_telegram_channels())
