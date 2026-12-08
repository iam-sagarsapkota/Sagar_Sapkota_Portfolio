# syntax=docker/dockerfile:1
# Build context: repository root (needs ../nginx).
# ── Build the React app ────────────────────────────────────────
FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54 AS build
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
FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
# Only substitute our variable; nginx's own $variables stay untouched.
ENV NGINX_ENVSUBST_FILTER=DJANGO_ADMIN_URL
EXPOSE 8080
