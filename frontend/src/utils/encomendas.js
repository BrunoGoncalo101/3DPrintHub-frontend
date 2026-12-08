// Fases por onde passa uma encomenda, pela ordem dos estados da API
export const FASES_CLIENTE = [
  "Por pagar",
  "Paga",
  "Em impressão",
  "Concluída",
  "Enviada",
];

// Posição de cada estado da API em FASES_CLIENTE
const POSICAO_ESTADO = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  PRINTING: 2,
  COMPLETED: 3,
  SHIPPED: 4,
};

// Posição na linha de fases (-1 se estiver cancelada ou for desconhecido)
export function faseEstado(estado) {
  return POSICAO_ESTADO[estado] ?? -1;
}

// Nome do estado mostrado ao cliente (ex.: "Em impressão" ou "Cancelada")
export function nomeEstado(estado) {
  if (estado === "CANCELLED") return "Cancelada";
  return FASES_CLIENTE[faseEstado(estado)] ?? estado;
}

// Classe de cor do estado: enviada a verde, cancelada a vermelho, o resto a azul
export function classeEstado(estado) {
  if (estado === "CANCELLED") return "estado-cancelada";
  if (estado === "SHIPPED") return "estado-concluida";
  return "estado-curso";
}

// Data em formato português (ex.: "10/11/2026, 11:42")
export function formatarData(dataIso) {
  return new Date(dataIso).toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
