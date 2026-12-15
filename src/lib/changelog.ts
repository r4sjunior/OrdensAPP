// Últimas atualizações do app, mostradas na barra de status no rodapé.
// Para anunciar algo novo: adicione um item NO TOPO da lista (o mais recente primeiro).

export type Update = {
  date: string; // AAAA-MM-DD
  text: string;
};

export const UPDATES: Update[] = [
  { date: "2026-12-15", text: "Menu do topo renovado e sinal Wi-Fi (dBm) com nota Bom/Regular/Ruim no relatório da Resoluta" },
  { date: "2026-12-15", text: "Resoluta: botão de teste de rede gera relatório (ping, jitter, perda, DNS, MTU, IPv4/IPv6, bufferbloat, velocidade) direto no texto" },
  { date: "2026-12-14", text: "Nova Resoluta no topo: preencha com toques e copie o texto pronto, com localização e coordenadas" },
  { date: "2026-12-14", text: "Botão Anulei: conte suas OS anuladas e confira o Pódio das Anuladas (cuidado com a bruxa 🧹)" },
];
