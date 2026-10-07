from typing import Optional, List
import json
import re
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlmodel import Session, select
from pydantic import BaseModel

from database import get_session
from models import User, StudentProfile, InternshipListing, SavedListing, ApplicationStatus, utc_now_naive
from routes.auth import authenticated_user

router = APIRouter(prefix="/student", tags=["Student Portal"])

def profile_terms(value):
    if not value:
        return []
    try:
        value = json.loads(value)
    except (ValueError, TypeError):
        value = value.split(",")
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()]

def ranked_matches(profile, listings):
    skills = profile_terms(profile.skills) if profile else []
    interests = profile_terms(profile.interests) if profile else []
    matches = []
    for listing in listings:
        content = " ".join(filter(None, (listing.title, listing.field, listing.description, listing.requirements))).lower()
        matching_skills = [skill for skill in skills if skill.lower() in content]
        matching_interests = [interest for interest in interests if interest.lower() in content]
        field_match = bool(profile and profile.major and listing.field and listing.field.lower() in profile.major.lower())
        location_match = bool(profile and profile.location_preference and listing.location and profile.location_preference.lower() == listing.location.lower())
        score = min(100, min(len(matching_skills), 4) * 15 + min(len(matching_interests), 2) * 10 + (15 if field_match else 0) + (5 if location_match else 0))
        reasons = []
        if matching_skills: reasons.append("Shared skills: " + ", ".join(matching_skills[:3]))
        if matching_interests: reasons.append("Matches your interests")
        if field_match: reasons.append("Relevant to your major")
        if location_match: reasons.append("In your preferred location")
        if not reasons: reasons.append("Explore the role details to assess your fit")
        matches.append({
            "id": listing.id, "title": listing.title, "company": listing.company,
            "field": listing.field or "General", "location": listing.location or "Unspecified",
            "duration": listing.duration or "Unspecified", "stipend": listing.stipend or ("Paid" if listing.paid else "Undisclosed"),
            "score": score, "tags": matching_skills[:3] or [listing.field or "Internship"],
            "reason": ". ".join(reasons) + "."
        })
    return sorted(matches, key=lambda item: item["score"], reverse=True)

def get_current_student(user: User = Depends(authenticated_user)) -> User:
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Student account required")
    return user

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    major: Optional[str] = None
    university: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    availability: Optional[str] = None
    location_preference: Optional[str] = None

class ApplicationCreate(BaseModel):
    listing_id: int
    status: ApplicationStatus = ApplicationStatus.applied

@router.get("/dashboard")
def get_student_dashboard(
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view student dashboard")

    # Get profile
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    user_name = profile.name if profile else user.email.split("@")[0]

    # Get saved & applications
    saved_items = db.exec(select(SavedListing).where(SavedListing.user_id == user.id).order_by(SavedListing.status_updated_at.desc())).all()
    
    apps_count = len([s for s in saved_items if s.status != ApplicationStatus.saved])
    interviews_count = len([s for s in saved_items if s.status == ApplicationStatus.interview])
    saved_count = len([s for s in saved_items if s.status == ApplicationStatus.saved])
    
    # Active listings for matching
    listings = db.exec(select(InternshipListing).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))).all()
    
    # Recent applications details
    recent_apps = []
    for s in (item for item in saved_items if item.status != ApplicationStatus.saved):
        if len(recent_apps) >= 5:
            break
        listing = db.get(InternshipListing, s.listing_id)
        if listing:
            recent_apps.append({
                "id": s.id,
                "listing_id": listing.id,
                "title": listing.title,
                "company": listing.company,
                "status": s.status.value.capitalize() if hasattr(s.status, "value") else str(s.status).capitalize(),
                "applied_at": s.saved_at.strftime("%b %d, %Y") if s.saved_at else "Recently"
            })

    ai_matches = [{**match, "match_score": f"{match['score']}%"} for match in ranked_matches(profile, listings)[:4]]

    return {
        "user_name": user_name,
        "email": user.email,
        "stats": {
            "applications": apps_count,
            "ai_matches": len(ai_matches),
            "saved": saved_count,
            "interviews": interviews_count
        },
        "recent_applications": recent_apps,
        "ai_matches": ai_matches,
        "profile_strength": round(100 * sum(bool(getattr(profile, field, None)) if field not in ("skills", "interests") else bool(profile_terms(getattr(profile, field, None))) for field in ("name", "major", "university", "skills", "interests", "availability", "location_preference")) / 7) if profile else 0
    }

