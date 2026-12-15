"use client";

import { useEffect, useMemo, useState } from "react";

// Resoluta: o técnico preenche com toques (frases prontas e marcações) e copia o texto
// inteiro, já com a localização e as coordenadas no final. O rascunho fica salvo no aparelho.

const DRAFT_KEY = "resoluta:draft:v1";

type Mark = boolean;
type Form = {
  tec: string;
  sinal: string;
  sinalFinal: string; // sinal depois do atendimento (o mais importante)
  problema: string;
  constatado: string;
  causa: string;
  resolucao: string;
  final: string;
  // Dispositivos do assinante
  cliPc: Mark;
  cliPcFast: Mark;
  cliPcGiga: Mark;
  cliCel: Mark;
  cliCelDual: Mark;
  cliCel24: Mark;
  cliTv: Mark;
  cliTvWifi: Mark;
  cliTvCabo: Mark;
  cliOutros: string;
  // Dispositivos do técnico
  tecPc: Mark;
  tecPcFast: Mark;
  tecPcGiga: Mark;
  tecCel: Mark;
  tecCelDual: Mark;
  tecCel24: Mark;
  tecOutros: string;
  // Cobertura
  cobertura: "" | "ok" | "nao";
  alterarRouter: Mark;
  orient: boolean[];
};

const ORIENTACOES = [
  "Cliente ciente sobre as limitações técnicas e das diferenças das redes 2.4GHz e 5GHz",
  "Ciente que velocidade 100% é entregue via cabo UTP",
  "Orientado a testar acesso",
  "Testado acesso",
  "Cliente informa serviço normalizado",
];

const EMPTY: Form = {
  tec: "FTTH",
  sinal: "",
  sinalFinal: "",
  problema: "",
  constatado: "",
  causa: "",
  resolucao: "",
  final: "",
  cliPc: false,
  cliPcFast: false,
  cliPcGiga: false,
  cliCel: false,
  cliCelDual: false,
  cliCel24: false,
  cliTv: false,
  cliTvWifi: false,
  cliTvCabo: false,
  cliOutros: "",
  tecPc: false,
  tecPcFast: false,
  tecPcGiga: false,
  tecCel: false,
  tecCelDual: false,
  tecCel24: false,
  tecOutros: "",
  cobertura: "",
  alterarRouter: false,
  orient: ORIENTACOES.map(() => true),
};

const TECS = ["FTTH", "HFC", "GPON", "RÁDIO"];

const SUGESTOES: Record<"problema" | "constatado" | "causa" | "resolucao" | "final", string[]> = {
  problema: [
    "Cliente informa sem acesso à internet",
    "Cliente informa lentidão na internet",
    "Cliente informa quedas de conexão",
    "Cliente informa Wi-Fi não alcança todos os cômodos",
    "Cliente informa sem sinal de TV",
    "Cliente solicita mudança de ponto",
  ],
  constatado: [
    "ONT down, sinal LOS",
    "ONT online, sinal normal",
    "Sinal atenuado",
    "Router travado",
    "LED PON piscando",
    "Wi-Fi com interferência",
  ],
  causa: [
    "Fibra drop danificada",
    "Conector danificado",
    "Conector danificado na CTO",
    "Cliente desconectado indevidamente",
    "Caminho de rede errado",
    "Fonte da ONT queimada",
    "ONT com defeito",
    "Router com defeito",
    "Cabo de rede danificado",
    "Configuração incorreta",
    "Limitação do dispositivo do cliente",
  ],
  resolucao: [
    "Trocado drop completo",
    "Refeito conector",
    "Refeito conector na CTO",
    "Reconectado cliente na CTO",
    "Corrigido caminho de rede",
    "Trocada fonte da ONT",
    "Trocada ONT",
    "Trocado router",
    "Reconfigurado equipamento",
    "Reposicionado router",
  ],
  final: ["ONT online, sinal normal", "Router online, navegação normal", "Wi-Fi com boa cobertura"],
};

type Loc = { lat: number; lng: number; accuracy: number | null; endereco: string | null };

// "(X)" marcado, "( )" vazio.
const box = (v: boolean) => (v ? "(X)" : "( )");

