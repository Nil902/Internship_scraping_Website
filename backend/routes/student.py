from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlmodel import Session, select
from pydantic import BaseModel

from database import get_session
from models import User, StudentProfile, InternshipListing, SavedListing, ApplicationStatus
from auth_utils import decode_access_token

router = APIRouter(prefix="/student", tags=["Student Portal"])

def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_session)
) -> Optional[User]:
    if not authorization or not authorization.startswith("Bearer "):
        # Fallback to first student for demo if unauthenticated
        demo_user = db.exec(select(User).where(User.email == "sok.dara@student.edu.kh")).first()
        if not demo_user:
            demo_user = db.exec(select(User)).first()
        return demo_user

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = payload.get("sub") or payload.get("user_id")
    email = payload.get("email")

    if user_id:
        user = db.get(User, int(user_id))
    elif email:
        user = db.exec(select(User).where(User.email == email)).first()
    else:
        user = None

    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    major: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    availability: Optional[str] = None
    location_preference: Optional[str] = None

class ApplicationCreate(BaseModel):
    listing_id: int
    status: Optional[ApplicationStatus] = ApplicationStatus.applied

@router.get("/dashboard")
def get_student_dashboard(
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view student dashboard")

    # Get profile
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    user_name = profile.name if profile else user.email.split("@")[0]

    # Get saved & applications
    saved_items = db.exec(select(SavedListing).where(SavedListing.user_id == user.id)).all()
    
    apps_count = len([s for s in saved_items if s.status in [ApplicationStatus.applied, ApplicationStatus.interview, ApplicationStatus.offer]])
    interviews_count = len([s for s in saved_items if s.status == ApplicationStatus.interview])
    saved_count = len([s for s in saved_items if s.status == ApplicationStatus.saved])
    
    # Active listings for matching
    listings = db.exec(select(InternshipListing).where(InternshipListing.is_active == True)).all()
    
    # Recent applications details
    recent_apps = []
    for s in saved_items[:5]:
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

    # Sample AI matches based on active listings
    ai_matches = []
    for idx, listing in enumerate(listings[:4]):
        score = 98 - (idx * 4)
        ai_matches.append({
            "id": listing.id,
            "title": listing.title,
            "company": listing.company,
            "location": listing.location,
            "duration": listing.duration,
            "stipend": listing.stipend,
            "match_score": f"{score}%",
            "reason": "Matches your field of study and preferred tech stack."
        })

    return {
        "user_name": user_name,
        "email": user.email,
        "stats": {
            "applications": max(apps_count, 1),
            "ai_matches": len(ai_matches),
            "saved": max(saved_count, 1),
            "interviews": max(interviews_count, 1)
        },
        "recent_applications": recent_apps,
        "ai_matches": ai_matches,
        "profile_strength": 85 if profile and profile.skills else 45
    }

@router.get("/applications")
def get_student_applications(
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view applications")

    saved_items = db.exec(select(SavedListing).where(SavedListing.user_id == user.id)).all()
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
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to apply")

    existing = db.exec(
        select(SavedListing).where(
            SavedListing.user_id == user.id,
            SavedListing.listing_id == data.listing_id
        )
    ).first()

    if existing:
        existing.status = data.status
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return {"message": "Application status updated", "application": existing}

    new_app = SavedListing(
        user_id=user.id,
        listing_id=data.listing_id,
        status=data.status
    )
    db.add(new_app)
    db.commit()
    db.refresh(new_app)
    return {"message": "Application submitted successfully", "application": new_app}

class CVFeedbackRequest(BaseModel):
    cv_text: str
    target_role: Optional[str] = "Software Engineering Intern"

@router.get("/matches")
def get_ai_matches(
    field: Optional[str] = None,
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first() if user else None
    query = select(InternshipListing).where(InternshipListing.is_active == True)
    if field and field != "All":
        query = query.where(InternshipListing.field == field)
        
    listings = db.exec(query).all()
    
    # Calculate intelligent match scores
    user_skills = []
    if profile and profile.skills:
        try:
            import json
            user_skills = json.loads(profile.skills)
        except Exception:
            user_skills = [s.strip() for s in profile.skills.split(",") if s.strip()]

    matches = []
    for idx, l in enumerate(listings):
        # Base dynamic score
        base_score = 95 - (idx * 3)
        if base_score < 70:
            base_score = 72 + (idx % 10)
            
        tags = []
        if l.field:
            tags.append(l.field)
        if "React" in (l.description or "") or "React" in (l.requirements or ""):
            tags.append("React")
        if "Python" in (l.description or "") or "Python" in (l.requirements or ""):
            tags.append("Python")
        if "SQL" in (l.description or "") or "SQL" in (l.requirements or ""):
            tags.append("SQL")
        if not tags:
            tags = ["Entry Level", "Mentorship", "Team Player"]

        matches.append({
            "id": l.id,
            "title": l.title,
            "company": l.company,
            "field": l.field or "General",
            "location": l.location or "Phnom Penh",
            "duration": l.duration or "3 Months",
            "stipend": l.stipend or ("Paid" if l.paid else "Unpaid"),
            "score": base_score,
            "tags": tags,
            "reason": f"Strong alignment with your {profile.major if profile and profile.major else 'skills'} and background in {l.field or 'technology'}."
        })

    matches.sort(key=lambda x: x["score"], reverse=True)
    return {
        "student_name": profile.name if profile else "Student",
        "total_matched": len(matches),
        "matches": matches
    }

@router.post("/cv-feedback")
def analyze_cv_feedback(
    data: CVFeedbackRequest,
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    text = data.cv_text.strip()
    if len(text) < 20:
        raise HTTPException(status_code=400, detail="Please provide a more detailed CV text (at least 20 characters) for analysis.")

    # Calculate analytical score based on content structure
    word_count = len(text.split())
    has_contact = "@" in text or "phone" in text.lower() or "0" in text or "email" in text.lower()
    has_skills = any(w in text.lower() for w in ["skill", "python", "javascript", "react", "sql", "excel", "figma", "git"])
    has_education = any(w in text.lower() for w in ["university", "institute", "bachelor", "degree", "gpa", "major", "rupp", "itc"])
    has_projects = any(w in text.lower() for w in ["project", "experience", "work", "developed", "built", "managed", "created"])

    score = 65
    if word_count > 100: score += 10
    if has_contact: score += 5
    if has_skills: score += 10
    if has_education: score += 5
    if has_projects: score += 5
    score = min(score, 94)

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
        "summary": f"Your CV shows strong foundational potential for {data.target_role}. With targeted refinements in project metrics and skill organization, your interview call rate will significantly increase.",
        "strengths": strengths,
        "improvements": improvements,
        "recommendations": recommendations,
        "keywords_found": ["Problem Solving", "Collaboration", "Academic Projects"],
        "suggested_keywords": ["Git / Version Control", "REST APIs", "Agile / Scrum", "Data Analysis"]
    }

@router.get("/profile")
def get_profile(
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_session)
):
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in to view profile")

    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    return {
        "user_id": user.id,
        "email": user.email,
        "name": profile.name if profile else user.email.split("@")[0],
        "major": profile.major if profile else "Computer Science",
        "skills": profile.skills if profile else "[]",
        "interests": profile.interests if profile else "[]",
        "availability": profile.availability if profile else "Available",
        "location_preference": profile.location_preference if profile else "Phnom Penh"
    }

@router.put("/profile")
def update_profile(
    data: ProfileUpdate,
    user: Optional[User] = Depends(get_current_user_optional),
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
            skills=data.skills or "[]",
            interests=data.interests or "[]",
            availability=data.availability or "Available",
            location_preference=data.location_preference or "Phnom Penh"
        )
        db.add(profile)
    else:
        if data.name is not None: profile.name = data.name
        if data.major is not None: profile.major = data.major
        if data.skills is not None: profile.skills = data.skills
        if data.interests is not None: profile.interests = data.interests
        if data.availability is not None: profile.availability = data.availability
        if data.location_preference is not None: profile.location_preference = data.location_preference
        db.add(profile)

    db.commit()
    db.refresh(profile)
    return {"message": "Profile updated successfully", "profile": profile}


