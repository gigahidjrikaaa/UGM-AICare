# UGM-AICare Render Keep-Alive Worker

Lightweight Cloudflare Worker with a Cron Trigger that pings the Render Free backend `/health` endpoint every 10 minutes so the single free instance stays awake across the month.

- **Worker name**: `ugm-aicare-render-keepalive`
- **Schedule**: `*/10 * * * *` (UTC)
- **Status URL**: `https://ugm-aicare-render-keepalive.gigahidjrikaaa.workers.dev/` (read-only JSON; does not trigger outbound fetches)
- **Default variable**: `TARGET_HEALTH_URL=https://ugm-aicare-backend-3boa.onrender.com/health`

## Updating the Target URL

Once Render assigns your live backend URL:

1. Open **Cloudflare Dashboard → Workers & Pages → `ugm-aicare-render-keepalive` → Settings → Variables and Secrets**.
2. Update `TARGET_HEALTH_URL` to `https://<your-render-service>.onrender.com/health`.
3. Click **Save and Deploy**.

Logs for each ping are emitted as structured JSON (`keepalive_ping` / `keepalive_error`) in Workers Observability / Logs.
