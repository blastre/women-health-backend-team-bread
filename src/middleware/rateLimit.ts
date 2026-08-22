import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

export function rateLimit(limit: number, windowSeconds: number, group: string): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const ip = c.req.header("cf-connecting-ip") ?? "unknown";
    const now = Math.floor(Date.now() / 1000);
    const windowStart = now - (now % windowSeconds);
    const bucketKey = `${group}:${ip}:${windowStart}`;

    const row = await c.env.DB.prepare(
      `INSERT INTO rate_limits (bucket_key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT(bucket_key) DO UPDATE SET count = count + 1
       RETURNING count`
    )
      .bind(bucketKey, windowStart)
      .first<{ count: number }>();

    // Opportunistically sweep stale buckets so the table doesn't grow forever.
    if (Math.random() < 0.02) {
      c.executionCtx.waitUntil(
        c.env.DB.prepare(`DELETE FROM rate_limits WHERE window_start < ?1`)
          .bind(now - windowSeconds * 10)
          .run()
      );
    }

    if (row && row.count > limit) {
      c.header("Retry-After", String(windowStart + windowSeconds - now));
      return c.json({ error: "rate_limited", message: "Too many requests, slow down." }, 429);
    }

    await next();
  };
}