@router.get("/applications")
def get_student_applications(
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view applications")

    saved_items = db.exec(select(SavedListing).where(SavedListing.user_id == user.id).order_by(SavedListing.status_updated_at.desc())).all()
    result = []
    for s in saved_items:
        listing = db.get(InternshipListing, s.listing_id)
        if listing:
            result.append({
                "id": s.id,
                "listing_id": listing.id,
                "title": listing.title,
                "company": listing.company,
                "location": listing.location,
                "duration": listing.duration,
                "stipend": listing.stipend,
                "status": s.status.value if hasattr(s.status, "value") else str(s.status),
                "saved_at": s.saved_at.strftime("%Y-%m-%d") if s.saved_at else None
            })
    return result

@router.post("/applications")
def apply_or_save(
    data: ApplicationCreate,
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to apply")

    listing = db.get(InternshipListing, data.listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Internship listing not found")

    existing = db.exec(
        select(SavedListing).where(
            SavedListing.user_id == user.id,
            SavedListing.listing_id == data.listing_id
        )
    ).first()

    if existing:
        existing.status = data.status
        existing.status_updated_at = utc_now_naive()
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return {"message": "Application status updated", "application": existing}

    if not listing.is_active or listing.review_status != "approved" or (listing.deadline and listing.deadline < date.today()):
        raise HTTPException(status_code=404, detail="Internship listing is no longer available")

    new_app = SavedListing(
        user_id=user.id,
        listing_id=data.listing_id,
        status=data.status
    )
    db.add(new_app)
    db.commit()
    db.refresh(new_app)
    return {"message": "Listing added to your tracker", "application": new_app}

@router.delete("/applications/{listing_id}")
def remove_saved_listing(listing_id: int, user: User = Depends(get_current_student), db: Session = Depends(get_session)):
    item = db.exec(select(SavedListing).where(SavedListing.user_id == user.id, SavedListing.listing_id == listing_id)).first()
    if not item:
        raise HTTPException(status_code=404, detail="Saved listing not found")
    if item.status != ApplicationStatus.saved:
        raise HTTPException(status_code=400, detail="Only bookmarks can be removed")
    db.delete(item)
    db.commit()
    return {"message": "Bookmark removed"}

class CVFeedbackRequest(BaseModel):
    cv_text: str
    target_role: Optional[str] = "Software Engineering Intern"

@router.get("/matches")
def get_ai_matches(
    field: Optional[str] = None,
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first() if user else None
    query = select(InternshipListing).where(InternshipListing.is_active == True).where(InternshipListing.review_status == "approved").where((InternshipListing.deadline == None) | (InternshipListing.deadline >= date.today()))
    if field and field != "All":
        query = query.where(InternshipListing.field == field)
        
    listings = db.exec(query).all()
    
    matches = ranked_matches(profile, listings)
    return {
        "student_name": profile.name if profile else "Student",
        "total_matched": len(matches),
        "matches": matches
    }

@router.post("/cv-feedback")
def analyze_cv_feedback(
    data: CVFeedbackRequest,
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    text = data.cv_text.strip()
    if len(text) < 20:
        raise HTTPException(status_code=400, detail="Please provide a more detailed CV text (at least 20 characters) for analysis.")
    if len(text) > 20000:
        raise HTTPException(status_code=413, detail="CV text must be shorter than 20,000 characters")

    # Calculate analytical score based on content structure
    word_count = len(text.split())
    has_contact = bool(re.search(r"[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?855|0)[\s\-]?[1-9](?:[\s\-]?\d){6,8}", text))
    has_skills = any(w in text.lower() for w in ["skill", "python", "javascript", "react", "sql", "excel", "figma", "git"])
    has_education = any(w in text.lower() for w in ["university", "institute", "bachelor", "degree", "gpa", "major", "rupp", "itc"])
    has_projects = any(w in text.lower() for w in ["project", "experience", "work", "developed", "built", "managed", "created"])

    score = 20 + (15 if word_count >= 100 else min(word_count // 10, 10))
    score += (15 if has_contact else 0) + (20 if has_skills else 0) + (15 if has_education else 0) + (15 if has_projects else 0)
    score = min(score, 100)

    strengths = []
    improvements = []
    recommendations = []

    if has_skills:
        strengths.append("Clear technical and functional skill keywords identified.")
    else:
        improvements.append("Missing dedicated Skills section with specific tool names.")

    if has_education:
        strengths.append("Educational background and university affiliations are properly stated.")
    else:
        improvements.append("Specify your university name, major, and anticipated graduation year.")

    if has_projects:
        strengths.append("Included practical projects or relevant academic assignments.")
    else:
        improvements.append("Add 2-3 personal or coursework projects demonstrating practical hands-on work.")

    if word_count > 120:
        strengths.append("Good depth of detail across experiences.")
    else:
        improvements.append("Expand on your responsibilities using action verbs (e.g., 'Implemented', 'Designed', 'Coordinated').")

    recommendations = [
        "Include quantifiable metrics where possible (e.g. 'Optimized app speed by 25%' or 'Managed 50+ event participants').",
        "Tailor your top 3 listed skills to match the exact requirements of Cambodian employers.",
        "Add links to your GitHub, Figma portfolio, or LinkedIn profile at the top of your CV."
    ]

    return {
        "score": score,
        "summary": f"This checklist reviews the structure of your CV for {data.target_role}. Check the original internship requirements and tailor your examples before applying.",
        "strengths": strengths,
        "improvements": improvements,
        "recommendations": recommendations,
        "keywords_found": [term for term in ("Python", "JavaScript", "React", "SQL", "Excel", "Git", "Figma") if term.lower() in text.lower()],
        "suggested_keywords": [term for term in ("Git", "SQL", "Excel") if term.lower() not in text.lower()]
    }

@router.get("/profile")
def get_profile(
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view profile")

    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    return {
        "user_id": user.id,
        "email": user.email,
        "name": profile.name if profile else user.email.split("@")[0],
        "major": profile.major if profile else "",
        "university": profile.university if profile else "",
        "skills": profile.skills if profile else "[]",
        "interests": profile.interests if profile else "[]",
        "availability": profile.availability if profile else "Available",
        "location_preference": profile.location_preference if profile else ""
    }

@router.put("/profile")
def update_profile(
    data: ProfileUpdate,
    user: Optional[User] = Depends(get_current_student),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to update profile")

    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    if not profile:
        profile = StudentProfile(
            user_id=user.id,
            name=data.name or user.email.split("@")[0],
            major=data.major or "General Student",
            university=data.university,
            skills=data.skills or "[]",
            interests=data.interests or "[]",
            availability=data.availability or "Available",
            location_preference=data.location_preference or "Phnom Penh"
        )
        db.add(profile)
    else:
        if data.name is not None: profile.name = data.name
        if data.major is not None: profile.major = data.major
        if data.university is not None: profile.university = data.university
        if data.skills is not None: profile.skills = data.skills
        if data.interests is not None: profile.interests = data.interests
        if data.availability is not None: profile.availability = data.availability
        if data.location_preference is not None: profile.location_preference = data.location_preference
        db.add(profile)

    db.commit()
    db.refresh(profile)
    return {"message": "Profile updated successfully", "profile": profile}
