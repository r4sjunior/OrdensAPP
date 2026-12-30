import { ESCALA, ESCALA_DIAS, ESCALA_INICIO } from "./escalaDados";

// Verificação automática da escala pelo nome e sobrenome que o técnico cadastra no perfil
// (fica no Clerk em unsafeMetadata.nomeEscala e não aparece nos rankings).

const HORARIO: Record<string, string> = { A: "08:00–17:30", B: "08:00–17:00", C: "08:30–18:00", E: "08:30–17:30" };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

// A coluna da escala casa quando todos os nomes dela estão no nome cadastrado
// ("Alex Pinheiro" precisa de "alex" e "pinheiro"; "Gildênio" basta "gildenio").
// Se mais de uma casar, fica a com mais nomes; empate = ambíguo.
export function acharNaEscala(nome: string): string | null {
  const meu = new Set(norm(nome));
  if (!meu.size) return null;
  const casam = Object.keys(ESCALA).filter((col) => norm(col).every((p) => meu.has(p)));
  if (!casam.length) return null;
  const max = Math.max(...casam.map((c) => norm(c).length));
  const melhores = casam.filter((c) => norm(c).length === max);
  return melhores.length === 1 ? melhores[0] : null;
}

export type DiaEscala = { tipo: "trabalho"; horario: string } | { tipo: "folga"; dsr: boolean } | { tipo: "ferias" } | null;

// Data de hoje em Natal (UTC-3), como "AAAA-MM-DD".
export function hojeNatal(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(d);
}

export function diaDe(coluna: string, iso: string): DiaEscala {
  const i = Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${ESCALA_INICIO}T12:00:00Z`)) / 86400000);
  if (i < 0 || i >= ESCALA_DIAS) return null;
  const c = ESCALA[coluna]?.[i];
  if (c === "D" || c === "L") return { tipo: "folga", dsr: c === "D" };
  if (c === "F") return { tipo: "ferias" };
  return c && HORARIO[c] ? { tipo: "trabalho", horario: HORARIO[c] } : null;
}

export const somaDia = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export type StatusEscala =
  | { estado: "sem-nome" }
  | { estado: "nao-achado" }
  | { estado: "fora"; coluna: string }
  | { estado: "ok"; coluna: string; hoje: NonNullable<DiaEscala>; amanha: DiaEscala };

export function statusEscala(nome: string | null | undefined, agora = new Date()): StatusEscala {
  if (!nome?.trim()) return { estado: "sem-nome" };
  const coluna = acharNaEscala(nome);
  if (!coluna) return { estado: "nao-achado" };
  const hoje = hojeNatal(agora);
  const d = diaDe(coluna, hoje);
  if (!d) return { estado: "fora", coluna };
  return { estado: "ok", coluna, hoje: d, amanha: diaDe(coluna, somaDia(hoje, 1)) };
}

// Todos os dias da escala de um técnico, para a janela "minha escala".
export function escalaCompleta(coluna: string): { iso: string; dia: DiaEscala }[] {
  return Array.from({ length: ESCALA_DIAS }, (_, i) => {
    const iso = somaDia(ESCALA_INICIO, i);
    return { iso, dia: diaDe(coluna, iso) };
  });
}
