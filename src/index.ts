import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./types";
import { rateLimit } from "./middleware/rateLimit";
import { adminAuth } from "./middleware/adminAuth";
import { versionRoute, versionAdminRoute } from "./routes/version";
import { adminRoute } from "./routes/admin";
import { usersRoute } from "./routes/users";
import { openApiSpec } from "./openapi";
import { swaggerUiHtml } from "./swaggerUi";

const app = new Hono<AppEnv>();

app.use("/api/*", cors());

app.get("/", (c) => c.redirect("/api"));
app.get("/api", (c) => c.html(swaggerUiHtml));
app.get("/api/docs", (c) => c.html(swaggerUiHtml));
app.get("/api/openapi.json", (c) => c.json(openApiSpec));

app.get("/api/health", (c) => c.json({ ok: true }));

// Public, generously rate limited.
app.use("/api/version", rateLimit(60, 60, "public"));
app.route("/api", versionRoute);

// Public: app registers a new install. Tighter limit — this writes rows.
app.use("/api/users", rateLimit(10, 60, "create-user"));
// Public: recover userId by email. Tighter limit — guards against email enumeration.
app.use("/api/users/by-email", rateLimit(20, 60, "user-lookup"));
// Public, userId-scoped: the app's own profile/logs, no admin key needed.
app.use("/api/users/:id/profile", rateLimit(60, 60, "public"));
app.use("/api/users/:id/logs", rateLimit(60, 60, "public"));
app.use("/api/users/:id/logs/:date", rateLimit(60, 60, "public"));
app.route("/api", usersRoute);

// Admin: auth required, then a stricter rate limit.
app.use("/api/admin/*", adminAuth);
app.use("/api/admin/*", rateLimit(30, 60, "admin"));
app.route("/api/admin", versionAdminRoute);
app.route("/api/admin", adminRoute);

app.notFound((c) => c.json({ error: "not_found" }, 404));

export default app;
