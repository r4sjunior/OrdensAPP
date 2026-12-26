"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { PausaView } from "@/lib/pausaConfig";

// Estado das pausas compartilhado entre o topo, a tela principal e os rankings.
// Quem busca no servidor é o PausaAviso (no NavBar, presente em todas as páginas).
export const PAUSA_EVENT = "pausa:refresh"; // tempo real (SSE) avisou que algo mudou

type State = { pausas: PausaView[]; offset: number }; // offset = relógio do servidor - do aparelho
const EMPTY: State = { pausas: [], offset: 0 };
let state: State = EMPTY;
let lastRequest = 0;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

async function request(method: "GET" | "POST" | "DELETE") {
  const id = ++lastRequest;
  const sent = Date.now();
  const res = await fetch("/api/pausa", { method, cache: "no-store" });
  if (!res.ok) throw new Error("Falha ao falar com o servidor");
  const data: { pausas: PausaView[]; serverNow: number } = await res.json();
  if (id !== lastRequest) return; // uma busca mais nova já está a caminho
  state = { pausas: data.pausas, offset: data.serverNow - (sent + Date.now()) / 2 };
  listeners.forEach((fn) => fn());
}

export const refreshPausas = () => request("GET").catch(() => {}); // sem rede: tenta no próximo ciclo
export const iniciarPausa = () => request("POST");
export const encerrarPausa = () => request("DELETE");

export function usePausas() {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

// Hora do servidor, atualizada a cada segundo enquanto `active`.
export function useServerNow(active: boolean) {
  const { offset } = usePausas();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now + offset;
}
