"""
InternKH database schema — SQLModel definitions
Pairs with FastAPI + PostgreSQL (SQLite-compatible for early MVP).

Install: pip install sqlmodel psycopg2-binary --break-system-packages
"""

from datetime import date, datetime, timezone
from typing import Optional, List
from enum import Enum

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import UniqueConstraint

def utc_now_naive() -> datetime:
    """UTC timestamp for existing database columns stored without timezone metadata."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class ApplicationStatus(str, Enum):
    saved = "saved"
    applied = "applied"
    interview = "interview"
    rejected = "rejected"
    offer = "offer"


# ---------------------------------------------------------------------------
# Users & Auth
# ---------------------------------------------------------------------------

class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    hashed_password: str
    token_version: int = Field(default=0)
    role: str = Field(default="student") # "student" or "admin"
    is_active: bool = Field(default=True)
    is_verified: bool = Field(default=False)  # e.g. university email verification, future use
    created_at: datetime = Field(default_factory=utc_now_naive)

    profile: Optional["StudentProfile"] = Relationship(back_populates="user")
    saved_listings: List["SavedListing"] = Relationship(back_populates="user")



# ---------------------------------------------------------------------------
# Student Profile (used as input to AI matching)
# ---------------------------------------------------------------------------

class StudentProfile(SQLModel, table=True):
    __tablename__ = "student_profiles"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", unique=True, index=True)

    name: str
    major: str
    university: Optional[str] = None
    skills: str          # comma-separated or JSON-encoded list, e.g. '["Excel","Python"]'
    interests: str        # comma-separated or JSON-encoded list
    availability: str     # e.g. "Summer 2026", "Part-time during semester"
    location_preference: Optional[str] = None
    cv_text: Optional[str] = None          # extracted text, used for CV feedback + caching key
    cv_text_hash: Optional[str] = Field(default=None, index=True)  # sha256 of cv_text, for Redis cache key reuse

    updated_at: datetime = Field(default_factory=utc_now_naive)

    user: Optional[User] = Relationship(back_populates="profile")


# ---------------------------------------------------------------------------
# Internship Listings (populated by the scraper worker)
# ---------------------------------------------------------------------------

class InternshipListing(SQLModel, table=True):
    __tablename__ = "internship_listings"
    __table_args__ = (UniqueConstraint("link", name="uq_listing_link"),)

    id: Optional[int] = Field(default=None, primary_key=True)

    title: str
    company: str
    field: Optional[str] = Field(default=None, index=True)     # IT, Business, Engineering, NGO, Healthcare...
    location: Optional[str] = Field(default=None, index=True)  # Phnom Penh, Siem Reap, Remote...
    duration: Optional[str] = None                              # e.g. "3 months"
    paid: Optional[bool] = None
    stipend: Optional[str] = None
    deadline: Optional[date] = Field(default=None, index=True)

    description: Optional[str] = None
    requirements: Optional[str] = None

    source: str = Field(index=True)   # khmer24, bongthom, jobnet, telegram, manual...
    link: str = Field(index=True)     # unique constraint above — scraper upserts on this
    is_active: bool = Field(default=True, index=True)  # false once expired/removed
    review_status: str = Field(default="approved", index=True)  # pending, approved, rejected, archived

    date_added: datetime = Field(default_factory=utc_now_naive)
    date_updated: datetime = Field(default_factory=utc_now_naive)

    saved_by: List["SavedListing"] = Relationship(back_populates="listing")


# ---------------------------------------------------------------------------
# Saved / Bookmarked Listings (also doubles as application status tracker)
# ---------------------------------------------------------------------------

class SavedListing(SQLModel, table=True):
    __tablename__ = "saved_listings"
    __table_args__ = (UniqueConstraint("user_id", "listing_id", name="uq_user_listing"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    listing_id: int = Field(foreign_key="internship_listings.id", index=True)

    status: ApplicationStatus = Field(default=ApplicationStatus.saved)
    saved_at: datetime = Field(default_factory=utc_now_naive)
    status_updated_at: datetime = Field(default_factory=utc_now_naive)

    user: Optional[User] = Relationship(back_populates="saved_listings")
    listing: Optional[InternshipListing] = Relationship(back_populates="saved_by")


# ---------------------------------------------------------------------------
# AI Match Log (optional — audit trail of what was shown to whom)
# Not required for MVP, but useful for debugging matching quality and for
# building the exact-match Redis cache key alongside a durable record.
# ---------------------------------------------------------------------------

class MatchLog(SQLModel, table=True):
    __tablename__ = "match_logs"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)

    request_hash: str = Field(index=True)   # sha256 of {profile + retrieved listing ids} — same key used in Redis
    listing_ids: str                         # JSON-encoded list of listing ids retrieved before ranking
    ai_response: str                         # JSON-encoded ranked results + reasoning returned to the user

    created_at: datetime = Field(default_factory=utc_now_naive)
