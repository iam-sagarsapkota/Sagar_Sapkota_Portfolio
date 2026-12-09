# syntax=docker/dockerfile:1
# ── Builder: compile wheels from hashed requirements ───────────
FROM python:3.15-slim@sha256:08a4c22c92b79ec821a7ad49768480039ee5b7accac3955228e75366e30abc8e AS builder
ENV PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /build
COPY requirements.txt requirements-dev.txt ./
RUN pip wheel --require-hashes --wheel-dir /wheels -r requirements.txt
ARG INSTALL_DEV=false
RUN if [ "$INSTALL_DEV" = "true" ]; then pip wheel --wheel-dir /wheels-dev -r requirements-dev.txt; else mkdir /wheels-dev; fi

# ── Runtime ────────────────────────────────────────────────────
FROM python:3.15-slim@sha256:08a4c22c92b79ec821a7ad49768480039ee5b7accac3955228e75366e30abc8e AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    DJANGO_SETTINGS_MODULE=config.settings.prod

# Pull in Debian security fixes released since the base image was built (Trivy gate in CI).
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*
RUN groupadd --system app && useradd --system --gid app --home-dir /app --shell /usr/sbin/nologin app
WORKDIR /app

COPY --from=builder /wheels /wheels
COPY --from=builder /wheels-dev /wheels-dev
RUN pip install --no-index --find-links=/wheels /wheels/* \
    && if [ -n "$(ls -A /wheels-dev)" ]; then pip install --no-index --find-links=/wheels-dev --find-links=/wheels /wheels-dev/*; fi \
    && rm -rf /wheels /wheels-dev \
    && python -m pip uninstall -y pip  # not needed at runtime; its vendored libs carry CVEs

COPY --chown=app:app . .
# collectstatic at build time with prod settings; the values below are
# throwaway placeholders that exist only for this build step.
RUN DJANGO_SECRET_KEY=build-only-placeholder-not-a-secret-0123456789abcdefghij \
    IP_HASH_SALT=build TURNSTILE_SECRET_KEY=build TURNSTILE_SITE_KEY=build EMAIL_HOST=build \
    DATABASE_URL=sqlite:////tmp/build.db python manage.py collectstatic --noinput \
    && chmod +x docker-entrypoint.sh \
    && mkdir -p /app/media && chown app:app /app/media  # named volumes inherit this owner

USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health/', timeout=4).status==200 else 1)"
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--threads", "2", "--max-requests", "1000", "--max-requests-jitter", "100", "--access-logfile", "-", "--forwarded-allow-ips", "*", "--no-control-socket"]
