from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, func
from pydantic import BaseModel

from database import get_session
from models import User, StudentProfile, InternshipListing, SavedListing

from auth_utils import decode_access_token
from fastapi import Header

router = APIRouter(prefix="/admin", tags=["Admin Portal"])

def get_current_admin(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_session)
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        # For development ease, fallback to demo admin if none provided
        admin_user = db.exec(select(User).where(User.role == "admin")).first()
        if admin_user:
            return admin_user
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = payload.get("sub")
    role = payload.get("role")
    
    if user_id:
        user = db.get(User, int(user_id))
    else:
        user = None

    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    if user.role != "admin" and role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Administrator privileges required."
        )

    return user

class UserStatusUpdate(BaseModel):
    is_active: bool

class VerificationAction(BaseModel):
    action: str # "approve" or "reject"


# In-memory verifications queue for MVP demo
MOCK_VERIFICATIONS = [
    {
        "id": 1,
        "company": "Khmer Digital Co., Ltd.",
        "type": "Company Verification",
        "doc": "Ministry of Commerce Certificate",
        "submitted": "2 hours ago",
        "status": "Pending"
    },
    {
        "id": 2,
        "company": "ABA Bank Innovation Lab",
        "type": "New Listing Verification",
        "doc": "Fintech Internship Posting",
        "submitted": "5 hours ago",
        "status": "Pending"
    },
    {
        "id": 3,
        "company": "RUPP Tech Club",
        "type": "University Partner",
        "doc": "Student Association MoU",
        "submitted": "1 day ago",
        "status": "Pending"
    }
]

@router.get("/stats")
def get_admin_stats(db: Session = Depends(get_session)):
    total_listings = len(db.exec(select(InternshipListing)).all())
    active_listings = len(db.exec(select(InternshipListing).where(InternshipListing.is_active == True)).all())
    total_users = len(db.exec(select(User)).all())
    partner_count = len(set(db.exec(select(InternshipListing.company)).all()))
    pending_reviews = len([v for v in MOCK_VERIFICATIONS if v["status"] == "Pending"])

    return {
        "total_internships": total_listings,
        "active_internships": active_listings,
        "total_students": max(total_users, 1),
        "partner_companies": max(partner_count, 1),
        "pending_verifications": pending_reviews
    }

@router.get("/internships")
def get_admin_internships(
    search: Optional[str] = None,
    db: Session = Depends(get_session)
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
    db: Session = Depends(get_session)
):
    query = select(User).order_by(User.id.desc())
    users = db.exec(query).all()
    
    result = []
    for u in users:
        profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == u.id)).first()
        name = profile.name if profile else "User"
        university = profile.major if profile else "Student"
        
        user_dict = {
            "id": u.id,
            "name": name,
            "email": u.email,
            "role": "Admin" if "admin" in u.email else "Student",
            "university": university,
            "is_active": u.is_active,
            "status": "Active" if u.is_active else "Suspended",
            "created_at": u.created_at.strftime("%Y-%m-%d") if u.created_at else "2026-08-14"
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
    db: Session = Depends(get_session)
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_active = data.is_active
    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "message": f"User status changed to {'Active' if user.is_active else 'Suspended'}",
        "is_active": user.is_active
    }

@router.get("/verifications")
def get_verifications():
    return MOCK_VERIFICATIONS

@router.post("/verifications/{item_id}/action")
def update_verification(item_id: int, data: VerificationAction):
    for item in MOCK_VERIFICATIONS:
        if item["id"] == item_id:
            item["status"] = "Approved" if data.action == "approve" else "Rejected"
            return {"message": f"Item {data.action}d", "item": item}
    raise HTTPException(status_code=404, detail="Verification item not found")

@router.get("/activity")
def get_recent_activity(db: Session = Depends(get_session)):
    listings = db.exec(select(InternshipListing).order_by(InternshipListing.id.desc()).limit(3)).all()
    users = db.exec(select(User).order_by(User.id.desc()).limit(2)).all()

    activities = []
    for l in listings:
        activities.append({
            "action": "New internship posted",
            "user": l.company,
            "time": l.date_added.strftime("%b %d, %H:%M") if l.date_added else "Today",
            "status": "Active"
        })
    return activities

@router.post("/scrapers/run")
def trigger_scrapers_manually(
    admin: User = Depends(get_current_admin)
):
    from scheduler import run_automated_scraping
    import threading
    thread = threading.Thread(target=run_automated_scraping)
    thread.start()
    return {"message": "Automated scraper triggered successfully in background."}

