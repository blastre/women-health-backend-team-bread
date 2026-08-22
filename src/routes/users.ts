import { Hono } from "hono";
import type { AppEnv } from "../types";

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

function toProfileResponse(row: Record<string, unknown>) {
  return {
    userId: row.user_id,
    name: row.name,
    email: row.email,
    age: row.age,
    birthYear: row.birth_year,
    cycleLength: row.cycle_length,
    periodLength: row.period_length,
    lastPeriodStart: row.last_period_start,
    goals: JSON.parse((row.goals as string) ?? "[]"),
    trackPriorities: JSON.parse((row.track_priorities as string) ?? "[]"),
    periodFrequency: row.period_frequency,
    healthConditions: JSON.parse((row.health_conditions as string) ?? "[]"),
    birthControl: row.birth_control,
    reminderEnabled: !!row.reminder_enabled,
    reminderDaysBefore: row.reminder_days_before,
    reminderTime: row.reminder_time,
    reminderMessage: row.reminder_message,
    reminderSound: row.reminder_sound,
    onboarded: !!row.onboarded,
    theme: row.theme,
    updatedAt: row.updated_at,
  };
}

// Public: called once by the app after onboarding to register a new install.
usersRoute.post("/users", async (c) => {
  const body = await c.req.json<CreateUserBody>().catch(() => ({}) as CreateUserBody);

  const missing = REQUIRED_FIELDS.filter((f) => body[f] === undefined || body[f] === null);
  if (missing.length > 0) {
    return c.json({ error: "invalid_body", message: `Missing required field(s): ${missing.join(", ")}` }, 400);
  }

  const id = crypto.randomUUID();

  await c.env.DB.batch([
    c.env.DB.prepare(`INSERT INTO users (id) VALUES (?1)`).bind(id),
    c.env.DB.prepare(
      `INSERT INTO profiles (
        user_id, name, email, age, birth_year, cycle_length, period_length, last_period_start,
        goals, track_priorities, period_frequency, health_conditions, birth_control,
        reminder_enabled, reminder_days_before, reminder_time, reminder_message, reminder_sound,
        onboarded, theme
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20)`
    ).bind(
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
    ),
  ]);

  const profile = await c.env.DB.prepare(`SELECT * FROM profiles WHERE user_id = ?1`).bind(id).first();

  return c.json({ userId: id, profile: toProfileResponse(profile as Record<string, unknown>) }, 201);
});
