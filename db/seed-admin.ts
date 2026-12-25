import "dotenv/config";
import { eq, sql } from "drizzle-orm";
import { getDb } from "./index";
import { userProfiles } from "./schema";

interface NeonAuthUserRow {
  id: string;
  email: string;
  emailVerified: boolean;
}

function parseExplicitUserId(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--user-id" && argv[i + 1]) {
      return argv[i + 1].trim();
    }
    if (arg.startsWith("--user-id=")) {
      const value = arg.slice("--user-id=".length).trim();
      if (value) return value;
    }
  }
  return process.env.ADMIN_USER_ID?.trim() || undefined;
}

async function promoteAdmin() {
  const explicitUserId = parseExplicitUserId(process.argv.slice(2));
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!explicitUserId && !email) {
    console.error(
      "Provide --user-id <auth-user-id> (or ADMIN_USER_ID) or set ADMIN_EMAIL in .env before running db:seed-admin."
    );
    process.exit(1);
  }

  const db = getDb();
  let targetAuthUser: NeonAuthUserRow | undefined;

  if (explicitUserId) {
    const result = await db.execute(sql`
      SELECT id::text AS id, email, "emailVerified" AS "emailVerified"
      FROM neon_auth."user"
      WHERE id::text = ${explicitUserId}
      LIMIT 1
    `);
    const rows = (result.rows ?? []) as unknown as NeonAuthUserRow[];
    targetAuthUser = rows[0];

    if (!targetAuthUser) {
      console.error(
        `No Neon Auth user found with id "${explicitUserId}". Verify the Auth user ID and try again.`
      );
      process.exit(1);
    }
  } else {
    const result = await db.execute(sql`
      SELECT id::text AS id, email, "emailVerified" AS "emailVerified"
      FROM neon_auth."user"
      WHERE lower(email) = ${email!}
    `);
    const rows = (result.rows ?? []) as unknown as NeonAuthUserRow[];

    if (rows.length === 0) {
      console.log(
        `No Neon Auth user found yet for ${email}. Sign up and verify your email in the app, then re-run npm run db:seed-admin.`
      );
      process.exit(0);
    }

    const verifiedRows = rows.filter((row) => row.emailVerified === true);
    if (verifiedRows.length === 0) {
      console.error(
        `Refusing to promote unverified Neon Auth account(s) for ${email}. ` +
          `Verify email ownership first, or explicitly select the target Auth user ID via ` +
          `"npm run db:seed-admin -- --user-id <auth-user-id>".`
      );
      process.exit(1);
    }

    if (verifiedRows.length > 1) {
      console.error(
        `Multiple verified Neon Auth users match ${email}. Explicitly pass --user-id <auth-user-id>.`
      );
      process.exit(1);
    }

    targetAuthUser = verifiedRows[0];
  }

  const existing = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.id, targetAuthUser.id),
  });

  if (!existing) {
    console.log(
      `No user_profiles row found yet for ${targetAuthUser.email} (${targetAuthUser.id}). ` +
        `Sign in once in the app so the profile is created, then re-run npm run db:seed-admin.`
    );
    process.exit(0);
  }

  await db
    .update(userProfiles)
    .set({ role: "admin", updatedAt: new Date() })
    .where(eq(userProfiles.id, existing.id));

  console.log(
    `Promoted ${existing.email} (${existing.id}) to role = 'admin'.`
  );
}

promoteAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Admin promotion failed:", err);
    process.exit(1);
  });
