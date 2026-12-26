import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/polar";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/courses", "/courses/"],
        disallow: [
          "/admin",
          "/admin/",
          "/dashboard",
          "/account",
          "/api/",
          "/checkout",
          "/sign-in",
          "/sign-up",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
