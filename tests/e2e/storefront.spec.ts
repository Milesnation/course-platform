import { expect, test } from "@playwright/test";

test.describe("Storefront, Preview Gating, Auth & SEO", () => {
  test("renders landing page with courses and pricing tiers", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Courses", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Simple, transparent pricing" })
    ).toBeVisible();
  });

  test("course sales page renders curriculum and Course JSON-LD", async ({ page }) => {
    await page.goto("/courses/fullstack-nextjs-architecture");
    await expect(
      page.getByRole("heading", { name: /Production Next\.js & Postgres/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Course curriculum" })
    ).toBeVisible();

    const jsonLdScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();

    const parsedBlocks = jsonLdScripts.flatMap((raw) => {
      if (!raw.trim()) return [];
      const data = JSON.parse(raw) as
        | Record<string, unknown>
        | Array<Record<string, unknown>>;
      if (Array.isArray(data)) return data;
      if (Array.isArray(data["@graph"])) {
        return data["@graph"] as Array<Record<string, unknown>>;
      }
      return [data];
    });

    const courseJsonLd = parsedBlocks.find(
      (block) =>
        block["@type"] === "Course" ||
        (Array.isArray(block["@type"]) && block["@type"].includes("Course"))
    );

    expect(
      courseJsonLd,
      'Expected a JSON-LD script block with "@type": "Course"'
    ).toBeDefined();

    const offers = courseJsonLd?.offers;
    const offerList = Array.isArray(offers) ? offers : offers ? [offers] : [];
    const hasOffer = offerList.some(
      (offer) =>
        typeof offer === "object" &&
        offer !== null &&
        (offer as Record<string, unknown>)["@type"] === "Offer"
    );
    expect(
      hasOffer,
      'Expected the Course JSON-LD block to include an "@type": "Offer" entry'
    ).toBe(true);
  });

  test("logged-out visitor can watch free preview lesson and hits paywall on paid lesson", async ({
    page,
  }) => {
    // Free preview lesson
    const meResponsePromise = page
      .waitForResponse((res) => res.url().includes("/api/me"), {
        timeout: 10_000,
      })
      .catch(() => null);
    await page.goto(
      "/courses/fullstack-nextjs-architecture/lessons/course-architecture-overview"
    );
    await meResponsePromise;
    await expect(page.getByText("Free Preview").first()).toBeVisible();
    await expect(page.locator("main video, main iframe").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Lesson notes" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Unlock this lesson" })
    ).toHaveCount(0);

    // Locked paid lesson
    await page.goto(
      "/courses/fullstack-nextjs-architecture/lessons/cache-components-and-suspense"
    );
    await expect(
      page.getByRole("heading", { name: "Unlock this lesson" })
    ).toBeVisible();
    await expect(
      page.getByText("Lesson notes and resources are locked")
    ).toBeVisible();
  });

  test("redirects unauthenticated visitors away from /admin/courses", async ({
    page,
  }) => {
    await page.goto("/admin/courses");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("serves valid robots.txt and sitemap.xml", async ({ request }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.ok()).toBe(true);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Disallow: /admin");
    expect(robotsText).toContain("Sitemap:");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.ok()).toBe(true);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/courses/");
  });
});
