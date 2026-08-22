import { Hono } from "hono";
import type { AppEnv } from "../types";

export const versionRoute = new Hono<AppEnv>();

// Public: the app calls this on launch to check for updates.
versionRoute.get("/version", async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT version, min_supported_version, updated_at FROM app_version WHERE id = 1`
  ).first<{ version: string; min_supported_version: string; updated_at: string }>();

  if (!row) {
    return c.json({ error: "not_configured" }, 500);
  }

  return c.json({
    version: row.version,
    minSupportedVersion: row.min_supported_version,
    updatedAt: row.updated_at,
  });
});

// Admin: bump the version the app should see next time it checks.
export const versionAdminRoute = new Hono<AppEnv>();

versionAdminRoute.post("/version/bump", async (c) => {
  const body = await c.req
    .json<{ version?: string; minSupportedVersion?: string }>()
    .catch(() => ({}) as { version?: string; minSupportedVersion?: string });

  if (!body.version || typeof body.version !== "string") {
    return c.json({ error: "invalid_body", message: "'version' (string) is required." }, 400);
  }

  const minSupportedVersion = body.minSupportedVersion ?? body.version;

  await c.env.DB.prepare(
    `UPDATE app_version SET version = ?1, min_supported_version = ?2, updated_at = datetime('now') WHERE id = 1`
  )
    .bind(body.version, minSupportedVersion)
    .run();

  const row = await c.env.DB.prepare(
    `SELECT version, min_supported_version, updated_at FROM app_version WHERE id = 1`
  ).first<{ version: string; min_supported_version: string; updated_at: string }>();

  return c.json({
    version: row?.version,
    minSupportedVersion: row?.min_supported_version,
    updatedAt: row?.updated_at,
  });
});
