import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/sign-in",
  publicRoutes: [
    "/",
    "/courses",
    "/robots.txt",
    "/sitemap.xml",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/api/me",
    "/api/media/download",
    "/api/media/sign-video",
    "/api/webhooks/polar",
    "/api/webhooks/imagekit",
  ],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/|videos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico)$).*)",
  ],
};
