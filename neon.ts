import { defineConfig } from "@neon/config/v1";

/**
 * Production needs our own Google app and mailer. Without these set, a branch
 * uses Neon's shared ones, which are fine for development only.
 *
 *   neon deploy --env .env.local
 */
const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  RESEND_API_KEY,
  AUTH_EMAIL_FROM,
} = process.env;

export default defineConfig({
  auth: {
    appName: "useLayouts",
    trustedOrigins: ["https://uselayouts.com", "https://www.uselayouts.com"],
    // Sign-in is Google or an emailed link. Password sign-up does not verify
    // the address, so leaving it on would let anyone claim someone else's.
    emailAndPassword: { enabled: false },
    socialProviders: {
      google:
        GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
          ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
          : true,
    },
    emailProvider:
      RESEND_API_KEY && AUTH_EMAIL_FROM
        ? {
            host: "smtp.resend.com",
            port: 465,
            username: "resend",
            password: RESEND_API_KEY,
            senderEmail: AUTH_EMAIL_FROM,
            senderName: "useLayouts",
          }
        : "shared",
    plugins: {
      magicLink: { enabled: true, expiresIn: 3600 },
      organization: false,
    },
  },
  buckets: {
    uploads: { access: "private" },
  },
});
