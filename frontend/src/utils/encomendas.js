import { TAXA_IVA } from "./precos.js";

// Estados da API pela ordem em que uma encomenda avança
// (CANCELLED fica de fora: é um desvio, não uma fase)
export const FASES = [
  { estado: "PENDING_PAYMENT", nome: "Por pagar" },
  { estado: "PAID", nome: "Paga" },
  { estado: "PRINTING", nome: "Em impressão" },
  { estado: "COMPLETED", nome: "Concluída" },
  { estado: "SHIPPED", nome: "Enviada" },
];

// Posição do estado em FASES (-1 se for CANCELLED ou desconhecido)
export function posicaoFase(estado) {
  return FASES.findIndex((fase) => fase.estado === estado);
}

// Nome do estado mostrado ao cliente
export function nomeEstado(estado) {
  if (estado === "CANCELLED") return "Cancelada";
  return FASES[posicaoFase(estado)]?.nome ?? String(estado ?? "—");
}

// Classe de cor: enviada a verde, cancelada a vermelho, o resto a azul
export function classeEstado(estado) {
  if (estado === "CANCELLED") return "estado-cancelada";
  if (estado === "SHIPPED") return "estado-concluida";
  return "estado-curso";
}

// IVA que já vem incluído no total (os preços já têm IVA)
export function ivaIncluido(total) {
  return (total / (1 + TAXA_IVA)) * TAXA_IVA;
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