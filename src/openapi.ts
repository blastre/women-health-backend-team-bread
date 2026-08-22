export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Luna Period Tracker API",
    version: "1.0.0",
    description: "Backend for the Luna period tracker app: version check, and admin data access for the D1 database.",
  },
  servers: [{ url: "/api" }],
  components: {
    securitySchemes: {
      adminKey: { type: "apiKey", in: "header", name: "x-admin-key" },
    },
    schemas: {
      Profile: {
        type: "object",
        properties: {
          user_id: { type: "integer" },
          name: { type: "string", nullable: true },
          email: { type: "string", nullable: true },
          age: { type: "integer", nullable: true },
          birth_year: { type: "integer", nullable: true },
          cycle_length: { type: "integer", nullable: true },
          period_length: { type: "integer", nullable: true },
          last_period_start: { type: "string", nullable: true },
          goals: { type: "string", description: "JSON array" },
          track_priorities: { type: "string", description: "JSON array" },
          period_frequency: { type: "string", enum: ["regular", "irregular", "none", "unknown"], nullable: true },
          health_conditions: { type: "string", description: "JSON array" },
          birth_control: { type: "string", nullable: true },
          reminder_enabled: { type: "integer", enum: [0, 1] },
          reminder_days_before: { type: "integer", nullable: true },
          reminder_time: { type: "string", nullable: true },
          reminder_message: { type: "string", nullable: true },
          reminder_sound: { type: "string", nullable: true },
          onboarded: { type: "integer", enum: [0, 1] },
          theme: { type: "string", enum: ["light", "dark"], nullable: true },
          updated_at: { type: "string" },
        },
      },
      Log: {
        type: "object",
        properties: {
          id: { type: "integer" },
          user_id: { type: "integer" },
          date: { type: "string", example: "2026-08-05" },
          flow: { type: "string", enum: ["none", "light", "medium", "heavy"], nullable: true },
          mood: { type: "string", description: "JSON array" },
          symptoms: { type: "string", description: "JSON array" },
          note: { type: "string", nullable: true },
          updated_at: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/users": {
      post: {
        summary: "Register a new install (called once by the app after onboarding)",
        tags: ["Users"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "age", "cycleLength", "periodLength", "lastPeriodStart", "goals", "onboarded"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", nullable: true },
                  age: { type: "integer" },
                  birthYear: { type: "integer", nullable: true },
                  cycleLength: { type: "integer" },
                  periodLength: { type: "integer" },
                  lastPeriodStart: { type: "string", example: "2026-08-05" },
                  goals: {
                    type: "array",
                    items: {
                      type: "string",
                      enum: ["know_period", "understand_body", "track_symptoms", "gather_symptoms", "get_pregnant", "im_pregnant", "manage_perimenopause", "none"],
                    },
                  },
                  trackPriorities: {
                    type: "array",
                    items: { type: "string", enum: ["period_flow", "pms", "feelings", "energy", "sex_life", "skin", "cramps"] },
                  },
                  periodFrequency: { type: "string", enum: ["regular", "irregular", "none", "unknown"], nullable: true },
                  healthConditions: {
                    type: "array",
                    items: { type: "string", enum: ["endometriosis", "adenomyosis", "pmos_pcos", "perimenopause", "poi", "migraines"] },
                  },
                  birthControl: { type: "string", nullable: true },
                  reminderEnabled: { type: "boolean" },
                  reminderDaysBefore: { type: "integer", nullable: true },
                  reminderTime: { type: "string", nullable: true },
                  reminderMessage: { type: "string", nullable: true },
                  reminderSound: { type: "string", nullable: true },
                  onboarded: { type: "boolean" },
                  theme: { type: "string", enum: ["light", "dark"], nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Created user id + profile" },
          400: { description: "Missing required field(s)" },
        },
      },
    },
    "/users/by-email": {
      get: {
        summary: "Look up a userId by account email (recovery when the app lost its stored id)",
        tags: ["Users"],
        parameters: [{ name: "email", in: "query", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "{ userId }" }, 404: { description: "No account with that email" } },
      },
    },
    "/users/{id}/profile": {
      get: {
        summary: "Get the app's own profile",
        tags: ["Users"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Profile" }, 404: { description: "Not found" } },
      },
      patch: {
        summary: "Update the app's own profile field values",
        tags: ["Users"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", description: "Any subset of the UserProfile fields (camelCase)", additionalProperties: true },
            },
          },
        },
        responses: { 200: { description: "Updated profile" }, 404: { description: "Not found" }, 409: { description: "Email already taken" } },
      },
    },
    "/users/{id}/logs": {
      get: {
        summary: "Get the app's own daily logs",
        tags: ["Users"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Log list" } },
      },
    },
    "/users/{id}/logs/{date}": {
      put: {
        summary: "Create or update a log entry for a given day",
        tags: ["Users"],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "integer" } },
          { name: "date", in: "path", required: true, schema: { type: "string", example: "2026-08-05" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  flow: { type: "string", enum: ["none", "light", "medium", "heavy"] },
                  mood: { type: "array", items: { type: "string" } },
                  symptoms: { type: "array", items: { type: "string" } },
                  note: { type: "string" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Created/updated log entry" }, 400: { description: "Invalid id or date" } },
      },
    },
    "/version": {
      get: {
        summary: "Get the current published app version",
        tags: ["Version"],
        responses: {
          200: {
            description: "Current version info",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    version: { type: "string" },
                    minSupportedVersion: { type: "string" },
                    updatedAt: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/admin/version/bump": {
      post: {
        summary: "Bump the app version (admin)",
        tags: ["Version"],
        security: [{ adminKey: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["version"],
                properties: {
                  version: { type: "string", example: "1.1.0" },
                  minSupportedVersion: { type: "string", example: "1.0.0" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Updated version info" } },
      },
    },
    "/admin/schema": {
      get: {
        summary: "List tables/indexes and their CREATE statements",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        responses: { 200: { description: "Schema objects" } },
      },
    },
    "/admin/query": {
      post: {
        summary: "Run a single SELECT/INSERT/UPDATE/DELETE statement (no DDL)",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["sql"],
                properties: {
                  sql: { type: "string", example: "SELECT * FROM users LIMIT 5" },
                  params: { type: "array", items: {} },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Query results" }, 400: { description: "Rejected (DDL or invalid SQL)" } },
      },
    },
    "/admin/users": {
      get: {
        summary: "List all users with a profile summary",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        responses: { 200: { description: "User list" } },
      },
    },
    "/admin/users/{id}": {
      get: {
        summary: "Get a user's full profile and logs",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "User, profile, logs" }, 404: { description: "Not found" } },
      },
    },
    "/admin/users/{id}/profile": {
      patch: {
        summary: "Update profile field values (schema is fixed)",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", description: "Any subset of editable Profile columns", additionalProperties: true },
            },
          },
        },
        responses: { 200: { description: "Updated profile" }, 404: { description: "Not found" } },
      },
    },
    "/admin/logs/{id}": {
      patch: {
        summary: "Update a log entry's field values (flow, mood, symptoms, note)",
        tags: ["Admin"],
        security: [{ adminKey: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  flow: { type: "string", enum: ["none", "light", "medium", "heavy"] },
                  mood: { type: "array", items: { type: "string" } },
                  symptoms: { type: "array", items: { type: "string" } },
                  note: { type: "string" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Updated log entry" }, 404: { description: "Not found" } },
      },
    },
  },
};
