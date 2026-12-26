"use client";

import { useEffect, useState } from "react";
import { todayISO } from "@/lib/dates";
import PausaBadge from "./PausaBadge";
import { PAUSA_EVENT } from "./usePausas";

// Pódio das OS anuladas: o "pódio do azar". Noite roxa, bruxa voando sobre quem está
// no pódio, fantasmas, espelho quebrado no 1º, figas de proteção e velas.

type Entry = { position: number; orders: number; isMe: boolean; avatarUrl: string | null; pausedUntil: number | null };
type Period = "daily" | "weekly" | "monthly";

const PERIOD_LABEL: Record<Period, string> = { daily: "Dia", weekly: "Semana", monthly: "Mês" };

// Provocações do "líder" das anuladas.
const ZICAS = [
  "Quebrei o espelho: 7 anos de OS anulada 🪞",
  "Passei debaixo da escada…",
  "Gato preto cruzou meu caminho! 🐈‍⬛",
  "Alguém me rogou praga!",
  "Preciso de uma figa urgente!",
  "Sexta-feira 13 todo dia 😵",
  "Sal grosso no carro já!",
  "É olho gordo, só pode! 🧿",
  "Abri guarda-chuva dentro de casa",
  "Levantei com o pé esquerdo",
  "Essa OS tava assombrada 👻",
  "A bruxa tá solta hoje! 🧹",
  "Vou benzer a caixa de ferramentas",
  "Arruda atrás da orelha amanhã",
  "Foi o saci que escondeu o cliente",
];

// 2º e 3º: aliviados por ter alguém mais azarado que eles.
const ZICA_SECOND = [
  "Quase peguei a coroa do azar…",
  "Ufa, tem gente pior que eu 😅",
  "Ainda bem que a bruxa pousou no 1º 🧹",
  "Pelo menos não quebrei o espelho 🪞",
  "Tô mal, mas olha o 1º… 👀",
  "Bate na madeira! 🪵",
  "Me salvei por pouco! 🍀",
];
const ZICA_THIRD = [
  "Pelo menos não sou o 1º 😅",
  "Daqui de baixo o 1º tá feio, hein 👀",
  "Minha figa tá funcionando! 🧿",
  "Azar pouco é bobagem 😌",
  "Só um arranhãozinho de azar",
  "Coitado do 1º… 🙏",
];

const STEP_HEIGHT: Record<number, string> = { 1: "h-24", 2: "h-16", 3: "h-12" };
const STEP_BG: Record<number, string> = {
  1: "linear-gradient(180deg,#5b4a73 0%,#3a2d4f 60%,#231a33 100%)",
  2: "linear-gradient(180deg,#4a4458 0%,#2f2a3b 60%,#1d1926 100%)",
  3: "linear-gradient(180deg,#3f3a4a 0%,#28242f 60%,#17151c 100%)",
};
const RISE_DELAY: Record<number, number> = { 3: 0, 2: 180, 1: 360 };

