# Sagar Sapkota — Portfolio Website: Project Specification

> **Purpose of this file:** the single source of truth for building, testing, securing and deploying the portfolio at **https://sagarsapkota.work**. Keep it in the repository root (for example as `PROJECT_SPEC.md`) and update it whenever a decision changes. Any developer or AI coding assistant working on this project must read and follow it.

---

## 0. Non‑Negotiable Rules (read first)

| # | Rule |
|---|------|
| R1 | **Never push to GitHub without explicit approval from Sagar.** Before every `git push`, show the branch, the commit list (`git log origin/main..HEAD --oneline`) and the diff summary (`git diff --stat`), then wait for a clear "yes, push". No force-pushes to `main`, ever. |
| R2 | **Production always runs with `DEBUG = False`.** Production settings must hard-code it, not read it from an environment variable. A startup check must refuse to boot if `DEBUG` is `True` in production. |
| R3 | **No secrets in the repository.** Secret keys, database passwords, API tokens, Cloudflare tokens and SMTP passwords live only in environment variables or Docker secrets. `.env` files are git-ignored. Only `.env.example` (with placeholder values) is committed. |
| R4 | **Security is part of every task**, not a final phase. Each feature must address input validation, authentication and authorization, rate limiting, and logging before it counts as done. |
| R5 | **All content is dynamic.** Nothing personal (name, email, bio, years of experience, projects, skills, links) is hard-coded in the frontend. Everything is editable from the dashboard. |
| R6 | **Everything runs in Docker**, in development and in production. |
| R7 | Pin exact dependency versions and commit lock files (`requirements.txt` with hashes or `uv.lock`, plus `package-lock.json`). |

**Repository:** https://github.com/iam-sagarsapkota/Sagar_Sapkota_Portfolio
**Domain:** `sagarsapkota.work` (DNS, TLS, WAF and tunnel managed in Cloudflare)
**Owner:** Sagar Sapkota

---

## 1. Project Overview

A fast, animated, visually striking personal portfolio for a **full-stack software developer with 8 years of experience**. The public site shows the profile, skills (with language and technology icons), experience, projects, education, certifications, testimonials, blog posts (optional) and a contact form. A private, secured **dashboard** lets the owner create, edit, reorder, publish and unpublish every piece of content without touching code.

### 1.1 Initial seed data (all editable later from the dashboard)

| Field | Value |
|-------|-------|
| Full name | Sagar Sapkota |
| Public email | Owner's Gmail address, supplied via `SEED_PUBLIC_EMAIL` in the server's `.env` *(stored in the database, editable from the dashboard)* |
| Title | Full Stack Software Developer |
| Years of experience | 8 |

The seed is loaded by a management command (`python manage.py seed_profile`) that reads these values from environment variables on first run and never overwrites values that have already been edited in the dashboard.

---

## 2. Tech Stack

### 2.1 Backend

| Concern | Choice | Notes |
|--------|--------|-------|
| Framework | **Django 6.1.4** | Security release from 2 Dec 2026. Pin `Django==6.1.4` and upgrade promptly on each new security release. |
| Language | Python 3.14 (slim image) | Django 6.1 supports 3.12–3.14 (3.15 added in 6.1.3). |
| API | Django REST Framework | Versioned under `/api/v1/`. |
| API schema | drf-spectacular | OpenAPI schema; the docs UI is enabled only in development. |
| Database | PostgreSQL 17 | Separate DB user with least privilege. |
| Cache / rate-limit store | Redis 7 | Password-protected, internal network only. |
| App server | Gunicorn (or Uvicorn workers for ASGI) | Non-root user, limited workers. |
| Media storage | Cloudflare R2 via `django-storages` (S3 API) | Images served from `media.sagarsapkota.work`. |
| Password hashing | Argon2 (`argon2-cffi`) | First in `PASSWORD_HASHERS`. |
| 2FA | `django-otp` (TOTP) | Required for every staff login. |
| Brute-force protection | `django-axes` | Locks out after repeated failed logins. |
| Images | Pillow | Re-encode uploads; strip EXIF data. |
| Env config | `django-environ` | Reads the `.env` file or the environment. |
| Background tasks (optional) | Django 6 tasks framework or Celery | For contact-form emails and image processing. |

