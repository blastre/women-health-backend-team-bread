export type Bindings = {
  DB: D1Database;
  ADMIN_KEY: string;
};

export type AppEnv = {
  Bindings: Bindings;
};
