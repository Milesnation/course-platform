import "dotenv/config";
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required in .env");
}

export default defineConfig({
  out: "./db/migrations",
  schema: "./db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  // Keep Drizzle scoped strictly to public schema so Neon Auth's `neon_auth` schema stays untouched
  schemaFilter: ["public"],
  strict: true,
  verbose: true,
});
