import Link from "next/link";
import { statusEscala, type DiaEscala } from "@/lib/escala";

// Selo no topo, ao lado do "OS": diz se o técnico trabalha ou está de folga hoje,
// pela escala e pelo nome cadastrado no perfil.
function textoAmanha(d: DiaEscala) {
  if (!d) return "";
  if (d.tipo === "folga") return "amanhã: folga";
  if (d.tipo === "ferias") return "amanhã: férias";
  return `amanhã: ${d.horario}`;
}

export default function EscalaBadge({ nome }: { nome: string | null }) {
  const s = statusEscala(nome);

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

  const title = s.estado === "ok" || s.estado === "fora" ? `Escala: ${s.coluna}` : "Cadastre nome e sobrenome no perfil";

  return (
    <Link
      href="/perfil"
      title={title}
      className={`flex min-w-0 flex-1 basis-0 items-center gap-1.5 rounded-xl px-2 py-1 ring-1 transition active:scale-95 sm:flex-none sm:basis-auto ${cor}`}
    >
      <span aria-hidden className="text-base leading-none">
        {icone}
      </span>
      <span className="flex min-w-0 flex-col leading-tight sm:hidden lg:flex">
        <span className="truncate text-xs font-semibold">{linha1}</span>
        {linha2 && <span className="truncate text-[10px] text-inkSoft">{linha2}</span>}
      </span>
    </Link>
  );
}
