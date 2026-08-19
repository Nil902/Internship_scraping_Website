import subprocess
import sys

def run():
    print("🚀 Starting InternKH automated scraping pipeline...\n")
    
    # 1. Run Live Web Scrapers (JobNet, BongThom, etc.)
    print("🕸️ Running Web Scrapers...")
    subprocess.run([sys.executable, "scrape_websites.py"])
    
    # 2. Run Telegram Channels Scraper
    print("\n📡 Running Telegram Scraper...")
    subprocess.run([sys.executable, "telegram_worker.py"])
    
    print("\n🎉 Scraping and filtering complete! All live internships added to the database.")

if __name__ == "__main__":
    run()