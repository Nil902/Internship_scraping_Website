import re
import os
import hmac
import secrets
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response, Header
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional
from database import get_session
from models import User, StudentProfile
from auth_utils import get_password_hash, verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from auth_utils import decode_access_token

SESSION_COOKIE = "__Host-internkh_session" if os.getenv("APP_ENV") == "production" else "internkh_session"
CSRF_COOKIE = "internkh_csrf"
COOKIE_SECURE = os.getenv("APP_ENV") == "production"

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
    user_data.email = user_data.email.strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", user_data.email):
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    if len(user_data.password) < 10 or len(user_data.password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Password must be 10 to 72 bytes long")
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
    db.flush()

    # 4. Create initial student profile if name or university was provided
    profile_name = user_data.name.strip() if user_data.name else user_data.email.split('@')[0]
    profile_university = user_data.university.strip() if user_data.university else None

    student_profile = StudentProfile(
        user_id=new_user.id,
        name=profile_name,
        major="",
        university=profile_university,
        skills="[]",
        interests="[]",
        availability="Available"
    )
    db.add(student_profile)
    db.commit()
    db.refresh(new_user)
    db.refresh(student_profile)

    return {
        "msg": "User registered successfully",
        "user_id": new_user.id,
        "name": student_profile.name,
        "role": new_user.role
    }

@router.post("/login")
def login(response: Response, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_session)):
    statement = select(User).where(User.email == form_data.username.strip().lower())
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
    session_minutes = 12 * 60 if user.role == "admin" else ACCESS_TOKEN_EXPIRE_MINUTES
    csrf_token = secrets.token_urlsafe(32)
    access_token_expire = timedelta(minutes=session_minutes)
    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role or "student",
            "token_version": user.token_version,
            "csrf": csrf_token
        },
        expires_delta=access_token_expire
    )

    cookie_options = {"secure": COOKIE_SECURE, "samesite": "lax", "path": "/", "max_age": session_minutes * 60}
    response.set_cookie(SESSION_COOKIE, access_token, httponly=True, **cookie_options)
    response.set_cookie(CSRF_COOKIE, csrf_token, httponly=False, **cookie_options)

    # The session token is sent only as an HttpOnly cookie.
    return {
        "user": {
            "id": user.id,
            "email": user.email,
            "name": name,
            "role": user.role or "student"
        }
    }

from models import SavedListing, MatchLog

def authenticated_user(request: Request, authorization: Optional[str] = Header(None), db: Session = Depends(get_session)):
    bearer = authorization.split(" ", 1)[1] if authorization and authorization.startswith("Bearer ") else None
    token = bearer or request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    if not bearer and request.method not in ("GET", "HEAD", "OPTIONS"):
        submitted = request.headers.get("x-csrf-token", "")
        cookie_value = request.cookies.get(CSRF_COOKIE, "")
        expected = payload.get("csrf", "")
        if not expected or not hmac.compare_digest(submitted, expected) or not hmac.compare_digest(cookie_value, expected):
            raise HTTPException(status_code=403, detail="Invalid CSRF token")
    try:
        user = db.get(User, int(payload["sub"]))
    except ValueError:
        user = None
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    if payload.get("token_version") != user.token_version:
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again")
    return user

@router.post("/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE)
    payload = decode_access_token(token) if token else None
    if payload:
        expected = payload.get("csrf", "")
        submitted = request.headers.get("x-csrf-token", "")
        cookie_value = request.cookies.get(CSRF_COOKIE, "")
        if not expected or not hmac.compare_digest(submitted, expected) or not hmac.compare_digest(cookie_value, expected):
            raise HTTPException(status_code=403, detail="Invalid CSRF token")
    response.delete_cookie(
        SESSION_COOKIE,
        path="/",
        secure=COOKIE_SECURE,
        httponly=True,
        samesite="lax",
    )
    response.delete_cookie(
        CSRF_COOKIE,
        path="/",
        secure=COOKIE_SECURE,
        httponly=False,
        samesite="lax",
    )
    return {"message": "Signed out"}

@router.get("/me")
def get_current_user_profile(
    user: User = Depends(authenticated_user),
    db: Session = Depends(get_session)
):
    profile = db.exec(select(StudentProfile).where(StudentProfile.user_id == user.id)).first()
    return {
        "id": user.id,
        "email": user.email,
        "name": profile.name if profile else user.email.split("@")[0],
        "role": user.role or "student",
        "is_active": user.is_active
    }

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

@router.post("/change-password")
def change_password(data: PasswordChange, user: User = Depends(authenticated_user), db: Session = Depends(get_session)):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(data.new_password) < 10 or len(data.new_password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="New password must be 10 to 72 bytes long")
    user.hashed_password = get_password_hash(data.new_password)
    user.token_version += 1
    db.add(user)
    db.commit()
    return {"message": "Password updated"}

class AccountDeletion(BaseModel):
    password: str

@router.post("/delete-account")
def delete_account(data: AccountDeletion, user: User = Depends(authenticated_user), db: Session = Depends(get_session)):
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Contact another administrator to remove an admin account")
    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Password is incorrect")
    for model in (SavedListing, MatchLog, StudentProfile):
        for item in db.exec(select(model).where(model.user_id == user.id)).all():
            db.delete(item)
    db.delete(user)
    db.commit()
    return {"message": "Account deleted"}
