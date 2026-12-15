// Últimas atualizações do app, mostradas na barra de status no rodapé.
// Para anunciar algo novo: adicione um item NO TOPO da lista (o mais recente primeiro).

export type Update = {
  date: string; // AAAA-MM-DD
  text: string;
};

export const UPDATES: Update[] = [
  { date: "2026-12-15", text: "Resoluta: agora dá para marcar mais de uma frase pronta em cada campo" },
  { date: "2026-12-15", text: "Resoluta: botão de teste de rede gera o relatório da conexão direto no texto" },
  { date: "2026-12-15", text: "Novo menu do topo em abas, sem cortar a tela no celular" },
  { date: "2026-12-14", text: "Botão Anulei: conte suas OS anuladas e confira o Pódio das Anuladas 🧹" },
];
