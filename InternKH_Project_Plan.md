# InternKH — AI Internship Matching Platform for Cambodia

## 1. Project Overview

**Problem:** University students and rising seniors in Cambodia struggle to find internships because listings are scattered across Telegram channels, Facebook groups, and general job boards (BongThom, CamHR, JobNet.com.kh, Khmer24) mixed in with full-time jobs, with no way to search, filter, or get personalized recommendations. There is currently no dedicated internship-matching app for Cambodia.

**Solution:** InternKH aggregates **strictly internship opportunities** from multiple Cambodian sources into one searchable platform, uses AI (Gemini) to match students to relevant internships based on their profile, and provides AI-powered CV feedback — solving both the "I can't find internships" problem and the "I don't know if I'm a good candidate" problem.

**Target users:** Rising seniors and university students in Cambodia looking for internships across fields (IT, business, engineering, NGO/social impact, healthcare, etc.).

> [!IMPORTANT]
> **Strict Focus:** InternKH exclusively targets **internships, traineeships, and student practicums**. Full-time professional jobs and senior roles are explicitly filtered out at both the ingestion and database levels.

---

## 2. Goals

- Build a working MVP within 6 weeks
- Aggregate at least 50 real, active **internship** listings
- Deliver AI-powered matching (via Gemini API) that gives students a ranked shortlist with reasoning
- Provide AI CV/resume feedback tailored to entry-level Cambodian internships
- Ship a real tool students can use and provide feedback on

---

## 3. Core Features (MVP Scope)

| # | Feature | Description | Priority |
|---|---------|-------------|----------|
| 1 | Internship aggregator | Collect **internship-only** listings from BongThom, CamHR, JobNet.com.kh, Khmer24, Telegram, and Facebook into PostgreSQL | Must-have |
| 2 | Search & filter | Filter by field, duration, paid/unpaid, location (Phnom Penh vs. provinces) | Must-have |
| 3 | Student profile | Short form: major, skills, interests, availability, location | Must-have |
| 4 | AI matching | Rank internships against student profile with a short "why this fits" explanation using Gemini API | Must-have |
| 5 | AI CV feedback | Student uploads/pastes CV, Gemini gives feedback + can draft a short cover message | Should-have |
| 6 | Save & deadline tracker | Students bookmark listings and get reminders before deadlines | Nice-to-have (stretch) |

---

## 4. Tech Stack & Architecture

| Layer | Tool | Notes |
|-------|------|-------|
| Frontend | React (Vite) | Search, filters, student profile form, CV upload, match dashboard |
| Backend | FastAPI (Python) | Handles auth, `/listings`, `/match`, `/cv-feedback` endpoints; auto-generates Swagger docs |
| Database | PostgreSQL (SQLModel / SQLAlchemy) | Stores listings, student profiles, saved items, user auth |
| Cache | Redis | Handles rate limiting (per-user/IP) and caches AI match/CV feedback responses |
| AI Engine | Gemini API (`gemini-2.5-flash` / `gemini-1.5-pro`) | Called server-side from FastAPI for matching/ranking, CV feedback, and scraper post classification |
| Ingestion Worker | **Scrapy** (Web) + **Telethon** (Telegram API) | Scrapes target job portals & Telegram channels independently; exports straight to PostgreSQL via Scrapy Item Pipelines |
| Scheduling | GitHub Actions (scheduled workflow) or APScheduler | Runs scraper pipelines on a set schedule (e.g. daily) |
| Hosting | Frontend: Vercel/Netlify · Backend: Render/Railway · DB: Supabase Postgres / Render Postgres | Free/low-cost tiers ideal for MVP |

### 4.1 System Architecture Diagram

