import { get } from "./API.js";

// GET /admin/audit-logs?entidade=&limite=
// Os registos mais recentes vêm primeiro. O back aceita limite de 1 a 200.
export async function listarAuditoria(entidade, limite) {
  const parametros = new URLSearchParams({ limite: String(limite) });
  if (entidade) parametros.set("entidade", entidade);

  const registos = await get(`/admin/audit-logs?${parametros}`);

  return registos.map((r) => ({
    id: r.id,
    data: r.createdAt,
    email: r.userEmail,
    acao: r.action,
    entidade: r.entity,
    entidadeId: r.entityId,
    detalhes: r.details,
  }));
}
