import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your password",
        text: `Hi ${user.name},\n\nOpen this link to choose a new password:\n${url}\n\nThe link expires in one hour. If you didn't ask for this, ignore this email.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirm your email",
        text: `Hi ${user.name},\n\nWelcome to PLM Academy. Open this link to confirm your email:\n${url}`,
      });
    },
  },
  user: {
    additionalFields: {
      // input: false means a user can never set these through sign-up or profile updates.
      role: { type: "string", input: false, defaultValue: "USER" },
      banned: { type: "boolean", input: false, defaultValue: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { banned: true },
          });
          if (user?.banned) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been deactivated. Contact an administrator.",
            });
          }
        },
      },
    },
  },
  // nextCookies must be the last plugin: it sets cookies from server actions.
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
