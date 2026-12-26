// Regras da pausa usadas no servidor e na tela (sem prisma, para poder ir ao navegador).
export const PAUSA_MS = 60 * 60 * 1000;
export const PAUSA_AVISO_MS = 60 * 1000; // avisa quando falta isto

export type PausaView = {
  name: string;
  imageUrl: string;
  startedAt: number; // epoch ms (relógio do servidor)
  endsAt: number;
  isMine: boolean;
};

// Contagem regressiva: 1:00:00, 59:59, 00:09…
export function formatRestante(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
