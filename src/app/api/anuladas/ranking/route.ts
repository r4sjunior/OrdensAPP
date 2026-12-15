import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAnuladasRanking } from "@/lib/anuladas";
import { today } from "@/lib/dates";

// GET /api/anuladas/ranking?type=daily|weekly|monthly&date=YYYY-MM-DD -> top 3 das anuladas
export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  if (type !== "daily" && type !== "weekly" && type !== "monthly") {
    return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
  }
  const dateParam = searchParams.get("date") ?? "";
  const reference = /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
    ? new Date(`${dateParam}T00:00:00.000Z`)
    : today();
  if (Number.isNaN(reference.getTime())) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }
  return NextResponse.json({ entries: await getAnuladasRanking(userId, type, reference) });
}
