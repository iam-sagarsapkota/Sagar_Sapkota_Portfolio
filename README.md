# Sagar Sapkota — Portfolio

Source for **https://sagarsapkota.work**: a Django 6.1 API with a React 19 site
and a private dashboard where every piece of content is edited (nothing personal
is hard-coded). The full specification is in
[`PORTFOLIO_PROJECT_SPEC.md`](PORTFOLIO_PROJECT_SPEC.md); read it before changing anything.

| Part | Stack |
|------|-------|
| Backend | Django 6.1.4, DRF, PostgreSQL 17, Redis 8, Gunicorn, django-otp, django-axes |
| Frontend | React 19.3, Vite 8, TypeScript (strict), Tailwind CSS 4, React Router 8, TanStack Query, Motion, React Three Fiber |
| Infra | Docker Compose, nginx (non-root), Cloudflare Tunnel, R2, GitHub Actions |

## Run it locally

Requires Docker. Everything runs in containers.

```bash
cp .env.example .env            # then replace every change-me value
docker compose -f compose.dev.yml up --build
docker compose -f compose.dev.yml exec backend python manage.py migrate
docker compose -f compose.dev.yml exec backend python manage.py seed_profile
docker compose -f compose.dev.yml exec backend python manage.py createsuperuser
docker compose -f compose.dev.yml exec backend python manage.py setup_totp <username>
```

- Site: http://localhost:5173
- Dashboard: http://localhost:5173/dashboard (password, then the 6-digit code from your authenticator app)
- API docs (development only): http://localhost:8000/api/docs/

`seed_profile` reads the `SEED_*` values from `.env` once. It never overwrites a
value you have edited in the dashboard.

## Tests and checks

```bash
# Backend (130+ tests, coverage must stay ≥ 85%)
cd backend && python -m venv .venv && .venv/bin/pip install --require-hashes -r requirements.txt \
  && .venv/bin/pip install --require-hashes -r requirements-dev.txt
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/bandit -q -c pyproject.toml -r apps config

# Frontend
cd frontend && npm ci
npm run typecheck && npm run lint && npm test && npm run build

# End-to-end (needs the dev stack running)
npx playwright install chromium
E2E_USERNAME=… E2E_PASSWORD=… E2E_TOTP_SECRET=… npx playwright test
```

Install the git hooks once: `pip install pre-commit && pre-commit install`.

## Dependencies

Versions are pinned exactly. Python requirements are compiled with hashes:

```bash
cd backend && pip-compile --generate-hashes --strip-extras -o requirements.txt requirements.in
pip-compile --generate-hashes --strip-extras --allow-unsafe -o requirements-dev.txt requirements-dev.in
```

## Deploying

Production is `compose.prod.yml` on a small VPS behind a Cloudflare Tunnel (no
open inbound ports). Images are built by CI and pushed to GHCR; deployment is
a manual, approval-gated workflow. Step-by-step guide: [`docs/DEPLOY.md`](docs/DEPLOY.md)
(server hardening: `scripts/server_bootstrap.sh`; production `.env`: `scripts/make_prod_env.py`).

## Rules that always apply

- **Never push without explicit approval** (spec R1).
- No secrets in the repository; only `.env.example` is committed (R3).
- Production keeps `DEBUG = False` hard-coded (R2).
