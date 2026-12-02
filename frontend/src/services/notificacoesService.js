import { get, patch } from "./API.js";

// GET /notificacoes/nao-lidas/total
export async function obterTotalNaoLidas() {
  const dados = await get("/notificacoes/nao-lidas/total");
  if (typeof dados === "number") return dados;
  const valor = dados ? Object.values(dados)[0] : 0;
  return Number(valor) || 0;
}

// GET /notificacoes
// Aceita uma lista simples ou uma resposta paginada ({ content: [...] })
export async function obterNotificacoes() {
  const dados = await get("/notificacoes");
  return Array.isArray(dados) ? dados : (dados?.content ?? []);
}

// PATCH /notificacoes/{id}/lida
export function marcarComoLida(id) {
  return patch(`/notificacoes/${id}/lida`, {});
}

// PATCH /notificacoes/lidas
export function marcarTodasComoLidas() {
  return patch("/notificacoes/lidas", {});
}
