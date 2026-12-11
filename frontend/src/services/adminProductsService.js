import { del, get, post, put } from "./API.js";

// Lista os produtos ativos (o back só devolve os ativos, no máximo 100 por página)
export async function listarProdutos() {
  const pagina = await get("/products?size=100");
  return pagina.content;
}

export function listarCategorias() {
  return get("/categories");
}

export function listarMateriais() {
  return get("/materials");
}

export function criarProduto(produto) {
  return post("/admin/products", produto);
}

export function editarProduto(id, produto) {
  return put(`/admin/products/${id}`, produto);
}

// O back não apaga: só desativa o produto
export function desativarProduto(id) {
  return del(`/admin/products/${id}`);
}
