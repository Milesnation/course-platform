import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not defined. Check your .env file or hosting environment variables."
    );
  }
  const sql = neon(url);
  return drizzle({ client: sql, schema });
}

type DbInstance = ReturnType<typeof createDb>;

const globalForDb = globalThis as unknown as {
  __coursePlatformDb?: DbInstance;
};

export function getDb(): DbInstance {
  if (!globalForDb.__coursePlatformDb) {
    globalForDb.__coursePlatformDb = createDb();
  }
  return globalForDb.__coursePlatformDb;
}

export const db = new Proxy({} as DbInstance, {
  get(_target, prop, receiver) {
    const instance = getDb();
    return Reflect.get(instance, prop, receiver);
  },
});
