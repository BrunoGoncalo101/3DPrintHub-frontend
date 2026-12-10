import { get, patch } from "./API.js";

// GET /admin/users -> [{ id, name, email, role, active, createdAt }]
export function listarUtilizadoresAdmin() {
  return get("/admin/users");
}

// PATCH /admin/users/{id}/profile com { role: "ADMIN" | "CUSTOMER" }
export function mudarPerfil(id, role) {
  return patch(`/admin/users/${id}/profile`, { role });
}

// PATCH /admin/users/{id}/block e /unblock (sem corpo)
export function bloquearUtilizador(id) {
  return patch(`/admin/users/${id}/block`);
}

export function desbloquearUtilizador(id) {
  return patch(`/admin/users/${id}/unblock`);
}