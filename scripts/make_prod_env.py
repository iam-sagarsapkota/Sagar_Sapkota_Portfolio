#!/usr/bin/env python3
"""Build a production .env from .env.example.

    python3 scripts/make_prod_env.py --values ~/portfolio-prod-secrets.env --tag <git-sha> -o ~/portfolio-prod.env

- Every "change-me" secret gets a strong random value (Django key, admin URL,
  database/Redis passwords, IP-hash salt); URLs are rebuilt to match.
- Values from --values (e.g. Cloudflare keys) override the template.
- An existing output file is never overwritten, so secrets are not rotated by accident.
- Prints which keys are still empty; it never prints values.
The output is created with mode 600 and must never be committed.
"""

import argparse
import os
import re
import secrets
import string
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Must be set before production can start, or matter for launch.
REQUIRED = [
    "EMAIL_HOST",
    "EMAIL_HOST_USER",
    "EMAIL_HOST_PASSWORD",
    "TURNSTILE_SITE_KEY",
    "TURNSTILE_SECRET_KEY",
    "CLOUDFLARE_TUNNEL_TOKEN",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
]
RECOMMENDED = [
    "SENTRY_DSN",
    "BACKUP_AGE_RECIPIENT",
    "R2_BACKUP_ACCESS_KEY_ID",
    "R2_BACKUP_SECRET_ACCESS_KEY",
]


def parse(path: Path) -> list[tuple[str, str] | str]:
    """Keep comments/blank lines as strings, KEY=VALUE as tuples, order preserved."""
    out: list[tuple[str, str] | str] = []
    for line in path.read_text().splitlines():
        m = re.match(r"^([A-Z][A-Z0-9_]*)=(.*)$", line)
        out.append((m.group(1), m.group(2)) if m else line)
    return out


def token(n: int) -> str:
    return "".join(
        secrets.choice(string.ascii_letters + string.digits) for _ in range(n)
    )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "--values", type=Path, help="KEY=VALUE file whose values override the template"
    )
    ap.add_argument(
        "--tag", required=True, help="image tag to deploy (a commit SHA built by CI)"
    )
    ap.add_argument("-o", "--output", type=Path, required=True)
    a = ap.parse_args()

    if a.output.exists():
        print(
            f"{a.output} already exists; not overwriting (delete it first to regenerate).",
            file=sys.stderr,
        )
        return 1

    pg_pass, redis_pass = token(40), token(40)
    generated = {
        "DJANGO_SECRET_KEY": token(64),
        "DJANGO_ADMIN_URL": f"{token(24).lower()}/",
        "POSTGRES_PASSWORD": pg_pass,
        "REDIS_PASSWORD": redis_pass,
        "IP_HASH_SALT": token(48),
        "TAG": a.tag,
    }
    template = parse(ROOT / ".env.example")
    values = dict(t for t in template if isinstance(t, tuple))
    values.update(generated)
    values["DATABASE_URL"] = (
        f"postgres://{values['POSTGRES_USER']}:{pg_pass}@db:5432/{values['POSTGRES_DB']}"
    )
    values["REDIS_URL"] = f"redis://:{redis_pass}@redis:6379/0"
    if a.values:
        values.update(
            dict(t for t in parse(a.values.expanduser()) if isinstance(t, tuple))
        )

    lines = [f"{t[0]}={values[t[0]]}" if isinstance(t, tuple) else t for t in template]
    extra = [
        k for k in values if k not in {t[0] for t in template if isinstance(t, tuple)}
    ]
    if extra:
        lines += ["", "# Added from --values"] + [f"{k}={values[k]}" for k in extra]

    fd = os.open(a.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write("\n".join(lines) + "\n")

    left = [k for k in values if "change-me" in values[k]]
    print(f"wrote {a.output} (mode 600) with {len(values)} keys")
    print(
        "still empty, required:    ",
        ", ".join(k for k in REQUIRED if not values.get(k)) or "none",
    )
    print(
        "still empty, recommended: ",
        ", ".join(k for k in RECOMMENDED if not values.get(k)) or "none",
    )
    if values.get("SEED_PUBLIC_EMAIL") == "you@example.com":
        print(
            "note: SEED_PUBLIC_EMAIL is the placeholder; set it or edit the email in the dashboard"
        )
    if left:
        print("WARNING: still contains change-me:", ", ".join(left))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
