import { prisma } from "@/lib/prisma";
import { deleteUnreferencedCovers } from "@/lib/cover";

// Deletes a user (records and wantlist cascade), then the cover objects
// no other record still points at
export async function deleteUserWithCovers(userId: string) {
  const records = await prisma.record.findMany({
    where: { userId, coverImage: { not: null } },
    select: { coverImage: true },
  });

  await prisma.user.delete({ where: { id: userId } });
  await deleteUnreferencedCovers(records.map((r) => r.coverImage));
}
