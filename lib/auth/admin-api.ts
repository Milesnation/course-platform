import { NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import type { UserProfile } from "@/db/schema";

export async function requireAdminApi(): Promise<
  | { ok: true; profile: UserProfile }
  | { ok: false; response: NextResponse }
> {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (profile.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, profile };
}
