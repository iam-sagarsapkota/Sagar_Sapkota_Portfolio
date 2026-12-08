#!/bin/sh
set -eu

# Production boot sequence: apply migrations, refuse to start on any
# deploy-check warning, then hand off to the CMD (gunicorn).
if [ "${DJANGO_SETTINGS_MODULE:-}" = "config.settings.prod" ]; then
    python manage.py migrate --noinput
    python manage.py check --deploy --fail-level WARNING
fi

exec "$@"
