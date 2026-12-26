import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { listAdminUsersFromDb } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";

export async function GET() {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const users = await listAdminUsersFromDb();
    return NextResponse.json({ users });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/admin/users failed:", error);
    return NextResponse.json(
      { error: "Failed to load users directory." },
      { status: 500 }
    );
  }
}
