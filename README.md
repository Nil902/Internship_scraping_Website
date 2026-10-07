# InternKH

InternKH helps students in Cambodia discover internships, compare roles with their profile, review the structure of a CV, and keep a personal application tracker. Admins can add listings and review imported opportunities before they become public.

## What works

- Public internship search with filters, pagination, detail pages, and expired listing exclusion.
- Student registration, sign in, profile, skill based matching, CV checklist, bookmarks, application tracking, password changes, and account deletion.
- Admin listing creation, editing and archiving, user suspension, review queue, and a manual scraper trigger.
- Responsive React frontend with compiled Tailwind CSS and a FastAPI backend.

Matching and CV feedback are transparent rules based tools. They do not call Gemini or guarantee employment outcomes. Applying happens on the original listing site; marking a role as applied only updates the student's tracker.

## Local development

Requires Python 3.14 and Node 22.

```sh
cd backend
python3 -m venv venv
venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
venv/bin/alembic upgrade head
venv/bin/uvicorn main:app --reload
```

Set a unique `SECRET_KEY` in `backend/.env`. In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

The frontend proxies `/api` to `http://localhost:8000`. Browser sign in uses an HttpOnly cookie and a CSRF token, so serve the frontend and API from the same origin. The API docs are available at `http://localhost:8000/docs` in development.

Create the first admin with environment variables. Passwords must be at least 12 characters for this command.

```sh
cd backend
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='your-long-unique-password' venv/bin/python seed.py
```

No sample accounts or fabricated listings are created on startup. Add a real listing from the admin portal or run a configured importer and approve its queued results. New scraper listings are hidden until approved. Review the original posting and its permissions before importing it. Use **Edit details** in the review queue to correct imported data; a verified company name is required before approval.

The built-in JobNet importer uses the base dependencies. The separate Scrapy and Telegram scripts need `venv/bin/pip install -r requirements-importers.txt`. Configure `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, and a comma-separated `TELEGRAM_CHANNELS` list before running the Telegram importer. The optional Scrapy spider respects each site's `robots.txt`; confirm that every source permits your intended use.

## Checks

```sh
cd backend && venv/bin/python -m unittest discover -s tests -v
cd frontend && npm run lint && npm run build
```

## Deployment

The included Compose stack runs PostgreSQL, applies versioned database migrations, and serves the built frontend through Nginx. The optional Caddy profile handles HTTPS for a public domain. The web container binds only to local port 8080 unless the public profile is enabled.

```sh
cp .env.example .env
# Fill in SECRET_KEY, POSTGRES_PASSWORD, and APP_DOMAIN in .env.
# Generate each secret separately with: openssl rand -hex 48
docker compose --profile public up -d --build
```

Point the domain's DNS at the server and allow inbound ports 80 and 443 before starting the public profile. Caddy obtains and renews TLS certificates. The API migration runs before the API starts; `/api/health/ready` checks its database connection. To create the first admin, export `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your shell, then run:

```sh
docker compose run --rm -e ADMIN_EMAIL -e ADMIN_PASSWORD api python seed.py
unset ADMIN_PASSWORD
```

For a private preview, run `docker compose up -d --build` and access the site at `http://127.0.0.1:8080`. Login cookies are Secure in production mode, so use the HTTPS domain for a real browser sign in. Keep the database port private. The web and API services can be restarted independently; only one API instance should run the in-process manual scraper at a time.

### Backups and updates

Run `./scripts/backup.sh /path/to/private/backups` on a schedule. It creates a restricted PostgreSQL archive and verifies that `pg_restore` can read it. Copy backups off the server and periodically practice a restore in staging. Before updating the stack, take a backup, then run `docker compose --profile public up -d --build`; migrations run on API startup. Review each new migration before applying it to real data.

The initial Alembic migration also adopts a pre-migration SQLite file. To upgrade an existing local file, back it up first and run `cd backend && venv/bin/alembic upgrade head`. Moving existing SQLite records to PostgreSQL needs a separate data transfer; a new Compose deployment starts with an empty database.

### Before opening to users

1. Set new secrets in the root `.env`. The old repository tracked a local `.env`, SQLite database, and Telegram session. They are now untracked, but **rotate any credentials they contained before launch** and remove them from public history if this repository was shared.
2. Create a unique admin account with `seed.py`; never deploy the old local database as live data.
3. Supply and review real internship listings. The platform intentionally shows zero rather than invented statistics when empty.
4. Set the real domain, schedule off-server backups, monitor container health and logs, and provide a privacy contact for your organisation. Review the starter Privacy Policy and Terms of Service for your jurisdiction before launch.
5. If using automated importers, configure source permissions and credentials separately; imported items require admin approval.

The root `.env.example`, `backend/.env.example`, and `frontend/.env.example` document runtime variables. Never commit `.env`, database, session, backups, or generated build files.
