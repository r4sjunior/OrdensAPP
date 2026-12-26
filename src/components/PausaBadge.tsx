"use client";

import { formatRestante } from "@/lib/pausaConfig";
import { useServerNow } from "./usePausas";

// Selo dos rankings: "⏸ 42:13" em contagem regressiva para quem está em pausa.
export default function PausaBadge({ until, className = "" }: { until: number | null; className?: string }) {
  const now = useServerNow(until !== null);
  if (until === null || until <= now) return null;
  return (
    <span
      title="Em pausa"
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-900 ring-1 ring-sky-300 ${className}`}
    >
      <span aria-hidden>⏸</span>
      <span className="sr-only">Em pausa, faltam </span>
      <span className="font-mono tabular-nums">{formatRestante(until - now)}</span>
    </span>
  );
}
