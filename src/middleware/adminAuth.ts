import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

export const adminAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const key = c.req.header("x-admin-key");
  if (!key || key !== c.env.ADMIN_KEY) {
    return c.json({ error: "unauthorized", message: "Missing or invalid x-admin-key header." }, 401);
  }
  await next();
};
