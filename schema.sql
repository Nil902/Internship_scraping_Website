-- InternKH database schema (PostgreSQL)
-- Matches models.py (SQLModel). Run this directly if you want to inspect
-- or set up the DB by hand instead of letting SQLModel create it.

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE student_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    major TEXT NOT NULL,
    skills TEXT NOT NULL,             -- JSON-encoded list
    interests TEXT NOT NULL,          -- JSON-encoded list
    availability TEXT NOT NULL,
    location_preference TEXT,
    cv_text TEXT,
    cv_text_hash TEXT,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_student_profiles_cv_hash ON student_profiles(cv_text_hash);

CREATE TABLE internship_listings (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    field TEXT,
    location TEXT,
    duration TEXT,
    paid BOOLEAN,
    stipend TEXT,
    deadline DATE,
    description TEXT,
    requirements TEXT,
    source TEXT NOT NULL,
    link TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    date_added TIMESTAMP NOT NULL DEFAULT NOW(),
    date_updated TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_listing_link UNIQUE (link)
);
CREATE INDEX idx_listings_field ON internship_listings(field);
CREATE INDEX idx_listings_location ON internship_listings(location);
CREATE INDEX idx_listings_deadline ON internship_listings(deadline);
CREATE INDEX idx_listings_source ON internship_listings(source);
CREATE INDEX idx_listings_active ON internship_listings(is_active);

CREATE TABLE saved_listings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id INTEGER NOT NULL REFERENCES internship_listings(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'saved',  -- saved | applied | interview | rejected | offer
    saved_at TIMESTAMP NOT NULL DEFAULT NOW(),
    status_updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_listing UNIQUE (user_id, listing_id)
);
CREATE INDEX idx_saved_user ON saved_listings(user_id);
CREATE INDEX idx_saved_listing ON saved_listings(listing_id);

-- Optional audit trail: what the AI showed each user and why.
-- Not required for MVP but useful for debugging match quality.
CREATE TABLE match_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_hash TEXT NOT NULL,   -- same key used for the Redis exact-match cache
    listing_ids TEXT NOT NULL,    -- JSON-encoded list of retrieved listing ids
    ai_response TEXT NOT NULL,    -- JSON-encoded ranked results + reasoning
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_match_logs_user ON match_logs(user_id);
CREATE INDEX idx_match_logs_hash ON match_logs(request_hash);
