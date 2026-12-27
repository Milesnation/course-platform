import { expect, test } from "@playwright/test";

test.describe("Auth Pages, Route Guards, API Auth & Security Headers", () => {
  test("renders sign-in, sign-up, and forgot-password pages with noindex metadata", async ({
    page,
  }) => {
    for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
      await page.goto(path);
      await expect(page.getByRole("heading").first()).toBeVisible();

      const robotsMeta = await page
        .locator('meta[name="robots"]')
        .getAttribute("content");
      expect(robotsMeta, `Expected noindex meta tag on ${path}`).toContain(
        "noindex"
      );
    }

    await page.goto("/sign-in");
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();
  });

  test("marks lesson player pages as noindex", async ({ page }) => {
    await page.goto(
      "/courses/fullstack-nextjs-architecture/lessons/course-architecture-overview"
    );
    const robotsMeta = await page
      .locator('meta[name="robots"]')
      .getAttribute("content");
    expect(robotsMeta).toContain("noindex");
  });

  test("redirects unauthenticated visitors away from protected student & admin routes", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/dashboard",
      "/account",
      "/admin",
      "/admin/courses",
      "/admin/users",
    ]) {
      await page.goto(protectedPath);
      await expect(
        page,
        `Expected ${protectedPath} to redirect unauthenticated visitor to /sign-in`
      ).toHaveURL(/\/sign-in/);
    }
  });

  test("denies unauthenticated calls to all private and admin API endpoints", async ({
    request,
  }) => {
    const protectedEndpoints: Array<{
      method: "GET" | "POST" | "DELETE";
      path: string;
      data?: Record<string, unknown>;
    }> = [
      { method: "POST", path: "/api/progress", data: { courseSlug: "a", lessonSlug: "b", watchedSeconds: 10 } },
      { method: "POST", path: "/api/polar/checkout", data: { plan: "monthly" } },
      { method: "POST", path: "/api/polar/portal" },
      { method: "DELETE", path: "/api/account/delete", data: {} },
      { method: "GET", path: "/api/admin/courses" },
      { method: "POST", path: "/api/admin/courses", data: { title: "Unauthorized" } },
      { method: "GET", path: "/api/admin/users" },
      { method: "POST", path: "/api/admin/imagekit-auth", data: { intent: "thumbnail" } },
      { method: "POST", path: "/api/admin/polar/sync-product", data: { courseId: "00000000-0000-4000-8000-000000000000", polarProductId: "prod_123" } },
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await request.fetch(endpoint.path, {
        method: endpoint.method,
        data: endpoint.data,
        maxRedirects: 0,
      });

      expect(
        [302, 307, 401, 403],
        `Expected ${endpoint.method} ${endpoint.path} to deny unauthenticated caller, got ${res.status()}`
      ).toContain(res.status());
    }
  });

  test("serves hardened security headers on storefront responses", async ({
    request,
  }) => {
    const res = await request.get("/");
    expect(res.ok()).toBe(true);
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res.headers()["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(res.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  });
});
