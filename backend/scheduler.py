import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
import logging

from scrape_websites import scrape_jobnet

logger = logging.getLogger("internkh.scheduler")
scheduler = AsyncIOScheduler()

def run_automated_scraping():
    """Background task executed on schedule."""
    print("\n⏰ [Automated Scheduler] Starting scheduled scraping job...")
    try:
        scrape_jobnet()
        print("✅ [Automated Scheduler] Scheduled scraping finished successfully.\n")
    except Exception as e:
        print(f"❌ [Automated Scheduler] Scraping error: {e}\n")

def start_scheduler():
    """Starts the background scheduler when FastAPI boots up."""
    # 1. Run once every 6 hours automatically
    scheduler.add_job(
        run_automated_scraping,
        trigger=IntervalTrigger(hours=6),
        id="periodic_scraper",
        name="Scrape Cambodian Job Portals every 6 hours",
        replace_existing=True
    )
    
    # 2. Also run every morning at 3:00 AM (Cambodia Time / UTC+7)
    scheduler.add_job(
        run_automated_scraping,
        trigger=CronTrigger(hour=3, minute=0),
        id="daily_morning_scraper",
        name="Daily morning fresh crawl",
        replace_existing=True
    )

    scheduler.start()
    print("🕒 [Scheduler] Automated background scraping active (Interval: Every 6 hours + Daily at 3:00 AM).")

def shutdown_scheduler():
    """Shuts down scheduler gracefully on server termination."""
    if scheduler.running:
        scheduler.shutdown()
        print("🛑 [Scheduler] Automated scheduler stopped.")
