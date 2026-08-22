import { Hono } from "hono";
import type { AppEnv } from "../types";
import { profileFieldsToColumns, profileRowToJson, logRowToJson, logFieldsToColumns } from "../lib/profile";

export const usersRoute = new Hono<AppEnv>();

type CreateUserBody = {
  name?: string;
  email?: string;
  age?: number;
  birthYear?: number;
  cycleLength?: number;
  periodLength?: number;
  lastPeriodStart?: string;
  goals?: string[];
  trackPriorities?: string[];
  periodFrequency?: string;
  healthConditions?: string[];
  birthControl?: string;
  reminderEnabled?: boolean;
  reminderDaysBefore?: number;
  reminderTime?: string;
  reminderMessage?: string;
  reminderSound?: string;
  onboarded?: boolean;
  theme?: string;
};

const REQUIRED_FIELDS = ["name", "age", "cycleLength", "periodLength", "lastPeriodStart", "goals", "onboarded"] as const;

function parseUserId(c: import("hono").Context): number | null {
  const id = Number(c.req.param("id"));
  return Number.isInteger(id) ? id : null;
}

// Public: called once by the app after onboarding to register a new install.
// User ids are plain sequential integers (1, 2, 3, ...) assigned by the DB.
usersRoute.post("/users", async (c) => {
  const body = await c.req.json<CreateUserBody>().catch(() => ({}) as CreateUserBody);

  const missing = REQUIRED_FIELDS.filter((f) => body[f] === undefined || body[f] === null);
  if (missing.length > 0) {
    return c.json({ error: "invalid_body", message: `Missing required field(s): ${missing.join(", ")}` }, 400);
  }

  const userInsert = await c.env.DB.prepare(`INSERT INTO users DEFAULT VALUES`).run();
  const id = userInsert.meta.last_row_id;

  try {
    await c.env.DB.prepare(
      `INSERT INTO profiles (
        user_id, name, email, age, birth_year, cycle_length, period_length, last_period_start,
        goals, track_priorities, period_frequency, health_conditions, birth_control,
        reminder_enabled, reminder_days_before, reminder_time, reminder_message, reminder_sound,
        onboarded, theme
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20)`
    )
      .bind(
        id,
        body.name,
        body.email ?? null,
        body.age,
        body.birthYear ?? null,
        body.cycleLength,
        body.periodLength,
        body.lastPeriodStart,
        JSON.stringify(body.goals),
        JSON.stringify(body.trackPriorities ?? []),
        body.periodFrequency ?? null,
        JSON.stringify(body.healthConditions ?? []),
        body.birthControl ?? null,
        body.reminderEnabled ? 1 : 0,
        body.reminderDaysBefore ?? null,
        body.reminderTime ?? null,
        body.reminderMessage ?? null,
        body.reminderSound ?? null,
        body.onboarded ? 1 : 0,
        body.theme ?? null
      )
      .run();
  } catch (err) {
    await c.env.DB.prepare(`DELETE FROM users WHERE id = ?1`).bind(id).run();
    if ((err as Error).message.includes("UNIQUE")) {
      return c.json({ error: "email_taken", message: "An account with that email already exists." }, 409);
    }
    throw err;
  }

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();

  return c.json({ userId: id, profile: profileRowToJson(profile as Record<string, unknown>) }, 201);
});

// Public: recover a userId if the app lost its locally stored one but knows the account email.
usersRoute.get("/users/by-email", async (c) => {
  const email = c.req.query("email");
  if (!email) {
    return c.json({ error: "invalid_query", message: "'email' query param is required." }, 400);
  }

  const row = await c.env.DB.prepare(`SELECT user_id FROM profiles WHERE email = ?1`).bind(email).first<{ user_id: number }>();
  if (!row) {
    return c.json({ error: "not_found", message: "No account with that email." }, 404);
  }

  return c.json({ userId: row.user_id });
});

// Public, userId-scoped: the app's own profile, no admin key needed.
usersRoute.get("/users/:id/profile", async (c) => {
  const id = parseUserId(c);
  if (id === null) return c.json({ error: "invalid_id" }, 400);

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();
  if (!profile) return c.json({ error: "not_found" }, 404);

  return c.json({ profile: profileRowToJson(profile as Record<string, unknown>) });
});

usersRoute.patch("/users/:id/profile", async (c) => {
  const id = parseUserId(c);
  if (id === null) return c.json({ error: "invalid_id" }, 400);

  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}));
  const entries = profileFieldsToColumns(body);
  if (entries.length === 0) {
    return c.json({ error: "invalid_body", message: `No editable fields provided. Allowed: ${Object.keys(body).join(", ")}` }, 400);
  }

  const setClause = entries.map(([col], i) => `${col} = ?${i + 1}`).join(", ");
  const values = entries.map(([, v]) => v);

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
    return c.json({ error: "not_found" }, 404);
  }

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();
  return c.json({ profile: profileRowToJson(profile as Record<string, unknown>) });
});

// Public, userId-scoped: the app's own daily logs.
usersRoute.get("/users/:id/logs", async (c) => {
  const id = parseUserId(c);
  if (id === null) return c.json({ error: "invalid_id" }, 400);

  const { results } = await c.env.DB.prepare(`SELECT * FROM logs WHERE user_id = ?1 ORDER BY date`).bind(id).all();
  return c.json({ logs: results.map((r) => logRowToJson(r as Record<string, unknown>)) });
});

// Upsert: creates the day's log entry if it doesn't exist yet, otherwise updates it.
usersRoute.put("/users/:id/logs/:date", async (c) => {
  const id = parseUserId(c);
  const date = c.req.param("date");
  if (id === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: "invalid_id_or_date", message: "date must be YYYY-MM-DD." }, 400);
  }

  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}));
  const entries = logFieldsToColumns(body);

  const columns = ["user_id", "date", ...entries.map(([col]) => col)];
  const placeholders = columns.map((_, i) => `?${i + 1}`);
  const values = [id, date, ...entries.map(([, v]) => v)];

  const updateClause = entries.length > 0
    ? entries.map(([col]) => `${col} = excluded.${col}`).join(", ") + ", updated_at = datetime('now')"
    : "updated_at = datetime('now')";

  await c.env.DB.prepare(
    `INSERT INTO logs (${columns.join(", ")}) VALUES (${placeholders.join(", ")})
     ON CONFLICT (user_id, date) DO UPDATE SET ${updateClause}`
  )
    .bind(...values)
    .run();

  const log = await c.env.DB.prepare(`SELECT * FROM logs WHERE user_id = ?1 AND date = ?2`).bind(id, date).first();
  return c.json({ log: logRowToJson(log as Record<string, unknown>) });
});
