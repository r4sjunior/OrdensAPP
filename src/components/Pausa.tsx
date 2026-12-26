"use client";

import { useState } from "react";
import { formatRestante, type PausaView } from "@/lib/pausaConfig";
import { ensurePushSubscription } from "@/lib/pushClient";
import { encerrarPausa, iniciarPausa, usePausas, useServerNow } from "./usePausas";

const hora = (ms: number) =>
  new Date(ms).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

function useAtivas() {
  const { pausas } = usePausas();
  const now = useServerNow(pausas.length > 0);
  return { now, ativas: pausas.filter((p) => p.endsAt > now) };
}

// Botão da tela principal: entra em pausa por 1 hora. Some enquanto a pausa está valendo
// (o contador e o "Voltar" ficam no painel do topo).
export function PausaButton() {
  const { ativas } = useAtivas();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ativas.some((p) => p.isMine)) return null;

  async function pausar() {
    setError(null);
    setBusy(true);
    // Pede a permissão de notificação no próprio toque: é ela que permite avisar com o app fechado.
    ensurePushSubscription(true).catch(() => {});
    try {
      await iniciarPausa();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Não foi possível iniciar a pausa. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2 sm:w-auto">
      <button
        type="button"
        onClick={pausar}
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-sky-600 to-sky-800 px-6 py-3 font-display font-bold uppercase tracking-wide text-white shadow-lg shadow-sky-900/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 sm:w-auto sm:px-10"
      >
        <span aria-hidden>⏸</span> Pausa
      </button>
      <p className="text-xs text-inkSoft">1 hora · a equipe vê sua contagem</p>
      {error && <p role="alert" className="text-sm text-stamp">{error}</p>}
    </div>
  );
}

function MinhaPausa({ p, now }: { p: PausaView; now: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = p.endsAt - p.startedAt;

  async function voltar() {
    if (!window.confirm("Encerrar sua pausa agora?")) return;
    setError(null);
    setBusy(true);
    try {
      await encerrarPausa();
    } catch {
      setError("Não foi possível encerrar a pausa. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl bg-gradient-to-br from-sky-600 to-sky-800 p-5 text-center text-white shadow-lift">
      <p className="text-sm font-semibold">⏸ Você está em pausa</p>
      <p role="timer" className="mt-1 font-mono text-5xl font-semibold tabular-nums">{formatRestante(p.endsAt - now)}</p>
      <p className="mt-1 text-xs text-sky-100">termina às {hora(p.endsAt)}</p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20" aria-hidden>
        <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, ((p.endsAt - now) / total) * 100)}%` }} />
      </div>
      <button
        type="button"
        onClick={voltar}
        disabled={busy}
        className="mt-4 rounded-xl bg-white/15 px-5 py-2 text-sm font-semibold ring-1 ring-white/40 transition hover:bg-white/25 active:scale-95 disabled:opacity-50"
      >
        Voltar da pausa
      </button>
      {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
    </div>
  );
}

// Painel no topo da tela principal: minha contagem e quem mais está em pausa.
export function PausasAgora() {
  const { ativas, now } = useAtivas();
  const minha = ativas.find((p) => p.isMine);
  const outros = ativas.filter((p) => !p.isMine);
  if (ativas.length === 0) return null;

  return (
    <section aria-label="Em pausa agora" className="mb-6 space-y-3">
      {minha && <MinhaPausa p={minha} now={now} />}
      {outros.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 font-display text-sm font-bold text-ink">⏸ Em pausa agora</h2>
          <ul className="space-y-2">
            {outros.map((p) => (
              <li key={`${p.name}-${p.startedAt}`} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imageUrl} alt="" className="h-8 w-8 shrink-0 rounded-full border border-line object-cover" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{p.name}</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-sky-800">{formatRestante(p.endsAt - now)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
