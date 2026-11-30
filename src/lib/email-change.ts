import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getTokenTtlMs, hashVerificationToken } from "@/lib/email-verification";
import { buildEmailChangeUrl, sendEmailChangeConfirmation, sendEmailChangeNotice } from "@/lib/mailer";

const TOKEN_BYTES = 32;

type EmailChangeUser = { id: string; email: string; name: string | null };

// Sends a confirmation link to the new address and a notice to the current one.
// The email only changes once the link is confirmed.
export async function requestEmailChange(user: EmailChangeUser, newEmail: string) {
  const now = new Date();

  await prisma.emailChangeToken.updateMany({
    where: { userId: user.id, consumedAt: null },
    data: { consumedAt: now },
  });

  const rawToken = randomBytes(TOKEN_BYTES).toString("base64url");
  await prisma.emailChangeToken.create({
    data: {
      userId: user.id,
      newEmail,
      tokenHash: hashVerificationToken(rawToken),
      expiresAt: new Date(now.getTime() + getTokenTtlMs()),
    },
  });

  await sendEmailChangeConfirmation({
    to: newEmail,
    name: user.name,
    verificationUrl: buildEmailChangeUrl(rawToken),
  });
  await sendEmailChangeNotice({ to: user.email, name: user.name });
}

export type EmailChangeResult = "changed" | "invalid" | "taken";

export async function confirmEmailChange(rawToken: string, userId: string): Promise<EmailChangeResult> {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const token = await tx.emailChangeToken.findUnique({
      where: { tokenHash: hashVerificationToken(rawToken) },
      select: { id: true, userId: true, newEmail: true, consumedAt: true, expiresAt: true },
    });

    if (!token || token.userId !== userId || token.consumedAt || token.expiresAt <= now) {
      return "invalid";
    }

    const consumed = await tx.emailChangeToken.updateMany({
      where: { id: token.id, consumedAt: null },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) return "invalid";

    const taken = await tx.user.findFirst({
      where: { email: { equals: token.newEmail, mode: "insensitive" }, id: { not: userId } },
      select: { id: true },
    });
    if (taken) return "taken";

    await tx.user.update({
      where: { id: userId },
      data: { email: token.newEmail, emailVerified: now },
    });

    return "changed";
  });
}