### 2.2 Frontend

| Concern | Choice | Notes |
|--------|--------|-------|
| Library | **React 19.3.x (latest stable)** | Check `npm view react version` at project start and pin it. |
| Build tool | Vite (latest) + TypeScript (strict mode) | |
| Styling | Tailwind CSS v4 | Design tokens for colors and spacing. |
| Routing | React Router (latest) | Public routes plus a protected `/dashboard/*`. |
| Data fetching | TanStack Query | Caching, retries and loading states. |
| Forms + validation | React Hook Form + Zod | The same rules as the backend validators. |
| Animation | Motion (formerly Framer Motion) + GSAP ScrollTrigger | Page transitions and scroll reveals. |
| 3D / hero graphics | React Three Fiber + Drei (lazy-loaded) | Animated particle or geometry hero, with a static fallback. |
| Smooth scrolling | Lenis | Turned off when `prefers-reduced-motion` is set. |
| Icons | `react-icons` (Simple Icons `si*` set and Devicons) | Language and tool icons; see §6. |
| Rich text (dashboard) | TipTap | Its output is sanitized on the server. |
| Charts (dashboard) | Recharts | Visitor and message stats. |
| Testing | Vitest + React Testing Library + Playwright (E2E) | |
| Linting | ESLint (with `eslint-plugin-react-hooks`), Prettier | |

### 2.3 Infrastructure

| Concern | Choice |
|--------|--------|
| Containers | Docker + Docker Compose (separate `compose.dev.yml` and `compose.prod.yml`) |
| Reverse proxy | Nginx (serves the React build, proxies `/api` and the admin to Django) |
| Hosting | A small Linux VPS running Docker, exposed **only** through a **Cloudflare Tunnel** (`cloudflared`) with no open inbound ports |
| Edge | Cloudflare DNS, proxy, TLS (Full strict), WAF, rate limiting, Bot Fight Mode, Turnstile |
| Media | Cloudflare R2 |
| CI/CD | GitHub Actions (tests, lint, security scans, image build) |
| Container registry | GitHub Container Registry (GHCR), private |
| Monitoring | Sentry (errors), Uptime Kuma or Cloudflare Health Checks, structured JSON logs |

> **Why a VPS plus a Cloudflare Tunnel?** Cloudflare Pages and Workers cannot run a long-lived Django process with PostgreSQL. The tunnel keeps Cloudflare as the only public entry point: the server opens no ports to the internet, and all traffic passes through Cloudflare's WAF and TLS first. *(Alternative: deploy the React build to Cloudflare Pages and keep only the API behind the tunnel. Decide in Phase 6.)*

---

## 3. Architecture

```
                 Internet
                    │
          ┌─────────▼──────────┐
          │     Cloudflare     │  DNS · TLS 1.3 · WAF · Rate limits · Turnstile · Cache
          └─────────┬──────────┘
                    │  (outbound-only tunnel)
┌───────────────────▼────────────────────────────── VPS (Docker) ─┐
│  cloudflared ──► nginx ──┬──► /            React static build    │
│                          ├──► /api/*       Django (Gunicorn)     │
│                          └──► /<secret-admin>/  Django admin     │
│                                       │                          │
│                     ┌─────────────────┼──────────────┐           │
│                     ▼                 ▼              ▼           │
│                PostgreSQL           Redis      Cloudflare R2     │
│               (internal net)    (internal net)  (media files)    │
└──────────────────────────────────────────────────────────────────┘
```

- **Same origin:** the frontend and API are both served from `sagarsapkota.work`, with the API under `/api/`. This avoids CORS entirely and lets the dashboard use secure session cookies with CSRF protection.
- Only `nginx` and `cloudflared` share a network. Postgres and Redis sit on an `internal: true` Docker network with no published ports.

---

## 4. Repository Structure

