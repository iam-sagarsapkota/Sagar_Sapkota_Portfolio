# Deploying sagarsapkota.work

Cloudflare (tunnel, DNS, TLS, WAF, Turnstile, R2) is already configured. What remains is
one small VPS. The site needs **no open inbound ports**: `cloudflared` dials out to Cloudflare.

Production values never go in git. They live in `~/portfolio-prod.env` on your computer
(built by `scripts/make_prod_env.py`) and in `/srv/portfolio/.env` on the server.

## 1. Before the server (once, on your computer)

1. **Make the images pullable.** GitHub → your profile → *Packages* → `portfolio-backend` →
   *Package settings* → *Change visibility* → **Public**. Repeat for `portfolio-frontend`.
   (They are built from this public repository and contain no secrets.)
2. **Email.** Pick a sending provider (for example Brevo, Postmark, Amazon SES or Resend), verify
   `sagarsapkota.work` there (it gives you SPF/DKIM DNS records to add in Cloudflare), then fill
   `EMAIL_HOST`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` in `~/portfolio-prod.env`.
   Production refuses to start without `EMAIL_HOST`.
3. **Backup encryption key.**
   ```bash
   age-keygen -o ~/portfolio-backup-identity.txt   # PRIVATE key: keep it off the server
   grep "public key" ~/portfolio-backup-identity.txt
   ```
   Put the `age1…` public key in `BACKUP_AGE_RECIPIENT` in `~/portfolio-prod.env`.
   Store the identity file in your password manager too: without it backups cannot be restored.
4. Optional: `SENTRY_DSN`, and `SEED_PUBLIC_EMAIL` (or set the email later in the dashboard).

## 2. Create and harden the server

Images are built for both **x86 (amd64)** and **ARM (arm64)**, so any of these work:

- **Oracle Cloud Always Free:** an *Ampere A1* (ARM) instance, Ubuntu 24.04 (aarch64),
  e.g. 2 OCPU / 12 GB RAM (the free allowance is up to 4 OCPU / 24 GB in total). Upload your SSH
  public key when creating it. Keep the default VCN security list (inbound TCP 22 only).
  Log in as **`ubuntu`**.
- **DigitalOcean:** a *Basic* Droplet, Ubuntu 24.04 LTS, 1 GB RAM is enough (the bootstrap adds
  2 GB of swap; resize to 2 GB later if needed). Choose *SSH key* authentication, not a password.
  Log in as **`root`**.
- **Linode (Akamai):** a *Shared CPU* **Nanode 1 GB**, image Ubuntu 24.04 LTS, with your SSH key
  ticked under *SSH Keys*. Set a strong root password (needed only for the LISH web console).
  Log in as **`root`**.
- **Any other VPS** (Hetzner, Vultr, …): Ubuntu 24.04 LTS or newer, 1 GB RAM or more,
  created with your SSH key. Log in as **`root`** (or the provider's sudo user).

```bash
ssh ubuntu@SERVER_IP            # or root@SERVER_IP
curl -fsSLO https://raw.githubusercontent.com/iam-sagarsapkota/Sagar_Sapkota_Portfolio/main/scripts/server_bootstrap.sh
less server_bootstrap.sh        # read what it does
sudo bash server_bootstrap.sh
```

It creates two users with your SSH key: an **admin** user with sudo (`ubuntu` on Oracle, `admin`
when run as root) and **`deploy`**, which runs the site and has no sudo. Keep the session open
and, in a **second** terminal, confirm both `ssh ADMIN@SERVER_IP` and `ssh deploy@SERVER_IP`
work. Root login and passwords are then disabled.

## 3. Copy the files and start

From your computer:

```bash
cd ~/Desktop/my_portfolio
scp compose.prod.yml deploy@SERVER_IP:/srv/portfolio/
scp scripts/backup_db.sh scripts/restore_db.sh deploy@SERVER_IP:/srv/portfolio/scripts/
scp ~/portfolio-prod.env deploy@SERVER_IP:/srv/portfolio/.env
ssh deploy@SERVER_IP 'chmod 600 /srv/portfolio/.env'
```

On the server (`ssh deploy@SERVER_IP`):

```bash
cd /srv/portfolio
docker compose -f compose.prod.yml pull
docker compose -f compose.prod.yml up -d
docker compose -f compose.prod.yml ps          # all "healthy" after ~30 s
docker compose -f compose.prod.yml exec backend python manage.py seed_profile
docker compose -f compose.prod.yml exec backend python manage.py createsuperuser
docker compose -f compose.prod.yml exec backend python manage.py setup_totp <username>
```

The dashboard signs in with the superuser's **email** (give one to `createsuperuser`; it must not be
shared with another staff account). To set or change it later:
`docker compose -f compose.prod.yml exec backend python manage.py shell -c "from django.contrib.auth import get_user_model as g; u=g().objects.get(username='<username>'); u.email='<email>'; u.save()"`

Migrations and `check --deploy` run automatically when the backend starts.

## 4. Verify

- https://sagarsapkota.work loads; http:// redirects to https://.
- Sign in at https://logindash.sagarsapkota.work (password, then the 6-digit code). The dashboard
  and its endpoints answer only on that subdomain; on sagarsapkota.work they are a 404.
  Cloudflare: the tunnel needs a public hostname `logindash` → `http://nginx:8080`.
- On the server (as the admin user): `sudo ss -tulpn` shows only SSH listening publicly.
- https://securityheaders.com and https://www.ssllabs.com/ssltest/ for the domain.
- Send yourself a message through the contact form.

## 5. Backups

On the server, as `deploy`:

```bash
crontab -e
# add:
15 3 * * *  cd /srv/portfolio && ./scripts/backup_db.sh >> /srv/portfolio/backup.log 2>&1
```

Run `./scripts/backup_db.sh` once by hand. Then, **before adding real content**, test a restore
on the server (it replaces the database): copy `~/portfolio-backup-identity.txt` to the server
temporarily, run `./scripts/restore_db.sh <object-name> ~/portfolio-backup-identity.txt`, and
delete the identity file from the server afterwards (spec §9.7).

## 5a. Rolling back

Every deploy keeps the previous settings in `/srv/portfolio/.env.prev`. To go back to the last version:

```bash
cd /srv/portfolio
cp .env .env.bad && cp .env.prev .env
docker compose -f compose.prod.yml pull -q backend nginx && docker compose -f compose.prod.yml up -d
docker compose -f compose.prod.yml ps        # backend and db should be "healthy"
```

Images are tagged by commit, so any earlier commit on `main` can be deployed the same way: set
`TAG=<full commit sha>` in `.env`. A rollback does not undo database migrations: if the bad release
changed the schema, restore the backup taken before it (section 5).

## 6. Deploys from GitHub (optional)

The `deploy` job in `.github/workflows/ci.yml` is manual and needs your approval
(environment `production`). Create a key just for it:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/portfolio-deploy -C github-deploy -N ""
ssh-copy-id -i ~/.ssh/portfolio-deploy.pub deploy@SERVER_IP
ssh-keyscan SERVER_IP                     # output → DEPLOY_KNOWN_HOSTS
```

Repository → Settings → Environments → `production` → add secrets `DEPLOY_SSH_KEY`
(contents of `~/.ssh/portfolio-deploy`), `DEPLOY_HOST` (the IP) and `DEPLOY_KNOWN_HOSTS`.
Then Actions → CI → *Run workflow* with the commit SHA to deploy.

## Updating by hand

```bash
cd /srv/portfolio
sed -i 's/^TAG=.*/TAG=<new commit sha>/' .env
docker compose -f compose.prod.yml pull && docker compose -f compose.prod.yml up -d
```
