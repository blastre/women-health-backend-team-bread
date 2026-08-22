import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./types";
import { rateLimit } from "./middleware/rateLimit";
import { adminAuth } from "./middleware/adminAuth";
import { versionRoute, versionAdminRoute } from "./routes/version";
import { adminRoute } from "./routes/admin";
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

// Admin: auth required, then a stricter rate limit.
app.use("/api/admin/*", adminAuth);
app.use("/api/admin/*", rateLimit(30, 60, "admin"));
app.route("/api/admin", versionAdminRoute);
app.route("/api/admin", adminRoute);

app.notFound((c) => c.json({ error: "not_found" }, 404));

export default app;
