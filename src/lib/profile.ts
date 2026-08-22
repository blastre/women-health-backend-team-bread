// Maps the app's camelCase UserProfile shape onto the profiles table's snake_case columns.
export const PROFILE_FIELD_MAP: Record<string, string> = {
  name: "name",
  email: "email",
  age: "age",
  birthYear: "birth_year",
  cycleLength: "cycle_length",
  periodLength: "period_length",
  lastPeriodStart: "last_period_start",
  goals: "goals",
  trackPriorities: "track_priorities",
  periodFrequency: "period_frequency",
  healthConditions: "health_conditions",
  birthControl: "birth_control",
  reminderEnabled: "reminder_enabled",
  reminderDaysBefore: "reminder_days_before",
  reminderTime: "reminder_time",
  reminderMessage: "reminder_message",
  reminderSound: "reminder_sound",
  onboarded: "onboarded",
  theme: "theme",
};

const JSON_FIELDS = new Set(["goals", "trackPriorities", "healthConditions"]);
const BOOL_FIELDS = new Set(["reminderEnabled", "onboarded"]);

// camelCase body -> [column, boundValue][] for editable fields present in body.
export function profileFieldsToColumns(body: Record<string, unknown>): [string, unknown][] {
  return Object.entries(body)
    .filter(([field]) => field in PROFILE_FIELD_MAP)
    .map(([field, value]) => {
      const column = PROFILE_FIELD_MAP[field];
      if (JSON_FIELDS.has(field)) return [column, JSON.stringify(value ?? [])];
      if (BOOL_FIELDS.has(field)) return [column, value ? 1 : 0];
      return [column, value];
    });
}

export function profileRowToJson(row: Record<string, unknown>) {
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

export function logRowToJson(row: Record<string, unknown>) {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    flow: row.flow,
    mood: JSON.parse((row.mood as string) ?? "[]"),
    symptoms: JSON.parse((row.symptoms as string) ?? "[]"),
    note: row.note,
    updatedAt: row.updated_at,
  };
}

const LOG_FIELD_MAP: Record<string, string> = { flow: "flow", mood: "mood", symptoms: "symptoms", note: "note" };
const LOG_JSON_FIELDS = new Set(["mood", "symptoms"]);

export function logFieldsToColumns(body: Record<string, unknown>): [string, unknown][] {
  return Object.entries(body)
    .filter(([field]) => field in LOG_FIELD_MAP)
    .map(([field, value]) => [LOG_FIELD_MAP[field], LOG_JSON_FIELDS.has(field) ? JSON.stringify(value ?? []) : value]);
}
