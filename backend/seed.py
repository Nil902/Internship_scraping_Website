from datetime import date, datetime, timedelta
# pyrefly: ignore [missing-import]
from sqlmodel import Session, select
from database import engine
from models import User, StudentProfile, InternshipListing, SavedListing, ApplicationStatus
from auth_utils import get_password_hash

SAMPLE_LISTINGS = [
    {
        "title": "Software Engineering Intern",
        "company": "Acme Tech Solutions",
        "field": "Computer Science",
        "location": "Phnom Penh",
        "duration": "3 Months",
        "paid": True,
        "stipend": "$250 / mo",
        "deadline": date.today() + timedelta(days=25),
        "description": "Join our core engineering team to build web applications using React, Python FastAPI, and PostgreSQL. You will work on real customer-facing features.",
        "requirements": "Basic proficiency in JavaScript/React and Python. Knowledge of REST APIs and Git version control.",
        "source": "manual",
        "link": "https://internkh.com/listings/acme-swe",
        "is_active": True,
    },
    {
        "title": "Frontend Developer Intern",
        "company": "Wing Fintech Bank",
        "field": "Computer Science",
        "location": "Phnom Penh",
        "duration": "3 Months",
        "paid": True,
        "stipend": "$220 / mo",
        "deadline": date.today() + timedelta(days=18),
        "description": "Collaborate with UI/UX designers and senior frontend developers to develop high-performance banking interfaces and mobile web widgets.",
        "requirements": "Experience with React, HTML5/CSS3, Tailwind CSS, and responsive design principles.",
        "source": "manual",
        "link": "https://internkh.com/listings/wing-frontend",
        "is_active": True,
    },
    {
        "title": "UI/UX Design Intern",
        "company": "Creative Studio KH",
        "field": "Design",
        "location": "Remote",
        "duration": "6 Months",
        "paid": True,
        "stipend": "$200 / mo",
        "deadline": date.today() + timedelta(days=30),
        "description": "Assist in creating wireframes, high-fidelity prototypes, user journey maps, and design systems in Figma for regional clients.",
        "requirements": "Figma proficiency, portfolio of student projects or redesign concepts, understanding of user-centered design.",
        "source": "manual",
        "link": "https://internkh.com/listings/creative-studio-design",
        "is_active": True,
    },
    {
        "title": "Data Analyst Intern",
        "company": "ABA Bank",
        "field": "Business",
        "location": "Phnom Penh",
        "duration": "4 Months",
        "paid": True,
        "stipend": "$180 / mo",
        "deadline": date.today() + timedelta(days=14),
        "description": "Work with the Business Intelligence team to analyze customer trends, build automated reporting dashboards, and extract insights.",
        "requirements": "Strong Excel skills, basic SQL knowledge, familiarity with data visualization tools (PowerBI or Tableau) is a plus.",
        "source": "manual",
        "link": "https://internkh.com/listings/aba-data",
        "is_active": True,
    },
    {
        "title": "Marketing & Communications Intern",
        "company": "MediaKH Group",
        "field": "Marketing",
        "location": "Phnom Penh",
        "duration": "2 Months",
        "paid": False,
        "stipend": "Unpaid",
        "deadline": date.today() + timedelta(days=10),
        "description": "Create engaging social media content, write blog posts, assist in organizing university tech events, and track campaign metrics.",
        "requirements": "Strong English & Khmer copywriting skills, active on social media platforms, basic graphic design (Canva/Photoshop).",
        "source": "manual",
        "link": "https://internkh.com/listings/mediakh-marketing",
        "is_active": True,
    },
    {
        "title": "Network & Cloud Engineering Intern",
        "company": "Smart Axiata",
        "field": "Engineering",
        "location": "Phnom Penh",
        "duration": "6 Months",
        "paid": True,
        "stipend": "$200 / mo",
        "deadline": date.today() + timedelta(days=40),
        "description": "Learn hands-on telecommunications infrastructure, server virtualization, Linux administration, and network monitoring tools.",
        "requirements": "Telecommunication or IT student, understanding of TCP/IP, Linux CLI basics, enthusiasm for cloud infrastructure.",
        "source": "manual",
        "link": "https://internkh.com/listings/smart-network",
        "is_active": True,
    },
    {
        "title": "Junior Business Analyst Intern",
        "company": "Chip Mong Group",
        "field": "Business",
        "location": "Phnom Penh",
        "duration": "3 Months",
        "paid": True,
        "stipend": "$160 / mo",
        "deadline": date.today() + timedelta(days=22),
        "description": "Analyze operational workflows, gather software requirements from stakeholders, and document functional specifications.",
        "requirements": "Business Administration or Information Systems student with strong analytical thinking and presentation skills.",
        "source": "manual",
        "link": "https://internkh.com/listings/chip-mong-ba",
        "is_active": True,
    },
]

def seed_database():
    with Session(engine) as session:
        # 1. Seed Default Admin if not exists
        admin_email = "admin@internkh.com"

        existing_admin = session.exec(select(User).where(User.email == admin_email)).first()
        if not existing_admin:
            admin_user = User(
                email=admin_email,
                hashed_password=get_password_hash("admin123"),
                role="admin",
                is_active=True,
                is_verified=True
            )
            session.add(admin_user)
            session.commit()
            print("✅ Seeded admin user: admin@internkh.com (password: admin123)")
        else:
            if existing_admin.role != "admin":
                existing_admin.role = "admin"
                session.add(existing_admin)
                session.commit()

        # 3. Seed Demo Student if not exists
        demo_email = "sok.dara@student.edu.kh"
        existing_student = session.exec(select(User).where(User.email == demo_email)).first()
        if not existing_student:
            student_user = User(
                email=demo_email,
                hashed_password=get_password_hash("password123"),
                role="student",
                is_active=True,
                is_verified=True
            )
            session.add(student_user)
            session.commit()
            session.refresh(student_user)


            profile = StudentProfile(
                user_id=student_user.id,
                name="Sok Dara",
                major="Computer Science, RUPP",
                skills='["React", "JavaScript", "Python", "Tailwind CSS"]',
                interests='["Software Engineering", "AI", "Web Development"]',
                availability="Summer 2026",
                location_preference="Phnom Penh"
            )
            session.add(profile)

            # Add demo applications
            listings = session.exec(select(InternshipListing)).all()
            if len(listings) >= 3:
                session.add(SavedListing(user_id=student_user.id, listing_id=listings[0].id, status=ApplicationStatus.applied))
                session.add(SavedListing(user_id=student_user.id, listing_id=listings[1].id, status=ApplicationStatus.interview))
                session.add(SavedListing(user_id=student_user.id, listing_id=listings[2].id, status=ApplicationStatus.saved))

            session.commit()
            print("✅ Seeded student user: sok.dara@student.edu.kh (password: password123)")

if __name__ == "__main__":
    seed_database()
