-- 5 test users with realistic profiles + a spread of daily logs.

INSERT OR IGNORE INTO users (id, created_at, updated_at) VALUES
  ('user_alex01', '2026-06-01T09:00:00Z', '2026-08-20T09:00:00Z'),
  ('user_bri02',  '2026-05-14T14:30:00Z', '2026-08-19T14:30:00Z'),
  ('user_cas03',  '2026-03-22T11:15:00Z', '2026-08-21T11:15:00Z'),
  ('user_dee04',  '2026-08-10T18:45:00Z', '2026-08-10T18:45:00Z'),
  ('user_eli05',  '2026-04-03T08:20:00Z', '2026-08-22T08:20:00Z');

INSERT OR IGNORE INTO profiles (
  user_id, name, email, age, birth_year, cycle_length, period_length, last_period_start,
  goals, track_priorities, period_frequency, health_conditions, birth_control,
  reminder_enabled, reminder_days_before, reminder_time, reminder_message, reminder_sound,
  onboarded, theme, updated_at
) VALUES
  ('user_alex01', 'Alex Chen', 'alex.chen@example.com', 24, 2002, 28, 5, '2026-08-05',
   '["track_symptoms","know_period"]', '["period_flow","cramps","energy"]', 'regular', '[]', NULL,
   1, 2, '09:00', 'Your period may start soon', 'chime',
   1, 'dark', '2026-08-20T09:00:00Z'),

  ('user_bri02', 'Bri Patel', 'bri.patel@example.com', 31, 1995, 30, 4, '2026-08-12',
   '["get_pregnant"]', '["period_flow","sex_life"]', 'regular', '[]', NULL,
   1, 3, '08:00', 'Fertile window coming up', 'gentle',
   1, 'light', '2026-08-19T14:30:00Z'),

  ('user_cas03', 'Cass Rivera', 'cass.rivera@example.com', 42, 1984, 35, 6, '2026-07-30',
   '["manage_perimenopause","track_symptoms"]', '["pms","feelings","skin"]', 'irregular', '["perimenopause","migraines"]', NULL,
   0, NULL, NULL, NULL, NULL,
   1, 'light', '2026-08-21T11:15:00Z'),

  ('user_dee04', 'Dee Okafor', 'dee.okafor@example.com', 19, 2007, 27, 5, '2026-08-08',
   '["know_period"]', '["period_flow"]', 'unknown', '[]', NULL,
   0, NULL, NULL, NULL, NULL,
   1, 'dark', '2026-08-10T18:45:00Z'),

  ('user_eli05', 'Eli Novak', 'eli.novak@example.com', 27, 1999, 32, 7, '2026-07-28',
   '["understand_body","track_symptoms"]', '["cramps","skin","energy"]', 'irregular', '["pcos_pmos"]', 'IUD (hormonal)',
   1, 1, '20:00', 'Log today before bed', 'chime',
   1, 'dark', '2026-08-22T08:20:00Z');

