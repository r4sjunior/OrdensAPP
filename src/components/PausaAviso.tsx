"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { beep, sharedAudio } from "@/lib/chiptune";
import { formatRestante, PAUSA_AVISO_MS } from "@/lib/pausaConfig";
import { PAUSA_EVENT, refreshPausas, usePausas, useServerNow } from "./usePausas";

const POLL_MS = 60_000;

// Fora do componente: o NavBar remonta a cada página e o aviso não pode repetir o som
// nem voltar depois de fechado.
const tocados = new Set<number>();
const fechados = new Set<number>();

function alarme() {
  navigator.vibrate?.([400, 150, 400, 150, 400]);
  const audio = sharedAudio();
  if (!audio) return;
  audio.resume().catch(() => {});
  [0, 250, 500, 1100, 1350, 1600].forEach((ms) => setTimeout(() => beep(audio, 880, 0.18, 0.15), ms));
}

// Fica no topo de todas as páginas: mantém as pausas atualizadas e avisa o técnico
// quando falta 1 minuto para a dele acabar. Com o app fechado quem avisa é o push.
export default function PausaAviso() {
  const { pausas } = usePausas();
  const minha = pausas.find((p) => p.isMine);
  const now = useServerNow(!!minha);
  const [, redraw] = useState(0);

  useEffect(() => {
    refreshPausas();
    const onVisible = () => document.visibilityState === "visible" && refreshPausas();
    const id = setInterval(onVisible, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(PAUSA_EVENT, refreshPausas);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(PAUSA_EVENT, refreshPausas);
    };
  }, []);

  const inicio = minha?.startedAt;
  const restante = minha ? minha.endsAt - now : 0;
  const naReta = !!minha && restante > 0 && restante <= PAUSA_AVISO_MS;

  useEffect(() => {
    if (!naReta || inicio === undefined || tocados.has(inicio)) return;
    tocados.add(inicio);
    alarme();
  }, [naReta, inicio]);

  if (!naReta || inicio === undefined || fechados.has(inicio)) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/50 p-4">
      <div role="alertdialog" aria-label="Sua pausa está acabando" className="w-full max-w-sm animate-pop-in rounded-3xl bg-white p-6 text-center shadow-2xl">
        <p className="text-4xl" aria-hidden>⏰</p>
        <h2 className="mt-2 font-display text-xl font-bold text-ink">Falta 1 minuto da sua pausa</h2>
        <p className="mt-3 font-mono text-5xl font-semibold tabular-nums text-stamp">{formatRestante(restante)}</p>
        <button
          type="button"
          onClick={() => {
            fechados.add(inicio);
            redraw((n) => n + 1);
          }}
          className="btn-stamp mt-5 w-full py-3"
        >
          OK, entendi
        </button>
      </div>
    </div>,
    document.body
  );
}
