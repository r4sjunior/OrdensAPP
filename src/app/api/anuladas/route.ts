import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { todayISO } from "@/lib/dates";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/anuladas?date=YYYY-MM-DD -> anulações do usuário logado nesse dia
export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const date = new URL(req.url).searchParams.get("date") ?? todayISO();
  if (!ISO.test(date)) return NextResponse.json({ error: "Data inválida" }, { status: 400 });

  const list = await prisma.annulledOrder.findMany({
    where: { userId, date: new Date(`${date}T00:00:00.000Z`) },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(list);
}

// POST /api/anuladas { date?: "YYYY-MM-DD" } -> conta +1 OS anulada
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const dateStr: string = body?.date ?? todayISO();
  if (!ISO.test(dateStr) || dateStr > todayISO()) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }

  const created = await prisma.annulledOrder.create({
    data: { userId, date: new Date(`${dateStr}T00:00:00.000Z`) },
  });
  return NextResponse.json(created, { status: 201 });
}
