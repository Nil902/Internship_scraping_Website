import math
from urllib.parse import urlparse
from sqlalchemy.exc import IntegrityError
from datetime import date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, col, func, or_
from pydantic import BaseModel

from database import get_session
from models import InternshipListing, User, utc_now_naive
from routes.admin import get_current_admin

router = APIRouter(prefix="/internships", tags=["Internships"])

# ── Constants ──
PER_PAGE = 12

class ListingCreate(BaseModel):
    title: str
    company: str
    field: Optional[str] = "General"
    location: Optional[str] = None
    duration: Optional[str] = None
    paid: Optional[bool] = None
    stipend: Optional[str] = None
    deadline: Optional[date] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    source: Optional[str] = "manual"
    link: Optional[str] = None

class ListingUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    field: Optional[str] = None
    location: Optional[str] = None
    duration: Optional[str] = None
    paid: Optional[bool] = None
    stipend: Optional[str] = None
    deadline: Optional[date] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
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
    query = select(InternshipListing).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))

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
        groups = {"1–3 Months": range(1, 4), "3–6 Months": range(3, 7), "6+ Months": range(6, 25)}
        if duration in groups:
            query = query.where(or_(*(func.lower(InternshipListing.duration).like(f"{number} month%") for number in groups[duration])))
        else:
            query = query.where(InternshipListing.duration == duration)

    # Filter by paid/stipend
    if paid == "Paid Only":
        query = query.where(InternshipListing.paid == True)
    elif paid == "Unpaid Only":
        query = query.where(InternshipListing.paid == False)

    # Sorting
    if sort == "newest":
        query = query.order_by(InternshipListing.date_added.desc())
    elif sort == "deadline":
        query = query.order_by(InternshipListing.deadline.is_(None), InternshipListing.deadline.asc())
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
            select(InternshipListing.id).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today())).subquery()
        )
    ).one()
    company_count = db.exec(
        select(func.count(func.distinct(InternshipListing.company))).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))
    ).one()
    student_count = db.exec(
        select(func.count()).select_from(
            select(User.id).where(User.role == "student").subquery()
        )
    ).one()

    return {
        "active_internships": active_count,
        "partner_companies": company_count,
        "registered_students": student_count
    }


@router.get("/{listing_id}")
def get_internship_detail(listing_id: int, db: Session = Depends(get_session)):
    listing = db.get(InternshipListing, listing_id)
    if not listing or not listing.is_active or listing.review_status != "approved" or (listing.deadline and listing.deadline < date.today()):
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
        "deadline": listing.deadline.isoformat() if listing.deadline else None,
        "date_added": listing.date_added.isoformat() if listing.date_added else None,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_internship(data: ListingCreate, db: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    if not data.title.strip() or not data.company.strip():
        raise HTTPException(status_code=422, detail="Title and company are required")
    parsed_link = urlparse(data.link or "")
    if parsed_link.scheme not in ("http", "https") or not parsed_link.netloc:
        raise HTTPException(status_code=422, detail="A valid application URL is required")
    if data.deadline and data.deadline < date.today():
        raise HTTPException(status_code=422, detail="Deadline cannot be in the past")
    link = data.link
    new_listing = InternshipListing(
        title=data.title,
        company=data.company,
        field=data.field,
        location=data.location,
        duration=data.duration,
        paid=data.paid,
        stipend=data.stipend,
        deadline=data.deadline,
        description=data.description or None,
        requirements=data.requirements or None,
        source=data.source or "manual",
        link=link,
        is_active=True,
        review_status="approved"
    )
    db.add(new_listing)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A listing with this application URL already exists")
    db.refresh(new_listing)
    return new_listing


@router.delete("/{listing_id}")
def delete_internship(listing_id: int, db: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    listing = db.get(InternshipListing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Internship listing not found")
    listing.is_active = False
    listing.review_status = "archived"
    db.add(listing)
    db.commit()
    return {"message": "Listing archived successfully"}


@router.patch("/{listing_id}")
def update_internship(listing_id: int, data: ListingUpdate, db: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    listing = db.get(InternshipListing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Internship listing not found")
    changes = data.model_dump(exclude_unset=True)
    for field in ("title", "company"):
        if field in changes and (not changes[field] or not changes[field].strip()):
            raise HTTPException(status_code=422, detail=f"{field.capitalize()} is required")
    if "link" in changes:
        parsed_link = urlparse(changes["link"] or "")
        if parsed_link.scheme not in ("http", "https") or not parsed_link.netloc:
            raise HTTPException(status_code=422, detail="A valid application URL is required")
    if changes.get("deadline") and changes["deadline"] < date.today():
        raise HTTPException(status_code=422, detail="Deadline cannot be in the past")
    for field, value in changes.items():
        setattr(listing, field, value)
    listing.date_updated = utc_now_naive()
    db.add(listing)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A listing with this application URL already exists")
    db.refresh(listing)
    return listing
