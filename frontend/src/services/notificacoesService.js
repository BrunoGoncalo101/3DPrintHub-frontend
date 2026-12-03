import { get, patch } from "./API.js";

// GET /notifications/unread/total
export async function obterTotalNaoLidas() {
  const dados = await get("/notifications/unread/total"); 
  if (typeof dados === "number") return dados;
  const valor = dados ? Object.values(dados)[0] : 0;
  return Number(valor) || 0;
}

// GET /notifications
// Aceita uma lista simples ou uma resposta paginada ({ content: [...] })
export async function obterNotificacoes() {
  const dados = await get("/notifications"); 
  return Array.isArray(dados) ? dados : (dados?.content ?? []);
}

// PATCH /notifications/{id}/read
export function marcarComoLida(id) {
  return patch(`/notifications/${id}/read`, {}); 
}

// PATCH /notifications/read
export function marcarTodasComoLidas() {
  return patch("/notifications/read", {}); 
}
