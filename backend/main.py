import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel

# Import database engine, models, seeder, and routes
from database import engine
import models
from seed import seed_database
from routes import auth, internships, student, admin

from sqlalchemy import text

from scheduler import start_scheduler, shutdown_scheduler

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Create database tables if they do not exist
    SQLModel.metadata.create_all(engine)
    
    # 2. Ensure new columns like 'role' exist in existing tables
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR DEFAULT 'student';"))
            conn.commit()
        except Exception:
            try:
                # SQLite fallback
                conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'student';"))
                conn.commit()
            except Exception:
                pass

    # 3. Seed initial data if tables are empty
    try:
        seed_database()
    except Exception as e:
        print(f"Notice: Seeding skipped ({e})")

    # 4. Start automated background scraper scheduler
    try:
        start_scheduler()
    except Exception as e:
        print(f"Notice: Scheduler start error ({e})")

    yield

    # On shutdown
    try:
        shutdown_scheduler()
    except Exception:
        pass



# Initialize the FastAPI app with lifespan
app = FastAPI(title="InternKH API", lifespan=lifespan)

# Setup CORS — reads from CORS_ORIGINS env var in production, defaults to dev origins
allowed_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Plug in all routers
app.include_router(auth.router)
app.include_router(internships.router)
app.include_router(student.router)
app.include_router(admin.router)

@app.get("/")
def read_root():
    return {
        "message": "Welcome to the InternKH API",
        "docs": "/docs",
        "status": "online"
    }
