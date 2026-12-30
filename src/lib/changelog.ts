// Últimas atualizações do app, mostradas na barra de status no rodapé.
// Para anunciar algo novo: adicione um item NO TOPO da lista (o mais recente primeiro).

export type Update = {
  date: string; // AAAA-MM-DD
  text: string;
};

export const UPDATES: Update[] = [
  { date: "2026-12-30", text: "Escala de janeiro (01/01 a 01/02) disponível no topo do app e na Rose 📅" },
  { date: "2026-12-25", text: "Botão Pausa: 1 hora em contagem regressiva, visível para a equipe e nos rankings, com aviso quando faltar 1 minuto ⏸" },
  { date: "2026-12-15", text: "SOS Drop e mapa da equipe: seg a sex 08:00–18:00, sáb e dom 08:00–17:00" },
  { date: "2026-12-15", text: "Botão SOS agora é flutuante: arraste para onde não atrapalhar 🆘" },
  { date: "2026-12-15", text: "Escala: cadastre nome e sobrenome no Perfil e o topo avisa se você trabalha ou está de folga hoje 📅" },
  { date: "2026-12-15", text: "Rose: escala de dezembro (14/12 a 04/01) atualizada" },
  { date: "2026-12-15", text: "Teste de rede: velocidade medida no fast.com (servidor em Natal) e/ou na Cloudflare, à sua escolha" },
  { date: "2026-12-15", text: "Resoluta: agora dá para marcar mais de uma frase pronta em cada campo" },
  { date: "2026-12-15", text: "Resoluta: botão de teste de rede gera o relatório da conexão direto no texto" },
  { date: "2026-12-14", text: "Botão Anulei: conte suas OS anuladas e confira o Pódio das Anuladas 🧹" },
];
