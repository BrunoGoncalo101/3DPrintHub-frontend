import { get, put } from "./API.js";

// GET /users/me -> { id, name, email, role, phone, address, createdAt }
export function obterPerfil() {
  return get("/users/me");
}

// PUT /users/me (o e-mail não se altera). Os campos vazios vão como null.
export function atualizarPerfil({ nome, telefone, morada }) {
  return put("/users/me", {
    name: nome,
    phone: telefone || null,
    address: morada || null,
  });
}

// PUT /users/me/password -> 204 (sem corpo)
export function alterarPassword({ atual, nova }) {
  return put("/users/me/password", {
    currentPassword: atual,
    newPassword: nova,
  });
}