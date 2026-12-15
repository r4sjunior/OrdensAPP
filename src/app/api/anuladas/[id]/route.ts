import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// DELETE /api/anuladas/:id -> desfaz uma anulação lançada por engano (só a própria)
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const item = await prisma.annulledOrder.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== userId) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }
  await prisma.annulledOrder.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
