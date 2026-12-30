import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { SignOutButton } from "@clerk/nextjs";
import OnlineBadge from "./OnlineBadge";
import LiveDraw from "./LiveDraw";
import ApoioDrop from "./ApoioDrop";
import StatusBar from "./StatusBar";
import LocationShare from "./LocationShare";
import MapaVote from "./MapaVote";
import EscalaBadge from "./EscalaBadge";
import PausaAviso from "./PausaAviso";
import AnoNovoIntro from "./AnoNovoIntro";
import { getMapaVoteState } from "@/lib/vote";

type Active = "dashboard" | "extrato" | "rose" | "perfil" | "mapa" | "resoluta";

const TABS: { key: Active; href: string; label: string; icon: string }[] = [
  { key: "rose", href: "/rose", label: "Rose", icon: "" },
  { key: "dashboard", href: "/dashboard", label: "Registrar", icon: "✏️" },
  { key: "extrato", href: "/extrato", label: "Extrato", icon: "📊" },
  { key: "resoluta", href: "/resoluta", label: "Resoluta", icon: "📋" },
];

export default async function NavBar({ active }: { active: Active }) {
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  // Mapa da equipe: desativado até a votação; some do app se a equipe rejeitar.
  const vote = await getMapaVoteState(user?.id ?? null).catch(() => null);
  const mapa = vote?.feature ?? "pending";

  return (
    // O desfoque fica numa camada à parte: backdrop-filter no próprio header prenderia
    // os alertas `fixed` (SOS, sorteio) dentro dele.
    <header className="sticky top-0 z-[60] border-b border-black/5 shadow-[0_1px_12px_rgb(26_35_38/0.05)]">
      <div className="absolute inset-0 -z-10 bg-white/70 backdrop-blur-xl" aria-hidden />
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:flex-nowrap sm:px-6 sm:py-3">
        {mapa === "rejected" ? (
          // Equipe rejeitou o mapa: o logo volta a ser só o logo.
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-stamp to-stampDark font-display text-xs font-bold text-white shadow-md shadow-stamp/30">
            OS
          </span>
        ) : (
          <Link
            href="/mapa"
            title={mapa === "approved" ? "Mapa da equipe (SOS DROP)" : "Mapa da equipe — desativado aguardando a votação"}
            aria-label="Mapa da equipe"
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-stamp to-stampDark font-display text-xs font-bold text-white shadow-md shadow-stamp/30 transition active:scale-95 ${
              active === "mapa" ? "ring-2 ring-stamp ring-offset-2" : "hover:brightness-110"
            }`}
          >
            OS
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] shadow ring-1 ring-black/10" aria-hidden>
              {mapa === "approved" ? "📍" : "🔒"}
            </span>
          </Link>
        )}

        {/* Escala do dia (folga ou horário), pelo nome cadastrado no perfil. */}
        {user && <EscalaBadge nome={typeof user.unsafeMetadata?.nomeEscala === "string" ? user.unsafeMetadata.nomeEscala : null} />}

        {/* Abas: no celular viram uma barra própria (segunda linha), todas do mesmo tamanho. */}
        <nav
          aria-label="Menu"
          className="order-last grid w-full grid-cols-4 gap-1 rounded-2xl bg-ink/[0.06] p-1 sm:order-none sm:flex sm:w-auto sm:gap-0.5"
        >
          {TABS.map((t) => {
            const on = active === t.key;
            return (
              <Link
                key={t.key}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium leading-none transition active:scale-95 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                  on ? "bg-white text-stamp shadow-sm ring-1 ring-black/5" : "text-inkSoft hover:bg-white/60 hover:text-ink"
                }`}
              >
                {t.key === "rose" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/rose-96.png" alt="" width={20} height={20} className="h-5 w-5 shrink-0 rounded-full border border-stamp" />
                ) : (
                  <span aria-hidden className="text-base leading-none sm:text-sm">
                    {t.icon}
                  </span>
                )}
                <span className="truncate">{t.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="rounded-full bg-white/70 px-2.5 py-1 ring-1 ring-line">
            <OnlineBadge />
          </span>
          <LiveDraw />
          <ApoioDrop mapa={mapa === "approved"} />
          {email && <span className="hidden text-xs text-inkSoft lg:inline">{email}</span>}
          {user && (
            <Link href="/perfil" title="Seu avatar do sorteio" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.imageUrl}
                alt="Perfil"
                width={32}
                height={32}
                className={`h-8 w-8 rounded-full border-2 object-cover transition ${
                  active === "perfil" ? "border-stamp" : "border-line hover:border-ink"
                }`}
              />
            </Link>
          )}
          <SignOutButton redirectUrl="/">
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs sm:text-sm" title="Sair do app">
              Sair
            </button>
          </SignOutButton>
        </div>
      </div>
      {/* Faixas do SOS DROP (pedido minimizado, "ajuda a caminho"...): ficam dentro do
          header, empurrando a página para baixo em vez de cobrir o menu. */}
      <div id="apoio-faixas" />
      {vote && <MapaVote initial={vote} />}
      <StatusBar />
      <PausaAviso />
      <AnoNovoIntro />
      {mapa === "approved" && <LocationShare />}
    </header>
  );
}
