export { default } from "next-auth/middleware";
// protect everything except login + auth routes + static assets
export const config = {
  matcher: ["/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)"],
};