INSERT OR IGNORE INTO logs (user_id, date, flow, mood, symptoms, note, updated_at) VALUES
  ('user_alex01', '2026-08-05', 'medium', '["irritable","tired"]', '["cramps","headache"]', 'First day, took ibuprofen', '2026-08-05T21:00:00Z'),
  ('user_alex01', '2026-08-06', 'heavy',  '["irritable"]',         '["cramps","bloating"]', NULL,                       '2026-08-06T21:00:00Z'),
  ('user_alex01', '2026-08-07', 'heavy',  '["calm"]',              '["fatigue"]',            NULL,                       '2026-08-07T21:00:00Z'),
  ('user_alex01', '2026-08-08', 'medium', '["calm"]',              '[]',                     NULL,                       '2026-08-08T21:00:00Z'),
  ('user_alex01', '2026-08-09', 'light',  '["happy"]',              '[]',                     'Feeling much better',     '2026-08-09T21:00:00Z'),
  ('user_alex01', '2026-08-18', 'none',   '["happy","energetic"]',  '[]',                     NULL,                       '2026-08-18T21:00:00Z'),
  ('user_alex01', '2026-08-19', 'none',   '["calm"]',               '["skin breakout"]',      NULL,                       '2026-08-19T21:00:00Z'),
  ('user_alex01', '2026-08-20', 'none',   '["happy"]',              '[]',                     NULL,                       '2026-08-20T21:00:00Z'),

  ('user_bri02', '2026-08-12', 'medium', '["tired"]',      '["cramps"]',        NULL,                          '2026-08-12T20:00:00Z'),
  ('user_bri02', '2026-08-13', 'medium', '["calm"]',       '["cramps"]',        NULL,                          '2026-08-13T20:00:00Z'),
  ('user_bri02', '2026-08-14', 'light',  '["happy"]',       '[]',                NULL,                          '2026-08-14T20:00:00Z'),
  ('user_bri02', '2026-08-24', 'none',   '["happy","energetic"]', '[]',          'Ovulation day per app estimate', '2026-08-24T20:00:00Z'),
  ('user_bri02', '2026-08-25', 'none',   '["happy"]',       '[]',                NULL,                          '2026-08-25T20:00:00Z'),

  ('user_cas03', '2026-07-30', 'heavy',  '["irritable","anxious"]', '["migraine","hot flashes"]', 'Rough one this month', '2026-07-30T22:00:00Z'),
  ('user_cas03', '2026-07-31', 'heavy',  '["irritable"]',           '["hot flashes","insomnia"]', NULL,                    '2026-07-31T22:00:00Z'),
  ('user_cas03', '2026-08-01', 'medium', '["sad"]',                 '["fatigue"]',                NULL,                    '2026-08-01T22:00:00Z'),
  ('user_cas03', '2026-08-02', 'light',  '["calm"]',                '["hot flashes"]',            NULL,                    '2026-08-02T22:00:00Z'),
  ('user_cas03', '2026-08-14', 'none',   '["anxious"]',             '["hot flashes","skin"]',     'Random hot flashes again', '2026-08-14T22:00:00Z'),
  ('user_cas03', '2026-08-21', 'none',   '["irritable"]',           '["migraine"]',                NULL,                    '2026-08-21T22:00:00Z'),

  ('user_dee04', '2026-08-08', 'light',  '["confused"]', '["cramps"]', 'First time tracking, not sure what counts as light vs medium', '2026-08-08T19:00:00Z'),
  ('user_dee04', '2026-08-09', 'medium', '["tired"]',    '["cramps"]', NULL, '2026-08-09T19:00:00Z'),
  ('user_dee04', '2026-08-10', 'medium', '["calm"]',     '[]',         NULL, '2026-08-10T19:00:00Z'),

  ('user_eli05', '2026-07-28', 'medium', '["irritable"]', '["acne","cramps"]', NULL, '2026-07-28T08:00:00Z'),
  ('user_eli05', '2026-07-29', 'medium', '["tired"]',     '["acne","bloating"]', NULL, '2026-07-29T08:00:00Z'),
  ('user_eli05', '2026-07-30', 'heavy',  '["irritable"]', '["cramps","fatigue"]', 'Heaviest day', '2026-07-30T08:00:00Z'),
  ('user_eli05', '2026-07-31', 'medium', '["calm"]',      '["acne"]', NULL, '2026-07-31T08:00:00Z'),
  ('user_eli05', '2026-08-01', 'light',  '["happy"]',     '[]', NULL, '2026-08-01T08:00:00Z'),
  ('user_eli05', '2026-08-20', 'none',   '["energetic"]', '["acne"]', NULL, '2026-08-20T08:00:00Z'),
  ('user_eli05', '2026-08-21', 'none',   '["happy"]',     '[]', NULL, '2026-08-21T08:00:00Z'),
  ('user_eli05', '2026-08-22', 'none',   '["calm"]',      '["skin breakout"]', 'Logging before bed like the reminder says', '2026-08-22T08:00:00Z');