```
Sagar_Sapkota_Portfolio/
├── PROJECT_SPEC.md                 ← this file
├── README.md
├── SECURITY.md                     ← vulnerability reporting policy
├── .env.example
├── .gitignore  .dockerignore  .editorconfig
├── .pre-commit-config.yaml
├── compose.dev.yml
├── compose.prod.yml
├── .github/
│   ├── workflows/ci.yml            ← lint, test, scan, build
│   ├── workflows/codeql.yml
│   └── dependabot.yml
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml / requirements.txt (hashed)
│   ├── manage.py
│   ├── config/
│   │   ├── settings/
│   │   │   ├── base.py
│   │   │   ├── dev.py
│   │   │   ├── test.py
│   │   │   └── prod.py            ← DEBUG = False hard-coded
│   │   ├── urls.py  asgi.py  wsgi.py
│   ├── apps/
│   │   ├── core/                  ← SiteSettings, SEO, health check, audit log
│   │   ├── profiles/              ← Profile, SocialLink
│   │   ├── skills/                ← SkillCategory, Skill
│   │   ├── experience/            ← Experience, Education, Certification
│   │   ├── projects/              ← Project, ProjectImage, Tag
│   │   ├── testimonials/
│   │   ├── blog/                  ← optional
│   │   ├── contact/               ← ContactMessage
│   │   └── accounts/              ← auth, 2FA, sessions
│   └── tests/
├── frontend/
│   ├── Dockerfile                 ← multi-stage: build → nginx
│   ├── package.json  package-lock.json  vite.config.ts  tsconfig.json
│   └── src/
│       ├── api/                   ← typed API client
│       ├── components/            ← ui/, sections/, three/, dashboard/
│       ├── pages/                 ← public pages + dashboard pages
│       ├── hooks/  lib/  styles/
│       └── routes.tsx
├── nginx/
│   ├── nginx.conf
│   └── security-headers.conf
└── scripts/
    ├── backup_db.sh
    └── restore_db.sh
```

---

## 5. Data Model (dashboard-editable)

All models inherit `TimeStampedModel` (`created_at`, `updated_at`). Ordered lists have an `order` field (drag-and-drop in the dashboard) and an `is_published` flag.

| Model | Key fields |
|-------|------------|
| **SiteSettings** (singleton) | site_title, meta_description, og_image, favicon, primary_color, accent_color, maintenance_mode, analytics_enabled, contact_form_enabled, contact_recipient_email (private) |
| **Profile** (singleton) | full_name, headline, short_bio, long_bio (sanitized rich text), **public_email**, phone (optional, hidden by default), location, years_of_experience, avatar, resume_pdf, available_for_work, hero_tagline_list (rotating words) |
| **SocialLink** | platform (GitHub, LinkedIn, X, etc.), url, icon_slug, order |
| **SkillCategory** | name (Languages, Frameworks, Databases, DevOps, Tools), order |
| **Skill** | category, name, **icon_slug** (for example `python`, `javascript`, `django`, `react`), proficiency (0–100), years_used, is_featured, order |
| **Experience** | company, role, location, start_date, end_date (null = present), description, achievements (list), technologies (M2M Skill), company_logo, order |
| **Education** | institution, degree, field, start/end, description |
| **Certification** | name, issuer, issue_date, credential_url, badge_image |
| **Project** | title, slug, summary, description (rich text), cover_image, gallery (ProjectImage), tech_stack (M2M Skill), live_url, repo_url, role, start/end, is_featured, status |
| **Testimonial** | author_name, author_role, company, quote, avatar, is_published |
| **BlogPost** *(optional)* | title, slug, excerpt, content, cover, tags, published_at, is_published |
| **ContactMessage** | name, email, subject, message, ip_hash (salted hash, never the raw IP), user_agent, is_read, is_spam, created_at |
| **AuditLog** | actor, action, model, object_id, changes (JSON), ip_hash, timestamp |

**Email editability:** the public email comes only from `Profile.public_email`. The contact form's *destination* email (`SiteSettings.contact_recipient_email`) is separate and is never exposed through the public API.

