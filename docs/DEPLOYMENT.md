# Deployment Architecture & Operations Guide

This guide documents the live demo/portfolio deployment stack for **UGM-AICare** (co-located in **Singapore** for low latency with UGM users).

## Stack Overview

| Layer | Provider & Plan | Live URL / Identifier | Region | Notes |
| --- | --- | --- | --- | --- |
| **Frontend** | Vercel Hobby (Free) | `https://ugm-aicare.vercel.app` | `sin1` (Singapore) | Next.js `16.5.3` (`frontend/vercel.json`), Fluid Compute enabled, public access enabled |
| **Backend API** | Render Free (`docker`) | `https://ugm-aicare-backend-3boa.onrender.com` | `singapore` | Managed via [render.yaml](../render.yaml), `WORKERS=1` (`UvicornWorker`), `PII_REDACTION_ENABLED=false` (512 MB RAM safe) |
| **Cache / Ephemeral State** | Render Key Value Free (Valkey 8) | `ugm-aicare-cache` | `singapore` | `allkeys-lru`, internal Render private network only (`ipAllowList: []`), wired to `REDIS_URL` via `fromService` |
| **Primary Database** | Neon PostgreSQL | External (`DATABASE_URL`) | — | `DB_SSL=true`, `pgvector` for RAG clinical knowledge chunks |
| **Object Storage** | Cloudflare R2 | Private bucket `content-resources` | APAC | S3-compatible via `boto3`, bucket-scoped API token, `r2.dev` public access disabled |
| **Keep-Alive Cron** | Cloudflare Workers Free | `https://ugm-aicare-render-keepalive.gigahidjrikaaa.workers.dev/` | Global edge | Cron `*/10 * * * *` pings backend `/health` to keep the single Render Free instance awake within 750 hrs/month |

## Why Render Key Value (Instead of Upstash Redis)

The backend previously referenced a free Upstash Redis instance (`REDIS_URL`). After that instance was deleted, we standardized on **Render Key Value (`free`, Valkey 8)** in the same `singapore` region as the FastAPI service:

- **What Redis stores**: response/profile cache (`app/core/cache/client.py`), STA Gemini classifier cache (`app/agents/sta/gemini_classifier/cache.py`), IP/chat rate limits (`app/core/ip_rate_limiter.py`), Differential Privacy 24-hour budget tracker (`app/agents/ia/dp_accountant.py`), and `APScheduler` distributed locks (`app/core/scheduler/locks.py`).
- **What stays persistent elsewhere**: all users, chats, journals, cases, screenings, and LangGraph checkpoints live in **Neon PostgreSQL**, and uploaded files live in **Cloudflare R2**.
- **Trade-offs**: Render Key Value Free is **25 MB in-memory (no disk persistence)**, meaning cache, rate-limit counters, and the rolling DP budget reset on restarts/redeploys. In return, it runs over Render's sub-1 ms private network with no TLS overhead, no monthly command cap, no inactivity deletion, and declarative lifecycle inside [render.yaml](../render.yaml).
- **Fail-open fallback**: if `REDIS_URL` is ever unreachable, `get_redis_client()` in `backend/app/core/memory.py` automatically falls back to an in-process `MockRedis` after a 60s retry cooldown.

## Environment Variables (Names Only)

Never commit secret values to git or paste them into docs.

### Vercel (`frontend/`)
- **Config (`plain`)**: `NEXT_PUBLIC_API_URL`, `INTERNAL_API_URL`, `NEXT_PUBLIC_BACKEND_BASE`, `NEXT_PUBLIC_BACKEND_WS_BASE`, `NEXT_PUBLIC_SITE_URL`, `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, `NEXT_PUBLIC_SOMNIA_RPC_URL`, `APP_ENV`
- **Secrets (`Secret`)**: `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `INTERNAL_API_KEY`

### Render (`ugm-aicare-backend-3boa`)
- **Defined in `render.yaml`**: `APP_ENV`, `ALLOW_DEV_CREDENTIALS`, `OAUTH_REQUIRE_ID_TOKEN`, `ENABLE_ADMIN_DATABASE_VIEWER`, `ENABLE_ADMIN_TESTING_ENDPOINTS`, `WORKERS`, `GUNICORN_TIMEOUT`, `LOG_LEVEL`, `DB_SSL`, `PII_REDACTION_ENABLED`, `R2_ACCOUNT_ID`, `R2_BUCKET`, `OBJECT_STORAGE_AUTO_CREATE_BUCKET`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `BACKEND_URL`, `GOOGLE_CLIENT_ID`, `RAG_ENABLED`, `DP_ENABLED`, `RATE_LIMIT_ENABLED`, `CACHE_ENABLED`, `AUTOPILOT_ENABLED`, `PROACTIVE_TRIGGERS_ENABLED`, `FORMAL_SCREENING_ENABLED`
- **Auto-wired / Generated**: `REDIS_URL` (`fromService: ugm-aicare-cache`), `METRICS_BEARER_TOKEN` (`generateValue: true`)
- **Manual Secrets (`sync: false`)**: `DATABASE_URL`, `JWT_SECRET_KEY`, `EMAIL_ENCRYPTION_KEY`, `INTERNAL_API_KEY` *(must match Vercel)*, `GOOGLE_GENAI_API_KEY`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COUNSELOR_EMAIL`, `COUNSELOR_PASSWORD`

### Cloudflare Keep-Alive Worker (`infra/cloudflare-keepalive/`)
- `TARGET_HEALTH_URL`: `https://ugm-aicare-backend-3boa.onrender.com/health`
- The public `fetch()` handler is read-only status JSON (cannot be abused as an SSRF proxy); only the scheduled trigger (`*/10 * * * *`) performs the outbound GET request.

## Google OAuth Notes

- **Authorized JavaScript origin**: `https://ugm-aicare.vercel.app`
- **Authorized redirect URI**: `https://ugm-aicare.vercel.app/api/auth/callback/google`
- The backend verifies Google's RS256-signed OIDC ID token in `backend/app/core/google_auth.py` with `verify_at_hash: False` because it never consumes Google's OAuth `access_token` (see `backend/tests/test_google_auth.py`).

## Operations & Scaling Notes

- **Blueprint Auto-Sync**: Pushes to `main` touching `render.yaml` automatically sync to Render (Blueprint `exs-dcnqsouk1f9s739po150`); pushes under `backend/` automatically rebuild `ugm-aicare-backend-3boa`.
- **Single-worker constraint on Render Free**: Keep `WORKERS=1` on the 512 MB Free plan to prevent OOM kills and duplicate `APScheduler` jobs. Keep `PII_REDACTION_ENABLED=false` unless upgrading RAM for SpaCy models.
- **Health checks**:
  - Frontend: `GET https://ugm-aicare.vercel.app/api/health`
  - Backend: `GET https://ugm-aicare-backend-3boa.onrender.com/health`
  - Keep-alive status: `GET https://ugm-aicare-render-keepalive.gigahidjrikaaa.workers.dev/`
- **When scaling beyond demo/portfolio**: upgrade Render Web Service (`0.5c-512mb` or `1c-2g`) and Render Key Value (`256mb`+ with disk persistence) — note that upgrading from Free Key Value clears ephemeral data during the transition.
