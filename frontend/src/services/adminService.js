import { get, patch } from "./API.js";

// GET /admin/orders
// -> [{ id, customerName, customerEmail, status, total, createdAt, itemCount }]
export function listarEncomendasAdmin() {
  return get("/admin/orders");
}

// PATCH /admin/orders/{id}/state (o back só aceita algumas transições)
export function mudarEstadoEncomenda(id, status) {
  return patch(`/admin/orders/${id}/state`, { status });
}

// GET /admin/orders/{id}/history
// -> [{ previousStatus, newStatus, changedBy, changedAt }]
export function obterHistorico(id) {
  return get(`/admin/orders/${id}/history`);
}

// GET /admin/users -> [{ id, name, email, role, active, createdAt }]
export function listarUtilizadores() {
  return get("/admin/users");
}

// GET /custom-requests (para um administrador devolve os de todos os clientes)
export function listarPedidosAdmin() {
  return get("/custom-requests");
}

// PATCH /custom-requests/{id}/start-production (PAID -> IN_PRODUCTION)
export function iniciarProducao(id) {
  return patch(`/custom-requests/${id}/start-production`);
}

// PATCH /custom-requests/{id}/complete (IN_PRODUCTION -> COMPLETED)
export function concluirPedido(id) {
  return patch(`/custom-requests/${id}/complete`);
}

// PATCH /custom-requests/{id}/approve (o preço final tem de ser maior que 0)
export function aprovarPedido(id, precoFinal) {
  return patch(`/custom-requests/${id}/approve`, { finalPrice: precoFinal });
}

// PATCH /custom-requests/{id}/reject
export function rejeitarPedido(id, motivo) {
  return patch(`/custom-requests/${id}/reject`, { reason: motivo });
}