---

## 6. Programming Language and Technology Icons

- Each `Skill` stores an `icon_slug`. The frontend keeps a single registry map, for example:

```ts
// src/lib/skillIcons.ts
import { SiPython, SiDjango, SiReact, SiTypescript, SiJavascript,
         SiPostgresql, SiDocker, SiRedis, SiTailwindcss, SiGit } from "react-icons/si";
import type { IconType } from "react-icons";

export const SKILL_ICONS: Record<string, IconType> = {
  python: SiPython,
  django: SiDjango,
  react: SiReact,
  typescript: SiTypescript,
  javascript: SiJavascript,
  postgresql: SiPostgresql,
  docker: SiDocker,
  redis: SiRedis,
  tailwindcss: SiTailwindcss,
  git: SiGit,
};
```

- The dashboard's skill form offers a **searchable icon picker** limited to the keys in this registry, so the backend validates `icon_slug` against an allow-list. Free-form SVG uploads are not allowed (they are an XSS vector).
- An unknown slug falls back to a generic code icon.
- Icons appear in brand colors on hover, with a tooltip and an `aria-label`.

---

## 7. Frontend: Pages, Design and Animation

### 7.1 Public pages / sections
1. **Hero:** name, rotating headline ("Full Stack Developer · 8+ Years · …"), a 3D animated background (React Three Fiber particle field or morphing geometry), CTA buttons (View Work, Contact, Download CV).
2. **About:** bio, photo, animated count-up stats (years of experience, projects, technologies).
3. **Skills:** icon grid grouped by category, with staggered reveal animations and animated proficiency bars or rings.
4. **Experience:** a vertical animated timeline.
5. **Projects:** filterable grid (by technology), 3D tilt-on-hover cards, and a detail page per project with a gallery.
6. **Testimonials:** an auto-playing carousel.
7. **Blog** *(optional)*.
8. **Contact:** a validated form with Cloudflare Turnstile, social links, and a copy-email button.
9. **404 / 500** pages that match the theme.

### 7.2 Visual and animation guidelines
- Dark-first theme with a light-mode toggle; glassmorphism panels; gradient accents; a subtle animated noise or grid background.
- Page transitions with Motion `AnimatePresence`; scroll-triggered reveals with GSAP ScrollTrigger or Motion `whileInView`.
- Magnetic buttons, a custom cursor (desktop only), and text-scramble or typewriter effects on the headline.
- **Performance budget:** Lighthouse scores of 90 or higher for Performance, Accessibility, Best Practices and SEO. LCP under 2.5 s; CLS under 0.1.
  - Lazy-load the 3D hero; show a static gradient or SVG until it loads and on low-power devices.
  - Code-split the dashboard (`React.lazy`), so public visitors never download dashboard code.
  - Serve images as AVIF or WebP with `srcset`.
- **Accessibility:** respect `prefers-reduced-motion` (turn off 3D, parallax and smooth scroll), support keyboard navigation and visible focus rings, and meet WCAG AA contrast.
- **SEO:** dynamic meta tags and Open Graph tags from `SiteSettings`, plus `sitemap.xml`, `robots.txt` and JSON-LD `Person` schema.

### 7.3 Dashboard (`/dashboard`, private)
- Login with username and password, then a TOTP 2FA step.
- An overview page: unread messages, project count, recent audit-log entries, and a simple visit chart (privacy-friendly, for example Cloudflare Web Analytics).
- Create, edit and delete screens for every model in §5, with drag-and-drop ordering, publish toggles, image upload with preview and cropping, and a live preview link.
- A messages inbox: mark as read or spam, delete, reply with `mailto:`.
- Settings: profile, email addresses, SEO, theme colors, maintenance mode.
- Security page: change password, manage 2FA, view and revoke active sessions.
- The Django admin also exists at a **non-guessable path** (`DJANGO_ADMIN_URL` from env) as a backup, protected by 2FA and optionally an IP allow-list or Cloudflare Access.

---

