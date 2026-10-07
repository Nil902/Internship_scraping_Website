import scrapy
from sqlmodel import Session, select
import sys
import os
import random

# Add parent directory to path so we can import models and database
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import engine
from models import InternshipListing, utc_now_naive
from cleaner import is_internship_listing, generate_content_hash, extract_salary, extract_duration, extract_location, extract_field

USER_AGENTS = [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
]


class CambodiaInternshipSpider(scrapy.Spider):
    name = "internship_spider"

    start_urls = [
        "https://www.bongthom.com/job_list.html?category=internship",
        "https://www.camhr.com/jobs?keyword=intern",
        "https://www.khmer24.com/en/c-jobs?ad_field=internships",
        "https://www.jobnet.com.kh/jobs?kw=internship"
    ]

    custom_settings = {
        'DOWNLOAD_DELAY': 3.5,
        'RANDOMIZE_DOWNLOAD_DELAY': True,
        'CONCURRENT_REQUESTS': 1,
        'CONCURRENT_REQUESTS_PER_DOMAIN': 1,
        'AUTOTHROTTLE_ENABLED': True,
        'AUTOTHROTTLE_START_DELAY': 3.0,
        'AUTOTHROTTLE_MAX_DELAY': 10.0,
        'AUTOTHROTTLE_TARGET_CONCURRENCY': 1.0,
        'DEFAULT_REQUEST_HEADERS': {
            'User-Agent': random.choice(USER_AGENTS),
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9,km;q=0.8',
            'Connection': 'keep-alive',
        },
        'COOKIES_ENABLED': True,
        'ROBOTSTXT_OBEY': True,
    }

    def parse(self, response):
        domain = response.url.split('/')[2].replace('www.', '')
        source_name = "BongThom" if "bongthom" in domain else ("CamHR" if "camhr" in domain else ("JobNet" if "jobnet" in domain else ("Khmer24" if "khmer24" in domain else domain)))

        # Find job card containers across various portals
        jobs_card = response.css(".job-item, .listing-row, tr.job-row, .job-box, .list-item, div[class*='job']")

        for card in jobs_card:
            title = card.css(".job-title::text, h3::text, a.title::text, .title::text, h4::text").get(default="").strip()
            company = card.css(".company-name::text, .employer::text, .company::text, .name::text").get(default="").strip()
            raw_text = " ".join(card.css("*::text").getall()).strip()
            
            if not title or len(title) < 3:
                continue

            link = response.urljoin(card.css("a::attr(href)").get(default=""))

            # 1: Run through 4-Layer Filter
            if not is_internship_listing(title, raw_text):
                continue

            # 2: Extract real fields dynamically
            extracted_salary = extract_salary(raw_text)
            extracted_dur = extract_duration(raw_text)
            extracted_loc = extract_location(raw_text)
            extracted_fld = extract_field(title, raw_text)

            # 3: Save to Database
            with Session(engine) as session:
                existing = session.exec(select(InternshipListing).where(InternshipListing.link == link)).first()
                if not existing:
                    new_item = InternshipListing(
                        title=title[:100],
                        company=company or "Company not specified",
                        field=extracted_fld,
                        location=extracted_loc,
                        duration=extracted_dur,
                        paid=True if (extracted_salary and extracted_salary != "Unpaid") else (False if extracted_salary == "Unpaid" else None),
                        stipend=extracted_salary,
                        description=f"Internship position sourced from {source_name}. View original listing for full role requirements and direct submission.",
                        requirements="See original job posting details.",
                        source=source_name,
                        link=link,
                        is_active=False,
                        review_status="pending",
                        date_added=utc_now_naive(),
                        date_updated=utc_now_naive()
                    )
                    session.add(new_item)
                    session.commit()
                    self.log(f"✅ Saved from {source_name}: {title} (Salary: {extracted_salary or 'Unspecified'})")
