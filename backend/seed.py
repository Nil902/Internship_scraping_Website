"""Create the first administrator from environment variables.

Run once with ADMIN_EMAIL and ADMIN_PASSWORD set. No demo accounts or listings
are created when the API starts.
"""

import os
from sqlmodel import Session, select
from database import engine
from models import User
from auth_utils import get_password_hash


def create_admin():
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("ADMIN_PASSWORD", "")
    if not email or "@" not in email or len(password) < 12 or len(password.encode("utf-8")) > 72:
        raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD (12 to 72 bytes) before creating an admin")
    with Session(engine) as session:
        if session.exec(select(User).where(User.email == email)).first():
            raise SystemExit("This email is already registered")
        session.add(User(email=email, hashed_password=get_password_hash(password), role="admin", is_active=True, is_verified=True))
        session.commit()
    print(f"Administrator created: {email}")


if __name__ == "__main__":
    create_admin()
