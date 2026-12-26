import { handleCallback } from "@vercel/queue";
import { avisarFimDaPausa, type PausaAvisoMessage } from "@/lib/pausa";

export const dynamic = "force-dynamic";

const consume = handleCallback<PausaAvisoMessage>((message) => avisarFimDaPausa(message), {
  // Depois de poucas tentativas o aviso já perdeu a hora: desiste.
  retry: (_error, metadata) => (metadata.deliveryCount >= 4 ? { acknowledge: true } : { afterSeconds: 5 }),
});

// Consumidor da fila "pausa-aviso" (vercel.json): manda o push quando falta 1 minuto.
export async function POST(req: Request) {
  return consume(req);
}
