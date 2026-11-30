import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { composeDisplayName } from "@/lib/user-name";

const namePart = z.string().trim().max(100).transform((value) => value || null).nullable();

const profileSchema = z.object({
  firstName: namePart,
  middleName: namePart,
  lastName: namePart,
});

const profileSelect = { email: true, firstName: true, middleName: true, lastName: true } as const;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id }, select: profileSelect });
  return NextResponse.json(user);
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = profileSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { ...parsed.data, name: composeDisplayName(parsed.data) },
    select: profileSelect,
  });

  return NextResponse.json(user);
}
