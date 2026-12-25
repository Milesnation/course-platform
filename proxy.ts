import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/sign-in",
  publicRoutes: [
    "/",
    "/courses",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/api/me",
    "/api/media/download",
  ],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|videos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico)$).*)",
  ],
};
