// Pausa do técnico: 1 hora em contagem regressiva, visível para todos.
import { send } from "@vercel/queue";
import { prisma } from "./prisma";
import { whoIs } from "./apoio";
import { pushToUser } from "./push";
import { APP_TIME_ZONE } from "./dates";
import { PAUSA_AVISO_MS, PAUSA_MS, type PausaView } from "./pausaConfig";

// Fila que entrega o aviso "falta 1 minuto" na hora certa, mesmo com o app fechado.
// O consumidor é /api/queues/pausa (registrado no vercel.json).
const TOPIC = "pausa-aviso";
export type PausaAvisoMessage = { userId: string; startedAt: number };

export async function listPausas(viewerId: string): Promise<PausaView[]> {
  const rows = await prisma.pause.findMany({
    where: { endsAt: { gt: new Date() } },
    orderBy: { endsAt: "asc" },
  });
  return rows.map((r) => ({
    name: r.name,
    imageUrl: r.imageUrl,
    startedAt: r.startedAt.getTime(),
    endsAt: r.endsAt.getTime(),
    isMine: r.userId === viewerId,
  }));
}

// Para os rankings: fim da pausa (epoch ms) de quem está em pausa agora.
export async function pausedUntilByUser(userIds: string[]): Promise<Map<string, number>> {
  const rows = await prisma.pause.findMany({
    where: { userId: { in: userIds }, endsAt: { gt: new Date() } },
    select: { userId: true, endsAt: true },
  });
  return new Map(rows.map((r) => [r.userId, r.endsAt.getTime()]));
}

// Começa a pausa. Se já está em pausa, não reinicia a contagem.
export async function startPausa(userId: string): Promise<void> {
  const active = await prisma.pause.findFirst({ where: { userId, endsAt: { gt: new Date() } } });
  if (active) return;

  const { name, imageUrl } = await whoIs(userId);
  const startedAt = new Date();
  const data = { name, imageUrl, startedAt, endsAt: new Date(startedAt.getTime() + PAUSA_MS), warnedAt: null };
  await prisma.pause.upsert({ where: { userId }, create: { userId, ...data }, update: data });

  try {
    const message: PausaAvisoMessage = { userId, startedAt: startedAt.getTime() };
    await send(TOPIC, message, {
      delaySeconds: (PAUSA_MS - PAUSA_AVISO_MS) / 1000,
      retentionSeconds: (2 * PAUSA_MS) / 1000,
    });
  } catch (err) {
    // A pausa vale mesmo assim; com o app aberto a própria tela avisa.
    console.error("[pausa] não foi possível agendar o aviso", err);
  }
}

export async function endPausa(userId: string): Promise<void> {
  const now = new Date();
  await prisma.pause.updateMany({ where: { userId, endsAt: { gt: now } }, data: { endsAt: now } });
}

// Chamado pela fila aos 59 minutos. Ignora se o técnico já voltou, se começou outra
// pausa ou se o aviso já saiu (a fila pode entregar a mesma mensagem mais de uma vez).
export async function avisarFimDaPausa({ userId, startedAt }: PausaAvisoMessage): Promise<void> {
  const now = Date.now();
  const where = {
    userId,
    startedAt: new Date(startedAt),
    warnedAt: null,
    endsAt: { gt: new Date(now), lte: new Date(now + PAUSA_AVISO_MS + 15_000) },
  };
  const pausa = await prisma.pause.findFirst({ where });
  if (!pausa) return;
  const claimed = await prisma.pause.updateMany({ where, data: { warnedAt: new Date(now) } });
  if (claimed.count === 0) return;

  const fim = pausa.endsAt.toLocaleTimeString("pt-BR", {
    timeZone: APP_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
  await pushToUser(
    {
      title: "⏰ Falta 1 minuto da sua pausa",
      body: `Sua pausa termina às ${fim}.`,
      tag: "pausa",
      url: "/dashboard",
      urgent: true,
      kind: "pausa",
      badge: "/badge-pausa",
    },
    userId
  );
}
