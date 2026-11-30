import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { confirmEmailChange } from "@/lib/email-change";

const schema = z.object({ token: z.string().min(1) });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const result = await confirmEmailChange(parsed.data.token, session.user.id);
  if (result === "taken") {
    return NextResponse.json({ error: "This email address is already in use" }, { status: 409 });
  }
  if (result === "invalid") {
    return NextResponse.json({ error: "This confirmation link is invalid or expired." }, { status: 400 });
  }
  return NextResponse.json({ message: "Email address updated." });
}