function Avatar({ url, size }: { url: string | null; size: number }) {
  if (!url) {
    return (
      <span
        className="flex items-center justify-center rounded-full bg-[#2a2238] text-violet-200"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="8" r="4.5" />
          <path d="M3.5 21a8.5 8.5 0 0 1 17 0Z" />
        </svg>
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="rounded-full object-cover" style={{ width: size, height: size }} />;
}

// Rachaduras do espelho quebrado, desenhadas por cima da foto do 1º.
function MirrorCracks({ size }: { size: number }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden
    >
      <g stroke="white" strokeOpacity="0.85" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <path d="M58 40 L90 18" />
        <path d="M58 40 L96 52 L100 50" />
        <path d="M58 40 L74 92" />
        <path d="M58 40 L30 96" />
        <path d="M58 40 L6 62" />
        <path d="M58 40 L18 12" />
        <path d="M58 40 L54 0" />
        <path d="M76 28 L80 44 L96 52" strokeWidth="1" />
        <path d="M66 68 L44 70 L30 96" strokeWidth="1" />
        <path d="M36 26 L30 48 L6 62" strokeWidth="1" />
      </g>
      <circle cx="58" cy="40" r="3" fill="white" fillOpacity="0.9" />
    </svg>
  );
}

// Figa: mão fechada com o polegar entre os dedos, pingente contra mau-olhado.
function Figa({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="22" height="34" viewBox="0 0 22 34" aria-hidden>
      <line x1="11" y1="0" x2="11" y2="6" stroke="#d6b25e" strokeWidth="1.2" />
      <circle cx="11" cy="7.5" r="2" fill="none" stroke="#d6b25e" strokeWidth="1.2" />
      <g fill="#c2410c" stroke="#7c2d12" strokeWidth="0.8">
        {/* punho */}
        <rect x="4" y="10" width="14" height="13" rx="4" />
        {/* dedos */}
        <path d="M5 13 h12 M5 16.5 h12 M5 20 h12" stroke="#7c2d12" fill="none" />
        {/* polegar saindo entre os dedos */}
        <ellipse cx="11" cy="15" rx="2.4" ry="3" fill="#ea580c" />
        {/* punho/braço */}
        <rect x="6.5" y="22" width="9" height="9" rx="2" />
      </g>
    </svg>
  );
}

// A frase só muda quando o pódio muda (alguém anulou mais uma ou passou outro técnico):
// é escolhida pelo próprio pódio, então fica a mesma enquanto nada mudar, para todo mundo.
function zicaDe(list: string[], seed: string) {
  let h = 0;
  for (let k = 0; k < seed.length; k++) h = (h * 31 + seed.charCodeAt(k)) >>> 0;
  return list[h % list.length];
}

function Bubble({ text }: { text: string }) {
  return (
    <span
      key={text}
      className="relative inline-block animate-pop-in rounded-2xl bg-violet-50 px-2.5 py-1 text-[11px] font-semibold leading-tight text-violet-950 shadow-md ring-1 ring-violet-300"
    >
      {text}
      <span
        aria-hidden
        className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-violet-50 ring-1 ring-violet-300 [clip-path:polygon(100%_0,100%_100%,0_100%)]"
      />
    </span>
  );
}

function Spot({ p, e, seed }: { p: number; e: Entry | undefined; seed: string }) {
  const first = p === 1;
  const size = first ? 60 : 46;
  const delay = RISE_DELAY[p];
  const zica = zicaDe(first ? ZICAS : p === 2 ? ZICA_SECOND : ZICA_THIRD, seed + p);
  return (
    <div className="flex w-24 flex-col items-center sm:w-28">
      {e ? (
        <div className="relative animate-pop-in" style={{ animationDelay: `${delay + 500}ms` }}>
          <div className={`absolute bottom-full left-1/2 z-10 -translate-x-1/2 text-center ${first ? "mb-3 w-36" : "mb-2 w-28"}`}>
            <Bubble text={zica} />
          </div>
          {first ? (
            // Espelho quebrado: moldura prateada oval com a foto rachada.
            <div className="rounded-[50%] bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 p-[4px] shadow-[0_0_18px_rgb(167_139_250/0.55)]">
              <div className="relative overflow-hidden rounded-full">
                <Avatar url={e.avatarUrl} size={size} />
                <MirrorCracks size={size} />
              </div>
            </div>
          ) : (
            <div className="rounded-full bg-gradient-to-br from-violet-300/70 to-violet-900 p-[3px]">
              <Avatar url={e.avatarUrl} size={size} />
            </div>
          )}
          {p === 2 && (
            <span className="absolute -bottom-1 -left-4 text-lg" aria-hidden title="Gato preto">
              🐈‍⬛
            </span>
          )}
          {p === 3 && (
            <span className="absolute -bottom-1 -right-4 text-lg" aria-hidden title="Escada">
              🪜
            </span>
          )}
          {first && (
            <span className="absolute -bottom-2 -right-4 text-xl" aria-hidden title="Espelho quebrado">
              🪞
            </span>
          )}
        </div>
      ) : (
        <div className="animate-fade-in text-3xl opacity-30" style={{ animationDelay: `${delay + 500}ms` }} aria-hidden>
          🕸️
        </div>
      )}
      <span className="mt-2 font-mono text-xl font-semibold tabular-nums text-violet-50">{e ? e.orders : "–"}</span>
      <span className="mb-1 h-4 text-xs font-semibold text-amber-300">{e?.isMe ? "Você" : ""}</span>
      {e && <PausaBadge until={e.pausedUntil} className="mb-1.5" />}
      <div
        className={`relative flex w-full origin-bottom animate-rise items-start justify-center overflow-hidden rounded-t-2xl pt-2 font-display text-2xl font-bold text-violet-100 shadow-lg ring-1 ring-white/10 ${STEP_HEIGHT[p]}`}
        style={{ background: STEP_BG[p], animationDelay: `${delay}ms` }}
      >
        <span className="relative">{p}º</span>
        {first && (
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-base" aria-hidden>
            💀
          </span>
        )}
      </div>
    </div>
  );
}

export default function AnuladasPodium({
  type,
  date,
  refreshKey = 0,
}: {
  type?: Period; // fixo (extrato); sem isso mostra as abas Dia/Semana/Mês
  date?: string;
  refreshKey?: number;
}) {
  const [tab, setTab] = useState<Period>(type ?? "daily");
  const period = type ?? tab;
  const ref = date ?? todayISO();
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(`/api/anuladas/ranking?type=${period}&date=${ref}`)
        .then((r) => r.json())
        .then((d) => !cancelled && setEntries(d.entries ?? []))
        .catch(() => !cancelled && setEntries((prev) => prev ?? []));
    setEntries(null);
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 60_000);
    window.addEventListener(PAUSA_EVENT, load);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener(PAUSA_EVENT, load);
    };
  }, [period, ref, refreshKey]);

  const seed = entries?.map((e) => `${e.position}:${e.orders}`).join("|") ?? "";
  const byPos = (p: number) => entries?.find((e) => e.position === p);

  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-b from-[#120a22] via-[#1d1236] to-[#2b1b45] p-4 text-violet-50 shadow-lift ring-1 ring-violet-900/40 sm:p-8">
      {/* Lua e estrelas */}
      <span className="pointer-events-none absolute right-5 top-4 h-10 w-10 rounded-full bg-amber-100 shadow-[0_0_30px_rgb(254_243_199/0.6)]" aria-hidden>
        <span className="absolute -right-1 -top-1 h-9 w-9 rounded-full bg-[#120a22]" />
      </span>
      <span className="pointer-events-none absolute left-[12%] top-6 animate-sparkle text-[10px] text-violet-200" aria-hidden>✦</span>
      <span className="pointer-events-none absolute left-[55%] top-3 animate-sparkle text-[8px] text-violet-200 [animation-delay:1s]" aria-hidden>✦</span>

      <div className="relative flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Figa className="animate-evil-sway" /> Pódio das Anuladas
          </h2>
          <p className="text-xs text-violet-200/80">Quem mais anulou OS · bate na madeira 🪵</p>
        </div>
        {!type && (
          <div className="mr-12 flex rounded-xl bg-white/10 p-0.5 text-xs">
            {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTab(p)}
                className={`rounded-lg px-2.5 py-1 transition ${tab === p ? "bg-violet-200 font-semibold text-violet-950" : "text-violet-100"}`}
              >
                {PERIOD_LABEL[p]}
              </button>
            ))}
          </div>
        )}
      </div>

      {entries === null ? (
        <div className="mt-4 h-40 animate-pulse rounded-2xl bg-white/5" aria-label="Carregando…" />
      ) : entries.length === 0 ? (
        <p className="relative mt-6 text-center text-sm text-violet-200/90">
          🍀 Nenhuma OS anulada no período. A figa está funcionando!
        </p>
      ) : (
        <div className="relative">
          {/* Bruxa voando por cima do pódio */}
          <span className="pointer-events-none absolute top-2 z-20 animate-witch-fly text-3xl drop-shadow-[0_0_8px_rgb(167_139_250/0.8)]" aria-hidden>
            <span className="inline-block -scale-x-100">🧙‍♀️</span>
            <span className="-ml-4 inline-block rotate-[25deg] text-2xl">🧹</span>
          </span>
          {/* Fantasmas e morcegos */}
          <span className="pointer-events-none absolute left-1 top-20 animate-ghost text-2xl" aria-hidden>👻</span>
          <span className="pointer-events-none absolute right-2 top-28 animate-ghost text-xl [animation-delay:1.7s]" aria-hidden>👻</span>
          <span className="pointer-events-none absolute left-[30%] top-14 animate-ghost text-sm [animation-delay:0.8s]" aria-hidden>🦇</span>
          <span className="pointer-events-none absolute right-[28%] top-12 animate-ghost text-xs [animation-delay:2.4s]" aria-hidden>🦇</span>
          {/* Figas de proteção nas laterais */}
          <Figa className="pointer-events-none absolute bottom-10 left-0 animate-evil-sway sm:left-4" />
          <Figa className="pointer-events-none absolute bottom-10 right-0 animate-evil-sway [animation-delay:1.1s] sm:right-4" />

          <div className="flex items-end justify-center gap-2 pt-28 sm:gap-3">
            {[2, 1, 3].map((p) => (
              <Spot key={p} p={p} e={byPos(p)} seed={seed} />
            ))}
          </div>
          {/* Velas na base */}
          <div className="flex justify-center gap-10 border-t border-white/10 pt-1 text-sm" aria-hidden>
            <span className="animate-flicker">🕯️</span>
            <span className="animate-flicker [animation-delay:0.7s]">🕯️</span>
            <span className="animate-flicker [animation-delay:1.3s]">🕯️</span>
          </div>
        </div>
      )}
    </div>
  );
}
