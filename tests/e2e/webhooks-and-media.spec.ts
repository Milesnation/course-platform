import { expect, test } from "@playwright/test";

test.describe("Webhooks, Media Signing Security & Catalog Flows", () => {
  test("rejects unsigned or forged Polar webhook deliveries", async ({
    request,
  }) => {
    const res = await request.post("/api/webhooks/polar", {
      headers: {
        "content-type": "application/json",
        "webhook-id": "msg_forged_e2e_test",
        "webhook-timestamp": String(Math.floor(Date.now() / 1000)),
        "webhook-signature": "v1,Zm9yZ2VkLXNpZ25hdHVyZQ==",
      },
      data: JSON.stringify({
        type: "order.paid",
        data: { id: "ord_forged" },
      }),
    });

    // 403 when POLAR_WEBHOOK_SECRET is set, or 503 if unset in CI — never 2xx.
    expect([403, 503]).toContain(res.status());
  });

  test("rejects unsigned or forged ImageKit webhook deliveries", async ({
    request,
  }) => {
    const res = await request.post("/api/webhooks/imagekit", {
      headers: {
        "content-type": "application/json",
        "webhook-signature": "sha256=deadbeef",
      },
      data: JSON.stringify({
        type: "video.transformation.completed",
        data: { filePath: "/private/videos/test/test/video.mp4" },
      }),
    });

    // 403 when IMAGEKIT_WEBHOOK_SECRET is set, or 503 if unset in CI — never 2xx.
    expect([403, 503]).toContain(res.status());
  });

  test("validates /api/media/sign-video inputs and rejects unknown lessons", async ({
    request,
  }) => {
    const badIdRes = await request.post("/api/media/sign-video", {
      data: { lessonId: "not-a-uuid" },
    });
    expect([400, 503]).toContain(badIdRes.status());

    const missingLessonRes = await request.post("/api/media/sign-video", {
      data: {
        lessonId: "00000000-0000-4000-8000-000000000000",
        url: "https://evil.example.com/private/videos/other.mp4",
      },
    });
    expect([404, 503]).toContain(missingLessonRes.status());
  });

  test("returns 404 for nonexistent private attachment downloads", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/media/download/00000000-0000-4000-8000-000000000000"
    );
    expect(res.status()).toBe(404);
  });

  test("courses catalog renders searchable courses and links to sales pages", async ({
    page,
  }) => {
    await page.goto("/courses");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const firstCourseLink = page.locator('a[href^="/courses/"]').first();
    await expect(firstCourseLink).toBeVisible();
  });

  test("clicking a buy CTA while logged out routes visitor to /sign-in", async ({
    page,
  }) => {
    await page.goto("/courses/fullstack-nextjs-architecture");
    const buyButton = page
      .getByRole("button", { name: /Buy Course|Subscribe|Get Lifetime/i })
      .first();
    await expect(buyButton).toBeVisible();
    await buyButton.click();
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
