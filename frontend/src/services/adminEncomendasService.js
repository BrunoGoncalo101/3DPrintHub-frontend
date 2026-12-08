import { get, patch } from "./API.js";
import { idEncomenda, numeroEncomenda } from "./encomendasService.js";

// Número inválido: é o mesmo que não existir
function idOuErro(numero) {
  const id = idEncomenda(numero);
  if (id === null) {
    throw Object.assign(new Error("Encomenda não encontrada."), {
      status: 404,
    });
  }
  return id;
}

// GET /admin/orders
// Todas as encomendas, da mais recente para a mais antiga.
// As de convidado vêm com o nome "Convidado" (e o email pode faltar).
export async function listarEncomendasAdmin() {
  const encomendas = await get("/admin/orders");

  return encomendas.map((e) => ({
    numero: numeroEncomenda(e.id),
    cliente: e.customerName,
    email: e.customerEmail,
    estado: e.status,
    total: Number(e.total),
    data: e.createdAt,
    artigos: e.itemCount,
  }));
}

// GET /admin/orders/{id}/history
// Mudanças de estado, da mais antiga para a mais recente.
export async function obterHistoricoAdmin(numero) {
  const historico = await get(`/admin/orders/${idOuErro(numero)}/history`);

  return historico.map((h) => ({
    de: h.previousStatus,
    para: h.newStatus,
    por: h.changedBy,
    quando: h.changedAt,
  }));
}

// PATCH /admin/orders/{id}/state
// O back-end só aceita as transições permitidas (ver utils/admin.js).
export async function mudarEstadoAdmin(numero, estado) {
  await patch(`/admin/orders/${idOuErro(numero)}/state`, { status: estado });
}
