import os
from dotenv import load_dotenv
from sqlmodel import create_engine, Session

# Load environment variables from .env file
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///database.db")

# SQLite requires check_same_thread=False; PostgreSQL does not
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

try:
    engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args)
except Exception:
    # Safe fallback to SQLite for local development
    engine = create_engine("sqlite:///database.db", echo=False, connect_args={"check_same_thread": False})

def get_session():
    with Session(engine) as session:
        yield session

