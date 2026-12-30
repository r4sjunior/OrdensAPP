"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { escalaCompleta, hojeNatal, statusEscala, type DiaEscala } from "@/lib/escala";

// Selo no topo, ao lado do "OS": diz se o técnico trabalha ou está de folga hoje,
// pela escala e pelo nome cadastrado no perfil. Tocando, abre a escala completa dele.
function textoAmanha(d: DiaEscala) {
  if (!d) return "";
  if (d.tipo === "folga") return "amanhã: folga";
  if (d.tipo === "ferias") return "amanhã: férias";
  return `amanhã: ${d.horario}`;
}

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function MinhaEscala({ coluna, onClose }: { coluna: string; onClose: () => void }) {
  const hoje = hojeNatal();
  const dias = escalaCompleta(coluna);
  const hojeRef = useRef<HTMLLIElement>(null);

  // A escala passa de um mês: já abre no dia de hoje.
  useEffect(() => {
    hojeRef.current?.scrollIntoView({ block: "center" });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Minha escala"
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-3xl sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Minha escala</h2>
            <p className="text-xs text-inkSoft">{coluna}</p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-3 py-1.5 text-xs">
            Fechar
          </button>
        </div>
        <ul className="space-y-1">
          {dias.map(({ iso, dia }) => {
            const [a, m, d] = iso.split("-");
            const sem = SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()];
            const eHoje = iso === hoje;
            const passou = iso < hoje;
            const cor =
              dia?.tipo === "folga"
                ? "bg-amber-50 text-amber-900"
                : dia?.tipo === "ferias"
                  ? "bg-sky-50 text-sky-900"
                  : "text-ink";
            return (
              <li
                key={iso}
                ref={eHoje ? hojeRef : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${cor} ${passou ? "opacity-45" : ""} ${
                  eHoje ? "ring-2 ring-stamp" : ""
                }`}
              >
                <span className="w-9 shrink-0 text-xs text-inkSoft">{sem}</span>
                <span className="w-20 shrink-0 font-mono text-xs">
                  {d}/{m}
                  {a !== hoje.slice(0, 4) ? `/${a.slice(2)}` : ""}
                </span>
                <span className="flex-1 font-semibold">
                  {dia?.tipo === "folga" ? (dia.dsr ? "😴 Folga (DSR)" : "😴 Folga") : dia?.tipo === "ferias" ? "🏖️ Férias" : dia ? dia.horario : "—"}
                </span>
                {eHoje && <span className="text-[10px] font-bold uppercase text-stamp">hoje</span>}
              </li>
            );
          })}
        </ul>
        <Link href="/perfil" onClick={onClose} className="mt-4 block text-center text-xs font-medium text-stamp underline underline-offset-2">
          Não é você? Altere o nome no perfil
        </Link>
      </div>
    </div>
  );
}

export default function EscalaBadge({ nome }: { nome: string | null }) {
  const s = statusEscala(nome);
  const [aberta, setAberta] = useState(false);

  let icone = "📅";
  let linha1 = "Ver minha escala";
  let linha2 = "cadastre seu nome";
  let cor = "bg-white/70 text-inkSoft ring-line";

  if (s.estado === "nao-achado") {
    icone = "❔";
    linha1 = "Nome fora da escala";
    linha2 = "confira no perfil";
  } else if (s.estado === "fora") {
    icone = "📅";
    linha1 = "Hoje fora da escala";
    linha2 = "aguardando a nova";
  } else if (s.estado === "ok") {
    linha2 = textoAmanha(s.amanha);
    if (s.hoje.tipo === "trabalho") {
      icone = "🟢";
      linha1 = `Hoje ${s.hoje.horario}`;
      cor = "bg-teal/10 text-ink ring-teal/30";
    } else if (s.hoje.tipo === "folga") {
      icone = "😴";
      linha1 = "Folga hoje";
      cor = "bg-amber-100 text-ink ring-amber-300";
    } else {
      icone = "🏖️";
      linha1 = "De férias";
      cor = "bg-sky-100 text-ink ring-sky-300";
    }
  }

  const classe = `flex min-w-0 flex-1 basis-0 items-center gap-1.5 rounded-xl px-2 py-1 text-left ring-1 transition active:scale-95 sm:flex-none sm:basis-auto ${cor}`;
  const conteudo = (
    <>
      <span aria-hidden className="text-base leading-none">
        {icone}
      </span>
      <span className="flex min-w-0 flex-col leading-tight sm:hidden lg:flex">
        <span className="truncate text-xs font-semibold">{linha1}</span>
        {linha2 && <span className="truncate text-[10px] text-inkSoft">{linha2}</span>}
      </span>
    </>
  );

  // Achou o técnico na escala: abre a escala completa. Senão, leva ao perfil para cadastrar o nome.
  if (s.estado === "ok" || s.estado === "fora") {
    const coluna = s.coluna;
    return (
      <>
        <button type="button" onClick={() => setAberta(true)} title={`Escala: ${coluna}`} className={classe}>
          {conteudo}
        </button>
        {aberta && <MinhaEscala coluna={coluna} onClose={() => setAberta(false)} />}
      </>
    );
  }
  return (
    <Link href="/perfil" title="Cadastre nome e sobrenome no perfil" className={classe}>
      {conteudo}
    </Link>
  );
}