## 8. API Design

Base path: `/api/v1/`

| Endpoint | Method | Auth | Notes |
|----------|--------|------|-------|
| `/public/site/` | GET | none | Settings, profile and social links (only published, public fields) |
| `/public/skills/` | GET | none | Grouped by category |
| `/public/experience/` | GET | none | |
| `/public/projects/` | GET | none | Filter by `tech`; paginated |
| `/public/projects/{slug}/` | GET | none | |
| `/public/testimonials/` | GET | none | |
| `/public/contact/` | POST | none + Turnstile | Strict rate limit |
| `/auth/csrf/` | GET | none | Sets the CSRF cookie |
| `/auth/login/` | POST | none | Step 1: password |
| `/auth/2fa/verify/` | POST | partial session | Step 2: TOTP |
| `/auth/logout/` | POST | session | |
| `/admin-api/<resource>/` | CRUD | session + staff + 2FA | Everything editable in the dashboard |
| `/health/` | GET | none | Liveness only; reveals no versions |

- Public serializers expose an explicit field list (`fields = [...]`, never `__all__`).
- Public GET responses are cacheable at Cloudflare and in Redis. Every save in the dashboard clears the related cache.
- Errors use a consistent JSON shape. Stack traces never reach clients.

---

## 9. Security Requirements (the full checklist)

### 9.1 Django production settings (`config/settings/prod.py`)

```python
from .base import *  # noqa

DEBUG = False  # Hard-coded. Never read from env in production.

SECRET_KEY = env("DJANGO_SECRET_KEY")          # 50+ random chars
ALLOWED_HOSTS = ["sagarsapkota.work", "www.sagarsapkota.work"]
CSRF_TRUSTED_ORIGINS = ["https://sagarsapkota.work", "https://www.sagarsapkota.work"]

# HTTPS (TLS terminates at Cloudflare; trust its forwarded proto header only)
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 63072000                 # 2 years (start at 3600 while testing)
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# Cookies
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Strict"
SESSION_COOKIE_AGE = 60 * 60 * 4               # 4h dashboard sessions
SESSION_COOKIE_NAME = "__Host-sid"
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_SAMESITE = "Strict"
CSRF_COOKIE_NAME = "__Host-csrftoken"

# Headers
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"

# Upload limits
DATA_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
DATA_UPLOAD_MAX_NUMBER_FIELDS = 200

PASSWORD_HASHERS = ["django.contrib.auth.hashers.Argon2PasswordHasher", ...]
AUTH_PASSWORD_VALIDATORS = [...]               # min length 14 + all built-in validators
```

- Use Django's built-in **Content Security Policy** support (added in Django 6.0) or set the policy in Nginx. Starting policy: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; img-src 'self' data: https://media.sagarsapkota.work; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`. Use nonces if any inline script is unavoidable.
- `Permissions-Policy` header: `camera=(), microphone=(), geolocation=(), payment=()`.
- `python manage.py check --deploy --fail-level WARNING` **must pass in CI**.

### 9.2 Authentication and access
- Only one superuser exists; it is created through `createsuperuser` inside the container and never seeded with a default password.
- TOTP 2FA is required for every staff account (`django-otp`, with `OTPMiddleware` and verified-device checks on all admin API views).
- `django-axes`: lock the account and IP for 30 minutes after 5 failed attempts.
- Rotate the session on login (Django default) and log out all sessions after a password change.
- Optionally put `/dashboard` and the admin URL behind **Cloudflare Access** (Zero Trust, free tier) with email OTP. This adds a second wall in front of the app's own login.
- Every admin endpoint is protected by `IsAuthenticated + IsAdminUser + IsOTPVerified` permission classes. Deny by default.

