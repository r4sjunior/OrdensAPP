// Horário do APOIO DROP e do mapa da equipe (Brasília): segunda a sexta das 08:00 às 18:00,
// sábado e domingo das 08:00 às 17:00. Fora disso não dá para pedir apoio nem compartilhar a
// localização, e pedido aberto sem atendimento expira no fim do horário do dia.
import { todayISO } from "./dates";

export const APOIO_START = "08:00";
const APOIO_END_SEMANA = "18:00";
const APOIO_END_FIM_DE_SEMANA = "17:00";
export const APOIO_HORARIO = "das 08:00 às 18:00 de segunda a sexta e das 08:00 às 17:00 no sábado e domingo";
export const APOIO_HORARIO_CURTO = "seg–sex 08:00–18:00 · sáb/dom 08:00–17:00";

// Mapa da equipe: sem posição nova há mais de 10 min o carrinho fica cinza com
// "última vez às HH:MM"; depois de 30 min sem atualizar o técnico some do mapa.
export const LOCATION_STALE_MS = 10 * 60 * 1000;
export const LOCATION_MAX_AGE_MS = 30 * 60 * 1000;

// Brasília sem horário de verão: -03:00 fixo.
function at(dayISO: string, hhmm: string) {
  return new Date(`${dayISO}T${hhmm}:00-03:00`).getTime();
}

// Horário de hoje (ou do dia AAAA-MM-DD informado).
export function apoioHoje(day: string = todayISO()) {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
  return { start: APOIO_START, end: dow === 0 || dow === 6 ? APOIO_END_FIM_DE_SEMANA : APOIO_END_SEMANA };
}

export function apoioWindow(now: number = Date.now()) {
  const day = todayISO();
  const h = apoioHoje(day);
  const start = at(day, h.start);
  const end = at(day, h.end);
  return { open: now >= start && now < end, start, end };
}