function sinalFmt(s: string) {
  const t = s.trim().replace(",", ".");
  if (!t) return "";
  // Sinal óptico é sempre negativo: se digitou só o número, completa o "-".
  return /^\d/.test(t) ? `-${t}` : t;
}

function buildText(f: Form, loc: Loc | null) {
  const linhas: string[] = [];
  const sinal = sinalFmt(f.sinal);
  if (sinal) linhas.push(`SINAL AO CHEGAR: ${f.tec} : ${sinal}`);
  for (const v of [f.problema, f.constatado, f.causa, f.resolucao, f.final]) {
    if (v.trim()) linhas.push(v.trim());
  }
  const sinalFinal = sinalFmt(f.sinalFinal);
  if (sinalFinal) linhas.push(`SINAL FINAL: ${f.tec} : ${sinalFinal}`);

  const out = [linhas.join("\n")];

  out.push(
    [
      "DISPOSITIVO DO ASSINANTE",
      `${box(f.cliPc)} COMPUTADOR ${box(f.cliPcFast)} FAST, ${box(f.cliPcGiga)} GIGA`,
      `${box(f.cliCel)} SMARTPHONE, ${box(f.cliCelDual)} DUAL, ${box(f.cliCel24)} APENAS 2.4GHz`,
      `${box(f.cliTv)} SMART TV / ${box(f.cliTvWifi)} WI-FI / ${box(f.cliTvCabo)} CABO DE REDE`,
      `${box(!!f.cliOutros.trim())} OUTROS: ${f.cliOutros.trim()}`,
    ].join("\n")
  );

  out.push(
    [
      "TÉCNICO",
      `${box(f.tecPc)} COMPUTADOR ${box(f.tecPcFast)} FAST, ${box(f.tecPcGiga)} GIGA`,
      `${box(f.tecCel)} SMARTPHONE, ${box(f.tecCelDual)} DUAL, ${box(f.tecCel24)} APENAS 2.4GHz`,
      `${box(!!f.tecOutros.trim())} OUTROS: ${f.tecOutros.trim()}`,
      `COBERTURA DA REDE WI-FI: ${box(f.cobertura === "ok")} OK ${box(f.cobertura === "nao")} NÃO`,
      `${box(f.alterarRouter)} ALTERAR O LOCAL DO ROUTER`,
    ].join("\n")
  );

  const orient = ORIENTACOES.filter((_, i) => f.orient[i]);
  if (orient.length) out.push(orient.join("\n"));

  if (loc) {
    const c = `${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}`;
    out.push(
      [
        `LOCALIZAÇÃO: ${loc.endereco ?? "endereço não identificado"}`,
        `COORDENADAS: ${c}`,
        `https://maps.google.com/?q=${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`,
      ].join("\n")
    );
  }

  return out.join("\n\n");
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full px-3 py-1.5 text-xs transition active:scale-95 ${
        on ? "bg-ink font-semibold text-white shadow-sm" : "bg-white/70 text-inkSoft ring-1 ring-line hover:text-ink"
      }`}
    >
      {on ? "✓ " : ""}
      {children}
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  sugestoes,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  sugestoes: string[];
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-inkSoft">{label}</label>
      <input className="field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {sugestoes.map((s) => (
          <Chip key={s} on={value === s} onClick={() => onChange(value === s ? "" : s)}>
            {s}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export default function ResolutaForm() {
  const [f, setF] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loc, setLoc] = useState<Loc | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "busy" | "erro">("idle");
  const [copied, setCopied] = useState(false);

  // Rascunho salvo no aparelho.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = { ...EMPTY, ...JSON.parse(raw) };
        setF({ ...d, cliPc: !!d.cliPc, cliCel: !!d.cliCel, cliTv: !!d.cliTv });
      }
    } catch {
      /* rascunho inválido: começa vazio */
    }
    setLoaded(true);
    pegarLocalizacao();
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(f));
    } catch {
      /* sem armazenamento */
    }
  }, [f, loaded]);

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setF((cur) => ({ ...cur, [k]: v }));
  }

  function pegarLocalizacao() {
    if (!("geolocation" in navigator)) {
      setLocStatus("erro");
      return;
    }
    setLocStatus("busy");
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const base = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? null };
        setLoc({ ...base, endereco: null });
        setLocStatus("idle");
        try {
          const r = await fetch(`/api/geocode?lat=${base.lat}&lng=${base.lng}`);
          if (r.ok) {
            const g: { address: string | null; bairro: string | null; city: string | null } = await r.json();
            const endereco = [g.address, g.bairro, g.city].filter(Boolean).join(" - ") || null;
            setLoc({ ...base, endereco });
          }
        } catch {
          /* fica só com as coordenadas */
        }
      },
      () => setLocStatus("erro"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  }

  const texto = useMemo(() => buildText(f, loc), [f, loc]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Navegadores antigos: copia por uma caixa de texto escondida.
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function limpar() {
    setF(EMPTY);
    pegarLocalizacao();
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="card space-y-5 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-xl font-bold text-ink">Resoluta</h1>
            <p className="text-xs text-inkSoft">Toque nas frases prontas ou digite. Depois é só copiar.</p>
          </div>
          <button type="button" onClick={limpar} className="btn-ghost px-3 py-1.5 text-xs">
            Nova
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-inkSoft">Sinal ao chegar</label>
          <div className="flex flex-wrap items-center gap-1.5">
            {TECS.map((t) => (
              <Chip key={t} on={f.tec === t} onClick={() => set("tec", t)}>
                {t}
              </Chip>
            ))}
            <input
              className="field ml-auto w-28 text-center font-mono"
              inputMode="decimal"
              placeholder="-21"
              value={f.sinal}
              onChange={(e) => set("sinal", e.target.value)}
              aria-label="Sinal em dBm"
            />
          </div>
        </div>

        <Field label="Problema relatado pelo cliente" value={f.problema} onChange={(v) => set("problema", v)} sugestoes={SUGESTOES.problema} />
        <Field label="Constatado no local" value={f.constatado} onChange={(v) => set("constatado", v)} sugestoes={SUGESTOES.constatado} />
        <Field label="Causa do problema" value={f.causa} onChange={(v) => set("causa", v)} sugestoes={SUGESTOES.causa} />
        <Field label="Resolução" value={f.resolucao} onChange={(v) => set("resolucao", v)} sugestoes={SUGESTOES.resolucao} />
        <Field label="Situação final" value={f.final} onChange={(v) => set("final", v)} sugestoes={SUGESTOES.final} />

        {/* Sinal final: o dado mais importante da resoluta, em destaque. */}
        <div className="rounded-2xl bg-stamp/5 p-3 ring-2 ring-stamp/40">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sinal-final" className="text-xs font-bold uppercase tracking-wide text-stamp">
              Sinal final ({f.tec})
            </label>
            <input
              id="sinal-final"
              className="field w-28 text-center font-mono font-semibold"
              inputMode="decimal"
              placeholder="-19"
              value={f.sinalFinal}
              onChange={(e) => set("sinalFinal", e.target.value)}
            />
          </div>
          {!f.sinalFinal.trim() && (
            <p className="mt-1 text-xs text-stamp">Não esqueça de medir e informar o sinal final.</p>
          )}
        </div>
      </div>

      <div className="card space-y-3 p-4 sm:p-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-inkSoft">Dispositivo do assinante</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip on={f.cliPc} onClick={() => set("cliPc", !f.cliPc)}>COMPUTADOR</Chip>
          <Chip on={f.cliPcFast} onClick={() => set("cliPcFast", !f.cliPcFast)}>FAST</Chip>
          <Chip on={f.cliPcGiga} onClick={() => set("cliPcGiga", !f.cliPcGiga)}>GIGA</Chip>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip on={f.cliCel} onClick={() => set("cliCel", !f.cliCel)}>SMARTPHONE</Chip>
          <Chip on={f.cliCelDual} onClick={() => set("cliCelDual", !f.cliCelDual)}>DUAL</Chip>
          <Chip on={f.cliCel24} onClick={() => set("cliCel24", !f.cliCel24)}>APENAS 2.4GHz</Chip>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip on={f.cliTv} onClick={() => set("cliTv", !f.cliTv)}>SMART TV</Chip>
          <Chip on={f.cliTvWifi} onClick={() => set("cliTvWifi", !f.cliTvWifi)}>WI-FI</Chip>
          <Chip on={f.cliTvCabo} onClick={() => set("cliTvCabo", !f.cliTvCabo)}>CABO DE REDE</Chip>
        </div>
        <input className="field" placeholder="Outros (opcional)" value={f.cliOutros} onChange={(e) => set("cliOutros", e.target.value)} />

        <h2 className="pt-2 text-xs font-semibold uppercase tracking-wide text-inkSoft">Técnico</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip on={f.tecPc} onClick={() => set("tecPc", !f.tecPc)}>COMPUTADOR</Chip>
          <Chip on={f.tecPcFast} onClick={() => set("tecPcFast", !f.tecPcFast)}>FAST</Chip>
          <Chip on={f.tecPcGiga} onClick={() => set("tecPcGiga", !f.tecPcGiga)}>GIGA</Chip>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip on={f.tecCel} onClick={() => set("tecCel", !f.tecCel)}>SMARTPHONE</Chip>
          <Chip on={f.tecCelDual} onClick={() => set("tecCelDual", !f.tecCelDual)}>DUAL</Chip>
          <Chip on={f.tecCel24} onClick={() => set("tecCel24", !f.tecCel24)}>APENAS 2.4GHz</Chip>
        </div>
        <input className="field" placeholder="Outros (opcional)" value={f.tecOutros} onChange={(e) => set("tecOutros", e.target.value)} />

        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-inkSoft">Cobertura Wi-Fi:</span>
          <Chip on={f.cobertura === "ok"} onClick={() => set("cobertura", f.cobertura === "ok" ? "" : "ok")}>OK</Chip>
          <Chip on={f.cobertura === "nao"} onClick={() => set("cobertura", f.cobertura === "nao" ? "" : "nao")}>NÃO</Chip>
          <Chip on={f.alterarRouter} onClick={() => set("alterarRouter", !f.alterarRouter)}>ALTERAR O LOCAL DO ROUTER</Chip>
        </div>
      </div>

      <div className="card space-y-2 p-4 sm:p-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-inkSoft">Orientações ao cliente</h2>
        {ORIENTACOES.map((o, i) => (
          <label key={o} className="flex items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[#D9552C]"
              checked={f.orient[i]}
              onChange={() => set("orient", f.orient.map((v, k) => (k === i ? !v : v)))}
            />
            {o}
          </label>
        ))}
      </div>

      <div className="card space-y-2 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-inkSoft">Localização</h2>
          <button type="button" onClick={pegarLocalizacao} className="btn-ghost px-3 py-1.5 text-xs" disabled={locStatus === "busy"}>
            📍 {locStatus === "busy" ? "Buscando…" : "Atualizar"}
          </button>
        </div>
        {loc ? (
          <p className="text-sm text-ink">
            {loc.endereco ?? "Buscando endereço…"}
            <br />
            <span className="font-mono text-xs text-inkSoft">
              {loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}
              {loc.accuracy ? ` · ±${Math.round(loc.accuracy)} m` : ""}
            </span>
          </p>
        ) : (
          <p className="text-sm text-inkSoft">
            {locStatus === "erro"
              ? "Não foi possível pegar o GPS. Libere a localização para o app e toque em Atualizar."
              : "Pegando o GPS…"}
          </p>
        )}
      </div>

      <div className="card p-4 sm:p-6">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-inkSoft">Prévia</h2>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl bg-paper p-3 font-mono text-xs leading-relaxed text-ink ring-1 ring-black/5">
          {texto}
        </pre>
      </div>

      {/* Botão de copiar sempre à mão, acima da barra de novidades */}
      <div className="fixed inset-x-0 bottom-[calc(var(--statusbar-h,0px)+0.75rem)] z-50 px-4">
        <button type="button" onClick={copiar} className="btn-stamp mx-auto flex w-full max-w-md py-4 text-base">
          {copied ? "✓ Resoluta copiada!" : "📋 Copiar Resoluta"}
        </button>
      </div>
    </div>
  );
}
