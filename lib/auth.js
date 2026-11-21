import CredentialsProvider from "next-auth/providers/credentials";
import crypto from "crypto";

const h = (s) => crypto.createHash("sha256").update(String(s)).digest();

export const authOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Admin",
      credentials: { password: { label: "Password", type: "password" } },
      async authorize(creds) {
        const real = process.env.ADMIN_PASSWORD;
        if (!real || !creds?.password) return null;
        // constant-time compare (hash both so lengths match)
        return crypto.timingSafeEqual(h(creds.password), h(real))
          ? { id: "admin", name: "Admin" }
          : null;
      },
    }),
  ],
};