### 9.3 Input, output and data
- Validate all input with DRF serializers (lengths, formats, URL schemes `https` only).
- Sanitize rich text with `nh3` (an allow-list HTML sanitizer) on save. `dangerouslySetInnerHTML` is used only with server-sanitized content and is reviewed in code review.
- Use the ORM only, never raw SQL built from strings.
- **File uploads:** allow-list extensions *and* verify content type with Pillow and magic bytes; re-encode images; strip metadata; use random file names; enforce size limits; reject SVG; allow PDFs only for the résumé field.
- Store hashed IPs (HMAC with a secret salt) instead of raw IPs, and purge contact messages after a set retention period (for example 12 months).
- Do not log secrets, passwords, tokens or full message bodies.

### 9.4 Abuse protection
- Contact form: Cloudflare Turnstile verified on the server, a honeypot field, DRF throttling (for example 5 per hour per IP), and Cloudflare rate-limiting rules on `/api/v1/public/contact/` and `/api/v1/auth/*`.
- Cloudflare WAF managed rules on, Bot Fight Mode on, minimum TLS 1.2 (prefer 1.3), "Always Use HTTPS", Full (strict) SSL with an Origin certificate if the tunnel is not used.

### 9.5 Containers and server
- Use multi-stage Dockerfiles with slim base images, pinned by digest.
- Run as a non-root user (`USER app`), with `read_only: true` root filesystem where possible, `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, and resource limits.
- No ports published except through `cloudflared`; Postgres and Redis run on an internal network only.
- Pass secrets with Docker secrets or a root-only `.env` (`chmod 600`).
- Harden the VPS: SSH keys only, root login disabled, `ufw` deny-all inbound (SSH from your IP only, or SSH through Cloudflare Access), `fail2ban`, and automatic security updates.

### 9.6 Supply chain and CI
- Dependabot for pip, npm, Docker and GitHub Actions.
- CI scans: `pip-audit`, `npm audit --audit-level=high`, `bandit`, `semgrep`, Trivy image scan, `gitleaks` secret scanning, and CodeQL.
- Pin GitHub Actions to commit SHAs, and give workflows least-privilege `permissions:`.
- Protect the `main` branch: require pull requests, passing checks, and signed commits (recommended).

### 9.7 Backups and recovery
- Nightly `pg_dump`, encrypted (`age` or `gpg`), uploaded to a private R2 bucket, kept for 30 days.
- Test the restore with `scripts/restore_db.sh` at least once before launch and then quarterly.

### 9.8 Monitoring
- Sentry for backend and frontend errors, with PII scrubbing turned on.
- Uptime checks on `/health/` and the homepage.
- Alerts for repeated login failures and axes lockouts, plus an `AuditLog` entry for every dashboard change.

---

## 10. Docker Setup

### 10.1 `compose.prod.yml` (outline)

```yaml
services:
  db:
    image: postgres:17-alpine
    env_file: .env
    volumes: [pgdata:/var/lib/postgresql/data]
    networks: [internal]
    restart: unless-stopped
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER}"], interval: 10s }

  redis:
    image: redis:7-alpine
    command: ["redis-server", "--requirepass", "${REDIS_PASSWORD}"]
    networks: [internal]
    restart: unless-stopped

  backend:
    image: ghcr.io/iam-sagarsapkota/portfolio-backend:${TAG}
    env_file: .env
    environment: { DJANGO_SETTINGS_MODULE: config.settings.prod }
    depends_on: { db: { condition: service_healthy }, redis: { condition: service_started } }
    networks: [internal, web]
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    restart: unless-stopped

  nginx:
    image: ghcr.io/iam-sagarsapkota/portfolio-frontend:${TAG}   # React build + nginx
    depends_on: [backend]
    networks: [web]
    read_only: true
    tmpfs: [/var/cache/nginx, /var/run]
    cap_drop: [ALL]
    cap_add: [NET_BIND_SERVICE]
    security_opt: ["no-new-privileges:true"]
    restart: unless-stopped

  cloudflared:
    image: cloudflare/cloudflared:latest      # pin a version/digest in practice
    command: tunnel --no-autoupdate run
    environment: { TUNNEL_TOKEN: "${CLOUDFLARE_TUNNEL_TOKEN}" }
    networks: [web]
    restart: unless-stopped

networks:
  internal: { internal: true }
  web: {}

