import { get, post, put, del } from "./API.js";

// GET /categories -> [{ id, name, active }]
// (o Swagger diz que só devolve as ativas, ver a nota abaixo)
export function listarCategorias() {
  return get("/categories");
}

// POST /admin/categories
export function criarCategoria(nome) {
  return post("/admin/categories", { name: nome, active: true });
}

// PUT /admin/categories/{id}: muda o nome e/ou ativa a categoria
export function atualizarCategoria(id, { nome, ativa }) {
  return put(`/admin/categories/${id}`, { id, name: nome, active: ativa });
}

// DELETE /admin/categories/{id}: desativa a categoria
export function desativarCategoria(id) {
  return del(`/admin/categories/${id}`);
}