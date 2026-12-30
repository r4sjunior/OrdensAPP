"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ANO_NOVO_FROM, ANO_NOVO_UNTIL, isAnoNovo } from "@/lib/anoNovo";

// A animação só é baixada quando vai aparecer.
const AnoNovoTrailer = dynamic(() => import("./AnoNovoTrailer"), { ssr: false });

const SEEN_KEY = "vinheta:ano-novo-2027-vista";

function alreadySeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // navegador sem storage: na pior das hipóteses o vídeo abre de novo
  }
}

// Vinheta de Ano Novo: abre sozinha uma vez por aparelho a partir de 01/01/2027, às
// 08:00 (também para quem já estiver com o app aberto). Depois, a faixa abaixo do menu
// deixa rever até o fim do dia 02/01.
export default function AnoNovoIntro() {
  const [active, setActive] = useState(false);
  const [open, setOpen] = useState(false);
  // O som só pode começar depois de um toque: abre muda e o botão recomeça com som.
  const [play, setPlay] = useState({ id: 0, sound: false });

  useEffect(() => {
    if (Date.now() >= ANO_NOVO_UNTIL) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const on = isAnoNovo();
      setActive(on);
      if (on && !alreadySeen()) {
        markSeen();
        setOpen(true);
      }
      // próxima mudança (no máximo 1h por vez; o celular pode dormir no meio)
      const next = (on ? ANO_NOVO_UNTIL : ANO_NOVO_FROM) - Date.now();
      if (next > 0) timer = setTimeout(check, Math.min(next + 50, 3_600_000));
    };
    const onVisible = () => document.visibilityState === "visible" && check();
    check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const close = () => {
    setOpen(false);
    setPlay((p) => ({ id: p.id + 1, sound: false }));
  };

  return (
    <>
      {active && (
        <button
          type="button"
          onClick={() => {
            setPlay((p) => ({ id: p.id + 1, sound: true }));
            setOpen(true);
          }}
          className="block w-full bg-ink px-4 py-1.5 text-center text-xs font-semibold text-white"
        >
          🎆 Feliz 2027, equipe! Toque para ver a vinheta
        </button>
      )}
      {open && (
        // Abaixo do SOS DROP (z maior): um pedido de ajuda sempre aparece por cima.
        <div
          className="fixed inset-0 z-[72] flex items-center justify-center bg-ink/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Vinheta de Ano Novo"
          onClick={close}
        >
          <div className="w-full max-w-[min(24rem,calc((100vh-7rem)*0.6))]" onClick={(e) => e.stopPropagation()}>
            <div className="border-4 border-black bg-black shadow-[6px_6px_0_#000]" style={{ minHeight: "8rem" }}>
              <AnoNovoTrailer key={play.id} withSound={play.sound} />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setPlay((p) => ({ id: p.id + 1, sound: true }))}
                className="btn-stamp flex-1 bg-paper px-3"
              >
                {play.sound ? "↻ De novo" : "🔊 Ver com som"}
              </button>
              <button type="button" onClick={close} className="btn-ghost flex-1 bg-paper">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