volumes:
  pgdata: {}
```

### 10.2 Backend Dockerfile requirements
- Multi-stage: a builder stage installs wheels; the runtime stage copies only what is needed.
- `PYTHONDONTWRITEBYTECODE=1`, `PYTHONUNBUFFERED=1`.
- Create a non-root `app` user. Run `collectstatic` at build time.
- The entrypoint runs `migrate --noinput` and `check --deploy`, then starts Gunicorn.

### 10.3 `.env.example` (placeholders only)

```
DJANGO_SECRET_KEY=change-me
DJANGO_ADMIN_URL=change-me-random-path/
POSTGRES_DB=portfolio
POSTGRES_USER=portfolio
POSTGRES_PASSWORD=change-me
DATABASE_URL=postgres://portfolio:change-me@db:5432/portfolio
REDIS_PASSWORD=change-me
REDIS_URL=redis://:change-me@redis:6379/0
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_DOMAIN=media.sagarsapkota.work
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_HOST_USER=
EMAIL_HOST_PASSWORD=
SEED_FULL_NAME=Sagar Sapkota
SEED_PUBLIC_EMAIL=you@example.com
SEED_YEARS_EXPERIENCE=8
SENTRY_DSN=
CLOUDFLARE_TUNNEL_TOKEN=
IP_HASH_SALT=change-me
```

---

## 11. Testing Strategy

| Layer | Tools | Minimum bar |
|-------|-------|-------------|
| Backend unit + API | pytest, pytest-django, factory_boy | 85% or more coverage on `apps/` |
| Security tests | pytest | Every admin endpoint returns 401/403 without auth, without 2FA, and for non-staff users. Public endpoints never return unpublished data or private fields (`contact_recipient_email`, phone when hidden). Upload tests cover rejected SVG, oversized files and fake-extension files. Throttle tests too. |
| Frontend unit | Vitest + RTL | Key components and hooks |
| End-to-end | Playwright | Visitor journey; login + 2FA + edit profile email + see it change on the public site; contact form |
| Accessibility | axe-core (Playwright) + Lighthouse CI | No serious violations |
| Deploy check | `manage.py check --deploy` | Zero warnings |
| Dynamic scan (pre-launch) | OWASP ZAP baseline against staging | No high-severity findings |
| Headers | securityheaders.com, Mozilla Observatory | Grade A or better |

---

## 12. CI/CD Pipeline (GitHub Actions)

1. **On pull request:** lint (ruff, mypy, eslint, tsc), unit tests, `check --deploy`, dependency audits, bandit, semgrep, gitleaks, CodeQL, Docker build + Trivy scan.
2. **On merge to `main`:** build and push images to GHCR tagged with the commit SHA.
3. **Deploy (manual approval):** a `workflow_dispatch` job with a GitHub Environment `production` that requires approval. It connects to the VPS over SSH (through Cloudflare Access or a restricted key), pulls the images, runs `docker compose -f compose.prod.yml up -d`, then runs a smoke test.
4. **Rollback:** redeploy the previous SHA tag.

> Pushing code to GitHub always follows **Rule R1**: the assistant prepares commits locally and asks for approval before any push.

---

## 13. Cloudflare Deployment Steps

1. Confirm `sagarsapkota.work` is an active zone in the Cloudflare account.
2. **Zero Trust → Networks → Tunnels:** create the tunnel `portfolio-prod`, copy the token into the server's `.env` as `CLOUDFLARE_TUNNEL_TOKEN`.
3. Tunnel public hostnames: `sagarsapkota.work` → `http://nginx:80`; add a redirect rule from `www.sagarsapkota.work` to the apex.
4. **R2:** create a bucket `portfolio-media`, connect the custom domain `media.sagarsapkota.work`, and create an API token scoped to that bucket only.
5. **SSL/TLS:** Full (strict), Always Use HTTPS, minimum TLS 1.2, TLS 1.3 on, HSTS (after testing).
6. **Security:** WAF managed rules, Bot Fight Mode, rate-limiting rules (contact and auth endpoints), and optionally Cloudflare Access on `/dashboard*` and the admin path.
7. **Turnstile:** create a widget for `sagarsapkota.work` and store the keys in env.
8. **Caching:** cache static assets for a long time (hashed file names); bypass the cache for `/api/v1/admin-api/*`, `/api/v1/auth/*` and the dashboard.
9. **Email:** add SPF, DKIM and DMARC records for whichever mail provider sends the contact-form notifications.
10. Turn on Cloudflare Web Analytics (cookie-free).

