// OS anuladas: só a contagem por técnico (botão "Anulei"). Alimenta o pódio
// supersticioso das anuladas. Igual aos outros rankings, nunca expõe userId.
import { prisma } from "./prisma";
import { pausedUntilByUser } from "./pausa";
import { startOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "./dates";
import type { RankingEntry } from "./ranking";

export type AnuladasPeriod = "daily" | "weekly" | "monthly";

export function periodRange(type: AnuladasPeriod, reference: Date) {
  if (type === "daily") {
    const d = startOfDay(reference);
    return { gte: d, lte: d };
  }
  if (type === "weekly") return { gte: startOfWeek(reference), lte: endOfWeek(reference) };
  return { gte: startOfMonth(reference), lte: endOfMonth(reference) };
}

// Top 3 de quem mais anulou no período.
export async function getAnuladasRanking(
  currentUserId: string,
  type: AnuladasPeriod,
  reference: Date
): Promise<RankingEntry[]> {
  const groups = await prisma.annulledOrder.groupBy({
    by: ["userId"],
    where: { date: periodRange(type, reference) },
    _count: { _all: true },
    orderBy: { _count: { userId: "desc" } },
    take: 3,
  });
  const userIds = groups.map((g) => g.userId);
  const [profiles, pauses] = await Promise.all([
    prisma.profile.findMany({ where: { userId: { in: userIds } } }),
    pausedUntilByUser(userIds),
  ]);
  const avatars = new Map(profiles.map((p) => [p.userId, p.avatarUrl]));
  return groups.map((g, i) => ({
    position: i + 1,
    orders: g._count._all,
    isMe: g.userId === currentUserId,
    avatarUrl: avatars.get(g.userId) ?? null,
    pausedUntil: pauses.get(g.userId) ?? null,
  }));
}
