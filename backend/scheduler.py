import threading
from zoneinfo import ZoneInfo
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
import logging

from scrape_websites import scrape_jobnet

logger = logging.getLogger("internkh.scheduler")
scheduler = AsyncIOScheduler()
scrape_lock = threading.Lock()

def _run_scrape():
    try:
        scrape_jobnet()
        logger.info("Scheduled scraping finished")
    except Exception:
        logger.exception("Scraping failed")
    finally:
        scrape_lock.release()

def run_automated_scraping():
    """Background task executed on schedule."""
    if not scrape_lock.acquire(blocking=False):
        logger.info("Skipping scrape because one is already running")
        return False
    _run_scrape()
    return True

def start_manual_scrape():
    if not scrape_lock.acquire(blocking=False):
        return False
    try:
        threading.Thread(target=_run_scrape, daemon=True).start()
    except Exception:
        scrape_lock.release()
        raise
    return True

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
        trigger=CronTrigger(hour=3, minute=0, timezone=ZoneInfo("Asia/Phnom_Penh")),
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
