"""Core API flow tests. Run with: python -m unittest discover -s tests"""

import os
import unittest
from datetime import date, timedelta
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, Session, create_engine, select

os.environ["SECRET_KEY"] = "test-only-secret-key-at-least-32-bytes-long"

from main import app
from database import get_session
from models import User, InternshipListing
from auth_utils import get_password_hash


class APITest(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        SQLModel.metadata.create_all(self.engine)
        def session_override():
            with Session(self.engine) as session:
                yield session
        app.dependency_overrides[get_session] = session_override
        self.client = TestClient(app)
        with Session(self.engine) as db:
            db.add(User(email="admin@example.com", hashed_password=get_password_hash("admin-password-123"), role="admin"))
            db.commit()

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    def login(self, email, password):
        response = self.client.post("/auth/login", data={"username": email, "password": password})
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": "Bearer " + self.client.cookies["internkh_session"]}

    def test_permissions_and_listing_review(self):
        self.assertEqual(self.client.get("/admin/users").status_code, 401)
        self.assertEqual(self.client.get("/student/dashboard").status_code, 401)
        self.assertEqual(self.client.post("/internships", json={"title": "Design Intern", "company": "Studio"}).status_code, 401)
        self.assertEqual(self.client.post("/auth/register", json={"email": "student@example.com", "password": "secure-password-123"}).status_code, 200)
        student = self.login("student@example.com", "secure-password-123")
        self.assertEqual(self.client.get("/admin/users", headers=student).status_code, 403)
        self.assertEqual(self.client.post("/internships", json={"title": "Design Intern", "company": "Studio"}, headers=student).status_code, 403)
        admin = self.login("admin@example.com", "admin-password-123")
        listing = self.client.post("/internships", json={"title": "Design Intern", "company": "Studio", "link": "https://example.com/intern"}, headers=admin)
        self.assertEqual(listing.status_code, 201, listing.text)
        listing_id = listing.json()["id"]
        self.assertEqual(self.client.post("/internships", json={"title": "Another Intern", "company": "Studio", "link": "https://example.com/intern"}, headers=admin).status_code, 409)
        summary = self.client.get("/internships/stats/summary").json()
        self.assertEqual(summary["active_internships"], 1)
        self.assertEqual(summary["registered_students"], 1)
        self.assertEqual(self.client.post("/student/applications", json={"listing_id": listing_id, "status": "saved"}, headers=student).status_code, 200)
        self.assertEqual(self.client.get("/student/dashboard", headers=student).json()["stats"]["saved"], 1)
        self.assertEqual(self.client.delete(f"/student/applications/{listing_id}", headers=student).status_code, 200)
        with Session(self.engine) as db:
            db.add(InternshipListing(title="Pending Intern", company="Another Studio", source="JobNet", link="https://example.com/pending", is_active=False, review_status="pending", deadline=date.today() + timedelta(days=10)))
            db.commit()
        self.assertEqual(self.client.get("/internships").json()["total"], 1)
        queue = self.client.get("/admin/verifications", headers=admin).json()
        self.assertEqual(len(queue), 1)
        self.assertEqual(self.client.post(f"/admin/verifications/{queue[0]['id']}/action", json={"action": "approve"}, headers=admin).status_code, 200)
        self.assertEqual(self.client.get("/internships").json()["total"], 2)

    def test_matches_use_profile_content(self):
        self.client.post("/auth/register", json={"email": "student@example.com", "password": "secure-password-123"})
        student = self.login("student@example.com", "secure-password-123")
        admin = self.login("admin@example.com", "admin-password-123")
        self.client.put("/student/profile", headers=student, json={"major": "Design", "skills": "Figma, Research", "interests": "Product Design", "location_preference": "Remote"})
        self.client.post("/internships", headers=admin, json={"title": "Design Intern", "company": "Studio", "field": "Design", "location": "Remote", "description": "Use Figma for Product Design research", "link": "https://example.com/design"})
        self.client.post("/internships", headers=admin, json={"title": "Operations Intern", "company": "Office", "field": "Business", "location": "Phnom Penh", "link": "https://example.com/operations"})
        matches = self.client.get("/student/matches", headers=student).json()["matches"]
        self.assertEqual(matches[0]["title"], "Design Intern")
        self.assertGreater(matches[0]["score"], matches[1]["score"])
        self.assertIn("Figma", matches[0]["reason"])

    def test_review_and_deadline_gate_new_tracking(self):
        self.client.post("/auth/register", json={"email": "student@example.com", "password": "secure-password-123", "university": "Royal University of Phnom Penh"})
        student = self.login("student@example.com", "secure-password-123")
        admin = self.login("admin@example.com", "admin-password-123")
        users = self.client.get("/admin/users", headers=admin).json()
        self.assertEqual(next(user for user in users if user["email"] == "student@example.com")["university"], "Royal University of Phnom Penh")
        with Session(self.engine) as db:
            pending = InternshipListing(title="Design Intern", company="Company not specified", source="JobNet", link="https://example.com/pending", is_active=True, review_status="pending")
            expired = InternshipListing(title="Research Intern", company="Institute", source="manual", link="https://example.com/expired", is_active=True, review_status="approved", deadline=date.today() - timedelta(days=1))
            db.add(pending)
            db.add(expired)
            db.commit()
            db.refresh(pending)
            db.refresh(expired)
            pending_id, expired_id = pending.id, expired.id
        self.assertEqual(self.client.get("/internships").json()["total"], 0)
        self.assertEqual(self.client.get(f"/internships/{pending_id}").status_code, 404)
        self.assertEqual(self.client.post("/student/applications", headers=student, json={"listing_id": pending_id, "status": "saved"}).status_code, 404)
        self.assertEqual(self.client.post("/student/applications", headers=student, json={"listing_id": expired_id, "status": "saved"}).status_code, 404)
        self.assertEqual(self.client.post(f"/admin/verifications/{pending_id}/action", headers=admin, json={"action": "approve"}).status_code, 422)
        self.assertEqual(self.client.patch(f"/internships/{pending_id}", headers=student, json={"company": "Verified Studio"}).status_code, 403)
        updated = self.client.patch(f"/internships/{pending_id}", headers=admin, json={"company": "Verified Studio", "location": "Remote"})
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["review_status"], "pending")
        self.assertEqual(self.client.post(f"/admin/verifications/{pending_id}/action", headers=admin, json={"action": "approve"}).status_code, 200)
        self.assertEqual(self.client.get("/internships").json()["total"], 1)

    def test_account_security(self):
        self.client.post("/auth/register", json={"email": "student@example.com", "password": "secure-password-123"})
        student = self.login("student@example.com", "secure-password-123")
        self.assertEqual(self.client.post("/auth/change-password", json={"current_password": "wrong", "new_password": "new-password-123"}, headers=student).status_code, 400)
        self.assertEqual(self.client.post("/auth/change-password", json={"current_password": "secure-password-123", "new_password": "new-password-123"}, headers=student).status_code, 200)
        self.assertEqual(self.client.get("/auth/me", headers=student).status_code, 401)
        student = self.login("student@example.com", "new-password-123")
        self.assertEqual(self.client.post("/auth/delete-account", json={"password": "new-password-123"}, headers=student).status_code, 200)
        self.assertEqual(self.client.get("/auth/me", headers=student).status_code, 401)

    def test_browser_cookie_session_requires_csrf(self):
        response = self.client.post("/auth/login", data={"username": "admin@example.com", "password": "admin-password-123"})
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("access_token", response.json())
        self.assertIn("httponly", response.headers["set-cookie"].lower())
        self.assertEqual(self.client.get("/admin/users").status_code, 200)
        listing = {"title": "Research Intern", "company": "Institute", "link": "https://example.com/research"}
        self.assertEqual(self.client.post("/internships", json=listing).status_code, 403)
        csrf = self.client.cookies["internkh_csrf"]
        self.assertEqual(self.client.post("/internships", json=listing, headers={"X-CSRF-Token": csrf}).status_code, 201)
        self.assertEqual(self.client.post("/auth/logout").status_code, 403)
        logout = self.client.post("/auth/logout", headers={"X-CSRF-Token": csrf})
        self.assertEqual(logout.status_code, 200)
        self.assertIn("max-age=0", logout.headers["set-cookie"].lower())
        self.assertEqual(self.client.get("/admin/users").status_code, 401)


if __name__ == "__main__":
    unittest.main()
