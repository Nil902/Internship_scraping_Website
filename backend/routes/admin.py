from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, func
from pydantic import BaseModel

from database import get_session
from models import User, StudentProfile, InternshipListing, SavedListing

from routes.auth import authenticated_user

router = APIRouter(prefix="/admin", tags=["Admin Portal"])

def get_current_admin(user: User = Depends(authenticated_user)) -> User:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Administrator privileges required."
        )

    return user

class UserStatusUpdate(BaseModel):
    is_active: bool

class VerificationAction(BaseModel):
    action: str # "approve" or "reject"


@router.get("/stats")
def get_admin_stats(db: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    total_listings = len(db.exec(select(InternshipListing)).all())
    active_listings = len(db.exec(select(InternshipListing).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))).all())
    total_users = len(db.exec(select(User).where(User.role == "student")).all())
    partner_count = len(set(db.exec(select(InternshipListing.company).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))).all()))
    pending_reviews = db.exec(select(func.count()).select_from(InternshipListing).where(InternshipListing.review_status == "pending")).one()

    return {
        "total_internships": total_listings,
        "active_internships": active_listings,
        "total_students": total_users,
        "partner_companies": partner_count,
        "pending_verifications": pending_reviews
    }

@router.get("/internships")
def get_admin_internships(
    search: Optional[str] = None,
    db: Session = Depends(get_session),
    admin: User = Depends(get_current_admin)
):
    query = select(InternshipListing).order_by(InternshipListing.id.desc())
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.where(
            func.lower(InternshipListing.title).like(term) |
            func.lower(InternshipListing.company).like(term)
        )
    return db.exec(query).all()

@router.get("/users")
def get_admin_users(
    search: Optional[str] = None,
    db: Session = Depends(get_session),
    admin: User = Depends(get_current_admin)
):
    query = select(User).order_by(User.id.desc())
    users = db.exec(query).all()
    
    result = []
    for u in users:
        profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == u.id)).first()
        name = profile.name if profile else "User"
        university = profile.university if profile and profile.university else "—"
        
        user_dict = {
            "id": u.id,
            "name": name,
            "email": u.email,
            "role": u.role.capitalize(),
            "university": university,
            "is_active": u.is_active,
            "status": "Active" if u.is_active else "Suspended",
            "created_at": u.created_at.strftime("%Y-%m-%d") if u.created_at else None
        }
        
        if search and search.strip():
            term = search.strip().lower()
            if term not in user_dict["name"].lower() and term not in user_dict["email"].lower():
                continue
                
        result.append(user_dict)

    return result

@router.patch("/users/{user_id}/status")
def toggle_user_status(
    user_id: int,
    data: UserStatusUpdate,
    db: Session = Depends(get_session),
    admin: User = Depends(get_current_admin)
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot suspend your own account")
    
    user.is_active = data.is_active
    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "message": f"User status changed to {'Active' if user.is_active else 'Suspended'}",
        "is_active": user.is_active
    }

@router.get("/verifications")
def get_verifications(admin: User = Depends(get_current_admin), db: Session = Depends(get_session)):
    items = db.exec(select(InternshipListing).where(InternshipListing.review_status == "pending").order_by(InternshipListing.date_added.desc())).all()
    return [{
        "id": item.id, "company": item.company, "title": item.title,
        "type": item.source, "doc": item.link,
        "submitted": item.date_added.strftime("%b %d, %Y") if item.date_added else "Recently",
        "status": "Pending"
    } for item in items]

@router.post("/verifications/{item_id}/action")
def update_verification(item_id: int, data: VerificationAction, admin: User = Depends(get_current_admin), db: Session = Depends(get_session)):
    if data.action not in ("approve", "reject"):
        raise HTTPException(status_code=422, detail="Action must be approve or reject")
    item = db.get(InternshipListing, item_id)
    if not item or item.review_status != "pending":
        raise HTTPException(status_code=404, detail="Pending listing not found")
    if data.action == "approve":
        if not item.company.strip() or item.company == "Company not specified":
            raise HTTPException(status_code=422, detail="Add the verified company name before approving")
        if item.deadline and item.deadline < date.today():
            raise HTTPException(status_code=422, detail="This listing has expired. Update its deadline or reject it")
    item.review_status = "approved" if data.action == "approve" else "rejected"
    item.is_active = data.action == "approve"
    db.add(item)
    db.commit()
    return {"message": "Listing " + item.review_status}

@router.get("/activity")
def get_recent_activity(db: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    listings = db.exec(select(InternshipListing).order_by(InternshipListing.id.desc()).limit(3)).all()
    activities = []
    for l in listings:
        state = "Archived" if l.review_status == "archived" else ("Expired" if l.deadline and l.deadline < date.today() else ("Inactive" if l.review_status == "approved" and not l.is_active else l.review_status.capitalize()))
        activities.append({
            "action": "Listing added for review" if l.review_status == "pending" else "Internship listing updated",
            "user": l.company,
            "time": l.date_added.strftime("%b %d, %H:%M") if l.date_added else "Today",
            "status": state
        })
    return activities

@router.post("/scrapers/run")
def trigger_scrapers_manually(
    admin: User = Depends(get_current_admin)
):
    from scheduler import start_manual_scrape
    if not start_manual_scrape():
        raise HTTPException(status_code=409, detail="A scrape is already running")
    return {"message": "Scraper started. Imported listings will appear in the review queue."}
