import { ImageResponse } from "next/og";

// Igual aos outros ícones (/badge-sos): o gerador de imagem em Node falha no build local do Windows.
export const runtime = "edge";

// Ícone pequeno da barra de status do Android na notificação da pausa: o símbolo ⏸
// branco em fundo transparente (o Android usa só o contorno).
export async function GET() {
  const bar = { width: 22, height: 64, borderRadius: 6, background: "white" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <div style={bar} />
        <div style={bar} />
      </div>
    ),
    { width: 96, height: 96 }
  );
}
