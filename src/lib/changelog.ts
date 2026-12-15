// Últimas atualizações do app, mostradas na barra de status no rodapé.
// Para anunciar algo novo: adicione um item NO TOPO da lista (o mais recente primeiro).

export type Update = {
  date: string; // AAAA-MM-DD
  text: string;
};

export const UPDATES: Update[] = [
  { date: "2026-12-15", text: "Escala: cadastre nome e sobrenome no Perfil e o topo avisa se você trabalha ou está de folga hoje 📅" },
  { date: "2026-12-15", text: "Rose: escala de dezembro (14/12 a 04/01) atualizada" },
  { date: "2026-12-15", text: "Teste de rede: velocidade medida no fast.com (servidor em Natal) e/ou na Cloudflare, à sua escolha" },
  { date: "2026-12-15", text: "Resoluta: agora dá para marcar mais de uma frase pronta em cada campo" },
  { date: "2026-12-15", text: "Resoluta: botão de teste de rede gera o relatório da conexão direto no texto" },
  { date: "2026-12-14", text: "Botão Anulei: conte suas OS anuladas e confira o Pódio das Anuladas 🧹" },
];
