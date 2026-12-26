import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { endPausa, listPausas, startPausa } from "@/lib/pausa";
import { publishApoio } from "@/lib/realtime";

export const dynamic = "force-dynamic";

const naoAutenticado = () => NextResponse.json({ error: "Não autenticado" }, { status: 401 });

async function lista(userId: string) {
  return NextResponse.json({ pausas: await listPausas(userId), serverNow: Date.now() });
}

// GET /api/pausa -> quem está em pausa agora
export async function GET() {
  const { userId } = await auth();
  if (!userId) return naoAutenticado();
  return lista(userId);
}

// POST /api/pausa -> o técnico logado entra em pausa por 1 hora
export async function POST() {
  const { userId } = await auth();
  if (!userId) return naoAutenticado();
  await startPausa(userId);
  await publishApoio({ type: "pausa" });
  return lista(userId);
}

// DELETE /api/pausa -> volta da pausa antes do fim
export async function DELETE() {
  const { userId } = await auth();
  if (!userId) return naoAutenticado();
  await endPausa(userId);
  await publishApoio({ type: "pausa" });
  return lista(userId);
}
