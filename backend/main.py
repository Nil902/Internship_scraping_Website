import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

# Import database engine, models, seeder, and routes
from database import engine
import models
from routes import auth, internships, student, admin

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Scraping is opt-in so web workers do not duplicate jobs.
    scheduler_enabled = os.getenv("ENABLE_SCHEDULER") == "true"
    if scheduler_enabled:
        from scheduler import start_scheduler
        start_scheduler()

    yield

    # On shutdown
    if scheduler_enabled:
        from scheduler import shutdown_scheduler
        shutdown_scheduler()



# Initialize the FastAPI app with lifespan
app = FastAPI(title="InternKH API", lifespan=lifespan, docs_url=None if os.getenv("APP_ENV") == "production" else "/docs", redoc_url=None if os.getenv("APP_ENV") == "production" else "/redoc")

# Setup CORS — reads from CORS_ORIGINS env var in production, defaults to dev origins
default_origins = "" if os.getenv("APP_ENV") == "production" else "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
allowed_origins = os.getenv("CORS_ORIGINS", default_origins).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins if o.strip()],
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
        "status": "online"
    }

@app.get("/health/live")
def live():
    return {"status": "ok"}

@app.get("/health/ready")
def ready():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok"}
