import { expect, test } from "@playwright/test";

test.describe("Storefront, Catalog, Auth & SEO", () => {
  test("renders landing page with courses section and pricing tiers", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Courses", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Simple, transparent pricing" })
    ).toBeVisible();
  });

  test("returns 404 for a nonexistent course slug", async ({ page }) => {
    const missingSlug = "__e2e-nonexistent-course-slug-guaranteed-404__";
    await page.goto(`/courses/${missingSlug}`);
    await expect(
      page.getByRole("heading", { name: "404" })
    ).toBeVisible();
  });

  test("renders /courses cleanly with either published courses or empty state and zero YouTube embeds", async ({
    page,
  }) => {
    await page.goto("/courses");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);

    const courseLinks = page.locator('main a[href^="/courses/"]');
    const count = await courseLinks.count();

    if (count > 0) {
      await courseLinks.first().click();
      await expect(page).toHaveURL(/\/courses\/[^/]+$/);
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
        return Array.isArray(data) ? data : [data];
      });
      expect(
        parsedBlocks.some((block) => block["@type"] === "Course")
      ).toBe(true);
    } else {
      await expect(
        page.getByText("No published courses yet")
      ).toBeVisible();
    }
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
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).toContain("/courses");
  });
});
