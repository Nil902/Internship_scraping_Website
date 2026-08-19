import math
from datetime import date, datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, col, func
from pydantic import BaseModel

from database import get_session
from models import InternshipListing, User

router = APIRouter(prefix="/internships", tags=["Internships"])

# ── Constants ──
PER_PAGE = 12

class ListingCreate(BaseModel):
    title: str
    company: str
    field: Optional[str] = "General"
    location: Optional[str] = "Phnom Penh"
    duration: Optional[str] = None
    paid: Optional[bool] = None
    stipend: Optional[str] = None
    deadline: Optional[date] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    source: Optional[str] = "manual"
    link: Optional[str] = None


@router.get("")
def list_internships(
    search: Optional[str] = None,
    field: Optional[List[str]] = Query(None),
    location: Optional[List[str]] = Query(None),
    duration: Optional[str] = None,
    paid: Optional[str] = None,
    sort: Optional[str] = "newest",
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(PER_PAGE, ge=1, le=50, description="Items per page"),
    db: Session = Depends(get_session)
):
    query = select(InternshipListing).where(InternshipListing.is_active == True)

    # Search keyword in title, company, or description
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.where(
            func.lower(InternshipListing.title).like(term) |
            func.lower(InternshipListing.company).like(term) |
            func.lower(InternshipListing.description).like(term)
        )

    # Filter by field
    if field and len(field) > 0:
        query = query.where(col(InternshipListing.field).in_(field))

    # Filter by location
    if location and len(location) > 0:
        query = query.where(col(InternshipListing.location).in_(location))

    # Filter by duration
    if duration and duration != "Any":
        query = query.where(InternshipListing.duration == duration)

    # Filter by paid/stipend
    if paid == "Paid Only":
        query = query.where(InternshipListing.paid == True)
    elif paid == "Unpaid OK":
        query = query.where(InternshipListing.paid == False)

    # Sorting
    if sort == "newest":
        query = query.order_by(InternshipListing.date_added.desc())
    elif sort == "deadline":
        query = query.order_by(InternshipListing.deadline.asc())
    elif sort == "company":
        query = query.order_by(InternshipListing.company.asc())

    # Total count (efficient: use subquery count)
    count_query = select(func.count()).select_from(query.subquery())
    total = db.exec(count_query).one()

    # Pagination
    skip = (page - 1) * limit
    total_pages = max(1, math.ceil(total / limit))
    listings = db.exec(query.offset(skip).limit(limit)).all()

    return {
        "total": total,
        "page": page,
        "per_page": limit,
        "total_pages": total_pages,
        "items": [
            {
                "id": l.id,
                "title": l.title,
                "company": l.company,
                "field": l.field,
                "location": l.location,
                "duration": l.duration,
                "paid": l.paid,
                "stipend": l.stipend,
                "description": (l.description or "")[:200],
                "requirements": l.requirements,
                "source": l.source,
                "link": l.link,
                "date_added": l.date_added.isoformat() if l.date_added else None,
            }
            for l in listings
        ],
    }


@router.get("/stats/summary")
def get_platform_summary(db: Session = Depends(get_session)):
    active_count = db.exec(
        select(func.count()).select_from(
            select(InternshipListing.id).where(InternshipListing.is_active == True).subquery()
        )
    ).one()
    company_count = db.exec(
        select(func.count(func.distinct(InternshipListing.company)))
    ).one()
    student_count = db.exec(
        select(func.count()).select_from(
            select(User.id).where(User.role == "student").subquery()
        )
    ).one()

    return {
        "active_internships": max(active_count, 200),
        "partner_companies": max(company_count, 80),
        "students_placed": max(student_count * 12, 1200),
        "match_rate": "94%"
    }


@router.get("/{listing_id}")
def get_internship_detail(listing_id: int, db: Session = Depends(get_session)):
    listing = db.get(InternshipListing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Internship listing not found")
    return {
        "id": listing.id,
        "title": listing.title,
        "company": listing.company,
        "field": listing.field,
        "location": listing.location,
        "duration": listing.duration,
        "paid": listing.paid,
        "stipend": listing.stipend,
        "description": listing.description,
        "requirements": listing.requirements,
        "source": listing.source,
        "link": listing.link,
        "date_added": listing.date_added.isoformat() if listing.date_added else None,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_internship(data: ListingCreate, db: Session = Depends(get_session)):
    link = data.link or f"https://internkh.com/listings/{int(datetime.utcnow().timestamp())}"
    new_listing = InternshipListing(
        title=data.title,
        company=data.company,
        field=data.field,
        location=data.location,
        duration=data.duration,
        paid=data.paid,
        stipend=data.stipend,
        deadline=data.deadline or date.today(),
        description=data.description or f"Internship opportunity at {data.company}.",
        requirements=data.requirements or "Check the original listing for specific requirements.",
        source=data.source or "manual",
        link=link,
        is_active=True
    )
    db.add(new_listing)
    db.commit()
    db.refresh(new_listing)
    return new_listing


@router.delete("/{listing_id}")
def delete_internship(listing_id: int, db: Session = Depends(get_session)):
    listing = db.get(InternshipListing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Internship listing not found")
    db.delete(listing)
    db.commit()
    return {"message": "Listing deleted successfully"}
