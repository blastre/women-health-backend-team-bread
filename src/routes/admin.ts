import { Hono } from "hono";
import type { AppEnv } from "../types";

export const adminRoute = new Hono<AppEnv>();

// ---- Schema introspection -------------------------------------------------

adminRoute.get("/schema", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT name, type, sql FROM sqlite_master WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' ORDER BY type, name`
  ).all();

  return c.json({ objects: results });
});

// ---- Arbitrary SQL, values only (no DDL) ----------------------------------

const FORBIDDEN = /\b(CREATE|ALTER|DROP|PRAGMA|ATTACH|DETACH|VACUUM|REINDEX|TRIGGER)\b/i;
const ALLOWED_START = /^(SELECT|INSERT|UPDATE|DELETE|WITH)\b/i;

adminRoute.post("/query", async (c) => {
  const body = await c.req
    .json<{ sql?: string; params?: unknown[] }>()
    .catch(() => ({}) as { sql?: string; params?: unknown[] });
  const sql = body.sql?.trim();

  if (!sql) {
    return c.json({ error: "invalid_body", message: "'sql' (string) is required." }, 400);
  }

  const statements = sql.split(";").map((s: string) => s.trim()).filter(Boolean);
  if (statements.length !== 1) {
    return c.json({ error: "invalid_sql", message: "Send exactly one statement." }, 400);
  }
  const statement = statements[0];

  if (!ALLOWED_START.test(statement) || FORBIDDEN.test(statement)) {
    return c.json(
      { error: "forbidden_sql", message: "Only SELECT/INSERT/UPDATE/DELETE against existing tables are allowed. Schema changes are blocked." },
      400
    );
  }

  try {
    const stmt = c.env.DB.prepare(statement).bind(...(body.params ?? []));
    const result = await stmt.all();
    return c.json({ results: result.results, meta: result.meta });
  } catch (err) {
    return c.json({ error: "query_failed", message: (err as Error).message }, 400);
  }
});

// ---- Users: retrieve -------------------------------------------------------

adminRoute.get("/users", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT u.id, u.created_at, u.updated_at, p.name, p.email, p.onboarded
     FROM users u LEFT JOIN profiles p ON p.user_id = u.id
     ORDER BY u.created_at`
  ).all();
  return c.json({ users: results });
});

adminRoute.get("/users/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid_id" }, 400);

  const user = await c.env.DB.prepare(`SELECT * FROM users WHERE id = ?1`).bind(id).first();
  if (!user) return c.json({ error: "not_found" }, 404);

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();
  const { results: logs } = await c.env.DB.prepare(
    `SELECT * FROM logs WHERE user_id = ?1 ORDER BY date`
  ).bind(id).all();

  return c.json({ user, profile, logs });
});

// ---- Profile: edit values only ---------------------------------------------

const PROFILE_COLUMNS = new Set([
  "name", "email", "age", "birth_year", "cycle_length", "period_length", "last_period_start",
  "goals", "track_priorities", "period_frequency", "health_conditions", "birth_control",
  "reminder_enabled", "reminder_days_before", "reminder_time", "reminder_message", "reminder_sound",
  "onboarded", "theme",
]);

adminRoute.patch("/users/:id/profile", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid_id" }, 400);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}));

  const entries = Object.entries(body).filter(([col]) => PROFILE_COLUMNS.has(col));
  if (entries.length === 0) {
    return c.json({ error: "invalid_body", message: `No editable columns provided. Allowed: ${[...PROFILE_COLUMNS].join(", ")}` }, 400);
  }

  const setClause = entries.map(([col], i) => `${col} = ?${i + 1}`).join(", ");
  const values = entries.map(([, v]) => (typeof v === "object" ? JSON.stringify(v) : v));

  let result;
  try {
    result = await c.env.DB.prepare(
      `UPDATE profiles SET ${setClause}, updated_at = datetime('now') WHERE user_id = ?${entries.length + 1}`
    )
      .bind(...values, id)
      .run();
  } catch (err) {
    if ((err as Error).message.includes("UNIQUE")) {
      return c.json({ error: "email_taken", message: "An account with that email already exists." }, 409);
    }
    throw err;
  }

  if (result.meta.changes === 0) {
    return c.json({ error: "not_found", message: "No profile for that user id." }, 404);
  }

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();
  return c.json({ profile });
});

// ---- Log entries: edit values only ------------------------------------------

const LOG_COLUMNS = new Set(["flow", "mood", "symptoms", "note"]);

adminRoute.patch("/logs/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}));

  const entries = Object.entries(body).filter(([col]) => LOG_COLUMNS.has(col));
  if (entries.length === 0) {
    return c.json({ error: "invalid_body", message: `No editable columns provided. Allowed: ${[...LOG_COLUMNS].join(", ")}` }, 400);
  }

  const setClause = entries.map(([col], i) => `${col} = ?${i + 1}`).join(", ");
  const values = entries.map(([, v]) => (typeof v === "object" ? JSON.stringify(v) : v));

  const result = await c.env.DB.prepare(
    `UPDATE logs SET ${setClause}, updated_at = datetime('now') WHERE id = ?${entries.length + 1}`
  )
    .bind(...values, id)
    .run();

  if (result.meta.changes === 0) {
    return c.json({ error: "not_found" }, 404);
  }

  const log = await c.env.DB.prepare(`SELECT * FROM logs WHERE id = ?1`).bind(id).first();
  return c.json({ log });
});