![System Architecture](file:///Users/nil/Documents/PersonalProject/systemArchitecture.png)

```
User → React frontend → FastAPI backend → PostgreSQL (read/write)
                                        → Redis (cache & rate limiting)
                                        → Gemini API (matching, CV feedback, classification)

[Scrapy Scraper Worker + Telethon] → External sources (BongThom, CamHR, JobNet, Khmer24, Telegram)
                                   → Pipeline filters & writes clean data straight into PostgreSQL
```

**Why decouple the scraper:** Scraping is asynchronous and potentially slow. Running Scrapy independently on a schedule ensures external site delays or blocks never impact live user API responses in FastAPI.

---

## 4.2 Data Sources & Scraping Pipeline

| Source | Method | Risk Level | Notes |
|--------|--------|------------|-------|
| Khmer24, BongThom, JobNet.com.kh, CamHR | **Scrapy** (Python framework) | Low | Scrape public listing pages. Use polite request rates (`DOWNLOAD_DELAY`), rotate headers. |
| Telegram Groups (e.g. Internship Hub Cambodia) | **Telethon** (Official Telegram API) | Low | Uses standard Telegram API keys to read public channel messages. |
| Facebook Groups / Posts | Manual Admin Entry / Admin Form | Medium | Facebook aggressively blocks automated scrapers. Build a simple internal admin paste form for quick manual ingestion. |

---

## 4.3 Internship-Only Filtering Strategy (Strict 4-Layer System)

To guarantee full-time jobs are filtered out, InternKH uses a 4-layer defense:

```
[Target Sites] 
   │
   ├─► Layer 1: Scraper URL Query Filters (?job_type=internship)
   │
   ├─► Layer 2: Scrapy Item Pipeline Keyword Rules (Filter out 'Senior', 'Manager', require 'Intern')
   │
   ├─► Layer 3: Gemini AI Post Classifier (For unstructured Telegram/FB posts -> is_internship = true/false)
   │
   └─► Layer 4: PostgreSQL Database Constraint (WHERE is_internship = TRUE)
```

1. **Layer 1 (URL Filters):** Scrapy start URLs explicitly target "Internship" / "Trainee" category pages on BongThom, JobNet, and CamHR.
2. **Layer 2 (Pipeline Keyword Filter):**
   - **Allowed Keywords:** `intern`, `internship`, `trainee`, `apprentice`, `practicum`, `student`, `fellowship`, `volunteer` (including Khmer terms for internship and practicum).
   - **Exclude Keywords:** `senior`, `manager`, `director`, `head of`, `lead`, `5+ years`.
3. **Layer 3 (Gemini AI Classifier Backstop):** Unstructured text from Telegram or Facebook is sent to Gemini:
   > *"Is this position an internship, trainee program, student practicum, or entry-level student role? Return JSON: `{\"is_internship\": true/false}`."*
4. **Layer 4 (Database Constraint):** FastAPI query layer strictly enforces `WHERE is_internship = TRUE`.

---

## 4.4 Auth, AI RAG Approach, Rate Limiting & Caching

### Access Tiers
- **Public (No Sign-up):** Browse, search, filter listings (`/listings`).
- **Authenticated (Sign-up Required):** AI features (`/match`, `/cv-feedback`) and saving/bookmarking listings.
- Fast, secure JWT authentication managed via `fastapi-users` or FastAPI OAuth2.

### RAG Approach for AI Matching
1. **Retrieve:** FastAPI queries PostgreSQL with student hard filters (field, location, deadline).
2. **Augment:** Pass top matching listings + student profile into the Gemini API prompt.
3. **Generate:** Gemini ranks the candidates and outputs a JSON response with `"why_this_fits"` explanations.

### Rate Limiting & Redis Prompt Caching
- **Per-User Limits:** e.g., 10 AI matches/day, 3 CV feedback requests/day (tracked in Redis).
- **Exact-Match Redis Cache:** SHA-256 hash of `(student_profile + listing_ids)` stored in Redis. Submitting identical requests returns instant cached response with zero Gemini token cost.

---

## 4.5 Privacy & Data Handling for Student Data

To maintain student trust and ensure compliance with security best practices, student data is handled according to strict privacy guidelines:

### 1. Data Encryption & Storage Security
- **Encryption in Transit:** All client-to-backend communication is enforced via TLS 1.3 (HTTPS).
- **Encryption at Rest:** Sensitive student profile fields and uploaded CV text are stored securely in PostgreSQL using database-level encryption / restricted column permissions.
- **Password Security:** User passwords are never stored in plain text; they are hashed using `bcrypt` / `argon2` via `fastapi-users`.

### 2. AI Data Privacy (Gemini API Integration)
- **No Model Training on Student Data:** All API calls to Gemini for AI matching and CV feedback utilize official API parameters with strict data privacy guarantees — ensuring student CV text, profiles, and prompt inputs are **never used to retrain or fine-tune public AI models**.
- **Data Minimization in Prompts:** Before passing CV text to the Gemini API for feedback or matching, identifiable PII (such as full home address, phone numbers, and national ID numbers) is automatically stripped or masked.

### 3. Student Data Ownership & Deletion Rights
- **Right to Erasure (Account Deletion):** Students have full ownership of their data. When a student deletes their account, a cascading delete (`ON DELETE CASCADE`) automatically purges their profile, CV text, saved listings, and matching history from PostgreSQL and Redis caches.
- **No Third-Party Sharing or Selling:** Student profile details, skills, and CVs are strictly private and accessible only by the authenticated student owner. Student data is never sold, shared, or exposed to recruiters/advertisers without explicit, affirmative opt-in consent.

### 4. Public vs. Private Data Boundary
- **Public Data:** Internship job listings, company names, deadlines, and requirements gathered from public job boards.
- **Private Data:** Student identity, email, major, skills, uploaded CVs, AI feedback history, and bookmarked listings.

---

## 5. Data Schema (PostgreSQL / SQLModel)

```python
from datetime import datetime, date
from typing import Optional, List
from sqlmodel import SQLModel, Field, Column, JSON

# 1. User Authentication Table
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    hashed_password: str
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

# 2. Student Profile Table
class StudentProfile(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", unique=True, index=True)
    full_name: str
    major: str
    skills: List[str] = Field(default=[], sa_column=Column(JSON))
    interests: List[str] = Field(default=[], sa_column=Column(JSON))
    availability: str  # e.g., "Summer 2026", "Part-time"
    location_preference: str
    cv_text: Optional[str] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)

# 3. Internship Listing Table
class InternshipListing(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(index=True)
    company: str = Field(index=True)
    field: str = Field(index=True)  # IT, Business, NGO, Engineering, etc.
    location: str = Field(index=True)  # Phnom Penh, Siem Reap, Remote, etc.
    duration: Optional[str] = None  # e.g., "3 months"
    paid: bool = Field(default=False)
    stipend: Optional[str] = None  # e.g., "$150/month" or null
    deadline: Optional[date] = Field(default=None, index=True)
    description: str
    requirements: str
    
    # Source & Application Info
    source: str  # BongThom, CamHR, JobNet, Khmer24, Telegram, Facebook
    link: Optional[str] = Field(default=None, index=True)
    apply_method: str = Field(default="link")  # 'link', 'email', 'telegram'
    contact_info: Optional[str] = None  # HR email address or Telegram handle
    
    # Deduplication & Filtering Flags
    content_hash: str = Field(unique=True, index=True)  # SHA-256 hash to prevent duplicate Telegram/FB posts
    employment_type: str = Field(default="internship")  # internship, trainee, practicum
    is_internship: bool = Field(default=True, index=True)
    is_active: bool = Field(default=True, index=True)
    date_added: datetime = Field(default_factory=datetime.utcnow)

# 4. Saved Listings (Bookmarks) Table
class SavedListing(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    internship_id: int = Field(foreign_key="internshiplisting.id", index=True)
    saved_at: datetime = Field(default_factory=datetime.utcnow)
```

---

## 6. Timeline (6 Weeks)

### Week 1 — Data Collection & Pipeline Setup
- Manually collect 30–50 real internship listings into a spreadsheet to validate schema
- Talk to 3–5 students to gather user requirements
- Initialize Scrapy project & test extraction on BongThom/Khmer24

### Week 2 — FastAPI, PostgreSQL & Scrapy Pipeline
- Set up FastAPI project with SQLModel + PostgreSQL (Supabase/Render Postgres)
- Implement Scrapy item pipeline to validate and save scraped items to PostgreSQL
- Implement Scrapy keyword filter rules & Gemini AI classifier for `is_internship` validation
- Build `/listings` API endpoint and basic React listing cards UI

### Week 3 — Search, Filtering & Telegram Scraper
- Add filter UI in React: field, duration, paid/unpaid, location
- Build Telethon worker for public Telegram internship channels
- Add keyword search in FastAPI

### Week 4 — Student Profile & Gemini AI Matching
- Build Student Profile UI and endpoints
- Build FastAPI `/match` endpoint integrating Gemini API (RAG approach)
- Implement Redis caching & rate-limiting for match endpoints
- Display AI match score + "Why this fits" explanation on React dashboard

### Week 5 — AI CV Feedback & Automated Scheduling
- Build CV upload/paste UI and `/cv-feedback` endpoint using Gemini API
- Set up GitHub Actions scheduled workflow to run Scrapy spiders daily
- Optional: Auto-generate a short cover message draft

### Week 6 — Polish, Testing & Deployment
- Conduct user testing with 5–10 university students
- Refine UI/UX, fix edge-case bugs
- Deploy React frontend to Vercel and FastAPI backend to Render/Railway
- Prepare final demonstration & documentation

---

## 7. Stretch Goals (If Time Allows)
- Telegram Notification Bot (instant alerts for new internships matching student profile)
- Khmer language UI toggle
- Employer portal to submit internship postings directly
- Application deadline reminders & bookmark tracker

---

## 8. Success Metrics
- 100+ active, verified **internship-only** listings aggregated across Cambodia
- High accuracy of Scrapy + Gemini filters (0% full-time/senior job leak into DB)
- Positive qualitative feedback from Cambodian university students on AI matching quality
- Fast response times (< 500ms for search, < 2s for cached AI responses)

---

## 9. Risks & Open Questions
- **Scraping Selectors Changing:** Target site HTML structures update over time — keep Scrapy selectors simple and maintain fallback parsers.
- **Data Freshness:** Automatically archive listings where `deadline < CURRENT_DATE`.
- **Gemini API Usage:** Controlled via Redis rate-limiting and prompt caching.

---

## 10. Next Steps
1. Create `requirements.txt` with FastAPI, SQLModel, Scrapy, Telethon, Redis, and `google-genai` / Gemini SDK.
2. Build the initial PostgreSQL models in SQLModel.
3. Test initial Scrapy spider against BongThom or Khmer24 internship category pages.
