# syntax=docker/dockerfile:1
# Build context: repository root (needs ../nginx).
# ── Build the React app ────────────────────────────────────────
FROM node:26-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json frontend/.npmrc ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ── Dev server (compose.dev.yml targets this stage) ───────────
FROM build AS dev
EXPOSE 5173
CMD ["npm", "run", "dev"]

# ── Serve with unprivileged nginx ──────────────────────────────
# Mainline: nginx publishes security fixes there first (stable lagged a critical CVE).
FROM nginxinc/nginx-unprivileged:1.31.7-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e AS runtime
# Pull in security fixes released since the base image was built (Trivy gate in CI).
USER root
RUN apk upgrade --no-cache
USER 101
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf nginx/proxy-django.conf /etc/nginx/
# Only substitute our variable; nginx's own $variables stay untouched.
ENV NGINX_ENVSUBST_FILTER=DJANGO_ADMIN_URL
EXPOSE 8080
