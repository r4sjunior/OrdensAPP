import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { reverseGeocode } from "@/lib/geocode";

export const dynamic = "force-dynamic";

// GET /api/geocode?lat=..&lng=.. -> endereço aproximado (usado na Resoluta)
export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "Coordenadas inválidas" }, { status: 400 });
  }
  return NextResponse.json(await reverseGeocode(lat, lng));
}
