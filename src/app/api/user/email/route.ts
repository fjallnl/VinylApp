import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getRateLimitLimit, getRateLimitWindowMs, isRateLimitDisabled } from "@/lib/rate-limit";
import { requestEmailChange } from "@/lib/email-change";
import { MailerConfigurationError } from "@/lib/mailer";

const schema = z.object({
  newEmail: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rate = checkRateLimit(
    `email-change:user:${session.user.id}`,
    getRateLimitLimit("EMAIL_VERIFICATION_RESEND_EMAIL_LIMIT", 5),
    getRateLimitWindowMs("EMAIL_VERIFICATION_RESEND_EMAIL_WINDOW_SECONDS", 3600),
    { disabled: isRateLimitDisabled() }
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { newEmail, password } = parsed.data;

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, passwordHash: true },
  });

  if (!user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }
  if (newEmail === user.email.toLowerCase()) {
    return NextResponse.json({ error: "This is already your email address" }, { status: 400 });
  }

  const taken = await prisma.user.findFirst({
    where: { email: { equals: newEmail, mode: "insensitive" } },
    select: { id: true },
  });
  if (taken) return NextResponse.json({ error: "This email address is already in use" }, { status: 409 });

  try {
    await requestEmailChange(user, newEmail);
  } catch (error) {
    if (error instanceof MailerConfigurationError) {
      console.error("[user/email] mailer configuration error:", error.message);
      return NextResponse.json(
        { error: "Email is temporarily unavailable. Please try again later." },
        { status: 503 }
      );
    }
    throw error;
  }

  return NextResponse.json({ message: `Check ${newEmail} for a confirmation link.` }, { status: 202 });
}
