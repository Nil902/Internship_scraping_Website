import typing_extensions
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional
from database import get_session
from models import User, StudentProfile
from auth_utils import get_password_hash, verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

# create Router to group all /auth endpoint
router = APIRouter(prefix="/auth", tags=["Authentication"])

# Data expected from user registration
class UserRegister(BaseModel):
    email: str
    password: str
    name: Optional[str] = None
    university: Optional[str] = None

@router.post("/register")
def register_user(user_data: UserRegister, db: Session = Depends(get_session)):
    # 1. Check if user already exists
    statement = select(User).where(User.email == user_data.email)
    existing_user = db.exec(statement).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # 2. Hash password
    hashed_pw = get_password_hash(user_data.password)
    
    # 3. Create new user
    new_user = User(email=user_data.email, hashed_password=hashed_pw, role="student")
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # 4. Create initial student profile if name or university was provided
    profile_name = user_data.name.strip() if user_data.name else user_data.email.split('@')[0]
    profile_major = user_data.university.strip() if user_data.university else "General Student"

    student_profile = StudentProfile(
        user_id=new_user.id,
        name=profile_name,
        major=profile_major,
        skills="[]",
        interests="[]",
        availability="Available"
    )
    db.add(student_profile)
    db.commit()
    db.refresh(student_profile)

    return {
        "msg": "User registered successfully",
        "user_id": new_user.id,
        "name": student_profile.name,
        "role": new_user.role
    }

@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_session)):
    statement = select(User).where(User.email == form_data.username)
    user = db.exec(statement).first()

    # verify user exists and Password matches
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended. Please contact support.",
        )

    # Get student profile name if exists
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    name = profile.name if profile else user.email.split("@")[0]

    # Generate JWT Access Token with user ID, email, and role
    access_token_expire = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role or "student"
        },
        expires_delta=access_token_expire
    )

    # Return the Token and User object
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "name": name,
            "role": user.role or "student"
        }
    }

from auth_utils import decode_access_token
from fastapi import Header

@router.get("/me")
def get_current_user_profile(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_session)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid token")

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    user = db.get(User, int(user_id))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    return {
        "id": user.id,
        "email": user.email,
        "name": profile.name if profile else user.email.split("@")[0],
        "role": user.role or "student",
        "is_active": user.is_active
    }

    