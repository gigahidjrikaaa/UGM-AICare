const CRON_SCHEDULE = "*/10 * * * *";
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Safely extract a URL hostname for status/logging output without throwing.
 * @param {string} rawUrl
 * @returns {string | null}
 */
function getHostname(rawUrl) {
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return null;
  }
}

export default {
  /**
   * Periodically pings the Render backend health endpoint to prevent Free-tier sleep.
   * @param {ScheduledController} controller
   * @param {{ TARGET_HEALTH_URL?: string }} env
   * @param {ExecutionContext} _ctx
   */
  async scheduled(controller, env, _ctx) {
    const targetUrl = (env.TARGET_HEALTH_URL || "").trim();
    if (!targetUrl || !targetUrl.startsWith("https://")) {
      console.error(
        JSON.stringify({
          event: "keepalive_config_error",
          reason: "TARGET_HEALTH_URL must be set to an https:// URL",
          cron: controller.cron,
          scheduledTime: controller.scheduledTime,
        })
      );
      return;
    }

    const startedAt = Date.now();
    try {
      const response = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "User-Agent": "ugm-aicare-keepalive/1.0",
          "Cache-Control": "no-cache",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      await response.body?.cancel();

      console.log(
        JSON.stringify({
          event: "keepalive_ping",
          ok: response.ok,
          status: response.status,
          latencyMs: Date.now() - startedAt,
          cron: controller.cron,
          scheduledTime: controller.scheduledTime,
          target: targetUrl,
        })
      );
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "keepalive_error",
          error: err instanceof Error ? err.message : String(err),
          latencyMs: Date.now() - startedAt,
          cron: controller.cron,
          scheduledTime: controller.scheduledTime,
          target: targetUrl,
        })
      );
    }
  },

  /**
   * Read-only status endpoint. Does not trigger outbound fetches so it cannot
   * be abused as an amplification or SSRF proxy.
   * @param {Request} _request
   * @param {{ TARGET_HEALTH_URL?: string }} env
   */
  async fetch(_request, env) {
    const targetUrl = (env.TARGET_HEALTH_URL || "").trim();
    return Response.json({
      status: "ok",
      service: "ugm-aicare-render-keepalive",
      cron: CRON_SCHEDULE,
      targetConfigured: Boolean(targetUrl && targetUrl.startsWith("https://")),
      targetHost: targetUrl ? getHostname(targetUrl) : null,
    });
  },
};