> Keep Cloudflare account IDs and API tokens out of the repository.

---

## 14. Development Roadmap (phases)

| Phase | Deliverables | What you'll learn |
|-------|--------------|-------------------|
| **1. Foundation** | Repo scaffold, Docker dev setup, split settings, pre-commit hooks, CI skeleton | Project structure, environment-based config, containers |
| **2. Backend core** | Models (§5), migrations, admin, seed command, public read-only API, tests | Django ORM, DRF serializers, API design |
| **3. Auth + dashboard API** | Session auth, 2FA, axes, admin CRUD API, audit log, upload pipeline, tests | Secure authentication, permissions, file handling |
| **4. Public frontend** | Design system, all public sections, animations, 3D hero, icons, SEO | React 19, TypeScript, animation libraries, performance |
| **5. Dashboard frontend** | Login + 2FA flow, CRUD screens, drag-and-drop, inbox, settings | Forms, state management, protected routes |
| **6. Hardening + launch** | CSP, headers, Turnstile, rate limits, ZAP scan, Lighthouse, backups, Cloudflare setup, production deploy | Production security, observability, deployment |
| **7. Post-launch** | Blog, analytics dashboard, dependency upkeep, quarterly restore test | Maintenance practices |

Each phase ends with: passing CI, updated docs, a local commit, and **an approval request before pushing** (R1).

---

## 15. Definition of Done (per feature)

- [ ] Works in Docker in dev; tests written and passing.
- [ ] Input validated; permissions checked; no sensitive fields exposed.
- [ ] Rate limits applied where the endpoint is public or authentication-related.
- [ ] Mobile responsive; keyboard accessible; respects reduced motion.
- [ ] No new `check --deploy`, lint, or security-scan warnings.
- [ ] Content is editable from the dashboard (no hard-coded personal data).
- [ ] Docs and `.env.example` updated if config changed.
- [ ] Committed locally → **approval requested** → pushed only after a "yes".

---

## 16. Pre-Launch Checklist

- [ ] `DEBUG = False` confirmed in the running production container (`docker compose exec backend python -c "from django.conf import settings; print(settings.DEBUG)"`).
- [ ] `check --deploy` clean; securityheaders.com grade A or better; SSL Labs grade A+.
- [ ] Superuser created with a strong unique password and 2FA turned on.
- [ ] Admin URL is non-default; Cloudflare Access configured (if used).
- [ ] No open inbound ports on the VPS (`ss -tulpn`, external port scan).
- [ ] Backups run and a restore has been tested.
- [ ] Error pages show no stack traces; the 404 and 500 pages are themed.
- [ ] Contact form: Turnstile, throttling and email delivery verified.
- [ ] Lighthouse scores of 90 or higher on mobile.
- [ ] Profile email changed from the dashboard updates the live site (proves the content is dynamic).
- [ ] `robots.txt`, `sitemap.xml` and Open Graph previews verified.

---

## 17. Common Mistakes to Avoid

- Reading `DEBUG` from env in production. One typo can expose settings and stack traces.
- Using `fields = "__all__"` in public serializers, which leaks private fields.
- Allowing SVG uploads, which can carry scripts (XSS).
- Publishing Postgres or Redis ports in Docker Compose.
- Storing auth tokens in `localStorage`. This project uses HttpOnly session cookies plus CSRF instead.
- Turning on HSTS preload before HTTPS works on every subdomain.
- Loading the 3D hero eagerly, which slows LCP on mobile.
- Committing `.env`. Run `gitleaks` in pre-commit to catch it.
