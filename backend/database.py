import os
from dotenv import load_dotenv
from sqlmodel import create_engine, Session
from sqlalchemy.engine import URL

# Load environment variables from .env file
load_dotenv()

if os.getenv("DATABASE_URL"):
    DATABASE_URL = os.environ["DATABASE_URL"]
elif os.getenv("DB_HOST") and os.getenv("DB_PASSWORD"):
    DATABASE_URL = URL.create(
        "postgresql+psycopg2",
        username=os.getenv("DB_USER", "internkh"),
        password=os.environ["DB_PASSWORD"],
        host=os.environ["DB_HOST"],
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "internkh"),
    )
elif os.getenv("APP_ENV") == "production":
    raise RuntimeError("Set DATABASE_URL or DB_HOST and DB_PASSWORD in production")
else:
    DATABASE_URL = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database.db')}"

# SQLite requires check_same_thread=False; PostgreSQL does not
connect_args = {"check_same_thread": False} if str(DATABASE_URL).startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args, pool_pre_ping=True)

def get_session():
    with Session(engine) as session:
        yield session
