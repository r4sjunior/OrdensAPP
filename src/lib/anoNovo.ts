// Vinheta de Ano Novo: abre sozinha a partir das 08:00 de 01/01/2027 (horário de Natal,
// UTC-3) e some à meia-noite. Usa o relógio, então quem abrir mais tarde no dia também vê.
export const ANO_NOVO_FROM = Date.parse("2027-01-01T08:00:00-03:00");
export const ANO_NOVO_UNTIL = Date.parse("2027-01-02T00:00:00-03:00");

export const isAnoNovo = (now: number = Date.now()) => now >= ANO_NOVO_FROM && now < ANO_NOVO_UNTIL;
