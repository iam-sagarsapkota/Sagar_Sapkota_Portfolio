# Security policy

## Reporting a vulnerability

Please report vulnerabilities **privately** using GitHub's
[private vulnerability reporting](https://github.com/iam-sagarsapkota/Sagar_Sapkota_Portfolio/security/advisories/new).
Do not open a public issue.

Include the affected URL or file, steps to reproduce, and the impact you expect.
You will get an acknowledgement within 5 working days. Please give a reasonable
time to fix the issue before disclosing it.

## Scope

- `https://sagarsapkota.work` and its API (`/api/v1/`)
- The code in this repository

Out of scope: denial-of-service testing, social engineering, and reports from
automated scanners without a demonstrated impact.

## How this project is protected

A summary; the full checklist is in `PORTFOLIO_PROJECT_SPEC.md` §9.

- Production runs with `DEBUG = False` hard-coded and refuses to start otherwise.
- Dashboard access needs a password **and** a TOTP code; 5 failed logins lock
  the account and IP for 30 minutes (django-axes).
- Session cookies are `__Host-`, `Secure`, `HttpOnly`, `SameSite=Strict`; CSRF is enforced.
- A strict Content Security Policy, `X-Frame-Options: DENY`, and a locked-down `Permissions-Policy`.
- Uploads are re-encoded server-side; SVG is never accepted; rich text is sanitized with an allow-list.
- Visitor IPs are stored only as salted HMACs.
- The server has no open inbound ports: traffic arrives only through a Cloudflare Tunnel.
