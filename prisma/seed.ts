/**
 * Creates (or updates) the super admin from environment variables:
 *   SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, SUPER_ADMIN_NAME (optional)
 * Run with: npx prisma db seed
 * Running it again resets the super admin's password to SUPER_ADMIN_PASSWORD.
 */
import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const name = process.env.SUPER_ADMIN_NAME ?? "Super Admin";
  if (!email || !password) {
    throw new Error("Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD before seeding.");
  }

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    // Create through Better Auth so the password is hashed and the account row is correct.
    await auth.api.signUpEmail({ body: { name, email, password } });
    user = await prisma.user.findUniqueOrThrow({ where: { email } });
  } else {
    await prisma.account.updateMany({
      where: { userId: user.id, providerId: "credential" },
      data: { password: await hashPassword(password) },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { role: "SUPER_ADMIN", emailVerified: true, banned: false, name },
  });

  // There is only one super admin: demote any other account that has the role.
  await prisma.user.updateMany({
    where: { role: "SUPER_ADMIN", id: { not: user.id } },
    data: { role: "ADMIN" },
  });

  console.info(`Super admin ready: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
