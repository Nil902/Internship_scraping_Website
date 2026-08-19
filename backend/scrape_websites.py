"""
InternKH Web Scraper — Crawls live Cambodian job portals for internship listings.

Supported sources:
  1. JobNet Cambodia (jobnet.com.kh) — server-rendered HTML, multi-page
  2. Telegram channels — handled separately in telegram_worker.py

Note: CamHR, Khmer24, and BongThom render content via JavaScript (SPA).
They cannot be scraped with plain HTTP requests — they would require a
headless browser (Playwright/Selenium). If you need them in the future,
install playwright and add a browser-based scraper function.
"""

import urllib.request
import re
import time
import random
from datetime import datetime, timezone
from bs4 import BeautifulSoup
from sqlmodel import Session, select

from database import engine
from models import InternshipListing
from cleaner import is_internship_listing, extract_field, extract_salary, extract_duration, extract_location

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9,km;q=0.8'
}


def _polite_delay():
    """Random delay between requests to be respectful to servers."""
    time.sleep(random.uniform(1.5, 3.0))


def _extract_company_from_slug(slug: str) -> str:
    """Extracts a best-guess company name from a JobNet URL slug."""
    # Common known companies mapped from slug fragments
    known = {
        "vattanac bank": "Vattanac Bank",
        "mangrove studio": "Mangrove Studio",
        "makro cambodia": "Makro Cambodia",
        "dfi lucky": "DFI Lucky",
        "smart axiata": "Smart Axiata",
        "credit bureau cambodia": "Credit Bureau Cambodia (CBC)",
        "aprati foods": "Aprati Foods Cambodia",
        "ppc bank": "PPCBank",
        "mengly j quach": "Mengly J. Quach Education",
        "naki suites": "Naki Suites",
        "bumblebee": "Bumblebee Montessori",
        "phillip bank": "Phillip Bank",
        "wing bank": "Wing Bank",
        "acleda": "ACLEDA Bank",
        "aba bank": "ABA Bank",
        "phnom penh media": "Phnom Penh Media",
        "kb daehan": "KB Daehan Specialized Bank",
    }
    slug_lower = slug.lower()
    for fragment, company in known.items():
        if fragment in slug_lower:
            return company

    # Fallback: last 2-3 words of the slug are usually the company
    words = slug.split()
    if len(words) >= 4:
        return " ".join(words[-2:]).title()
    return "JobNet Partner"


def scrape_jobnet():
    """Scrapes internship listings from JobNet Cambodia (multiple search keywords)."""
    print("🕸️  [JobNet] Crawling jobnet.com.kh for internships...")

    search_keywords = ["intern", "internship", "trainee"]
    all_saved = 0

    for keyword in search_keywords:
        url = f"https://www.jobnet.com.kh/jobs-in-cambodia?kw={keyword}"
        print(f"   🔎 Searching JobNet for '{keyword}'...")

        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=15) as resp:
                html = resp.read().decode('utf-8', errors='ignore')

            soup = BeautifulSoup(html, 'html.parser')
            links = soup.find_all('a', href=re.compile(r'^/job/([a-zA-Z0-9-]+)/(\d+)'))

            seen_links = set()
            saved_count = 0

            with Session(engine) as session:
                for a in links:
                    href = a.get('href')
                    if href in seen_links:
                        continue
                    seen_links.add(href)

                    full_link = f"https://www.jobnet.com.kh{href}"
                    raw_text = a.get_text(' ', strip=True)

                    match = re.match(r'^/job/([a-zA-Z0-9-]+)/(\d+)', href)
                    if not match:
                        continue

                    slug = match.group(1)
                    slug_clean = slug.replace('-', ' ')

                    # Filter: must be internship related
                    if not is_internship_listing(slug_clean, raw_text):
                        continue

                    # Already in DB?
                    existing = session.exec(
                        select(InternshipListing).where(InternshipListing.link == full_link)
                    ).first()
                    if existing:
                        continue

                    # Extract metadata
                    company_name = _extract_company_from_slug(slug_clean)
                    job_title = re.sub(r'(Org_JT.*|JD_.*)', '', raw_text).strip() or slug_clean.title()
                    if not job_title or len(job_title) < 4:
                        job_title = slug_clean.title()

                    field = extract_field(job_title, slug_clean)
                    salary = extract_salary(raw_text)
                    duration = extract_duration(raw_text)
                    location = extract_location(raw_text) or "Phnom Penh"
                    now = datetime.now(timezone.utc).replace(tzinfo=None)

                    new_item = InternshipListing(
                        title=job_title[:100],
                        company=company_name[:100],
                        field=field,
                        location=location,
                        duration=duration,
                        paid=True if (salary and salary != "Unpaid") else (False if salary == "Unpaid" else None),
                        stipend=salary,
                        description=f"Live internship posting from JobNet Cambodia: {job_title} at {company_name}. Apply on the original JobNet listing page.",
                        requirements="Check the original JobNet listing for specific requirements.",
                        source="JobNet",
                        link=full_link,
                        is_active=True,
                        date_added=now,
                        date_updated=now,
                    )
                    session.add(new_item)
                    saved_count += 1

                session.commit()

            all_saved += saved_count
            print(f"   ✅ '{keyword}': {saved_count} new listings added")

        except Exception as e:
            print(f"   ⚠️  JobNet '{keyword}' error: {e}")

        _polite_delay()

    print(f"🎉 [JobNet] Done — {all_saved} total new internships added.\n")
    return all_saved


def run_all_scrapers():
    """Main entry point: runs all available web scrapers."""
    print("=" * 60)
    print("🚀 InternKH Automated Web Scraping Pipeline")
    print("=" * 60)
    print()

    total = 0
    total += scrape_jobnet()

    # ── Future scrapers ──
    # CamHR, Khmer24, and BongThom are JavaScript SPAs.
    # To scrape them, install `playwright` and add browser-based functions:
    #   pip install playwright && playwright install chromium
    # Then use: async with async_playwright() as p: browser = await p.chromium.launch()

    print("=" * 60)
    print(f"🏁 Pipeline complete — {total} new listings scraped from web portals.")
    print("   (Telegram scraping runs separately via telegram_worker.py)")
    print("=" * 60)


if __name__ == "__main__":
    run_all_scrapers()
