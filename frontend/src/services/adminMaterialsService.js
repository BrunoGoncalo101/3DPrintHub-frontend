import { del, get, post, put } from "./API.js";

// Devolve todos os materiais (ativos e inativos), cada um com as cores disponíveis
export function listarMateriais() {
  return get("/materials");
}

export function criarMaterial(material) {
  return post("/admin/materials", material);
}

export function editarMaterial(id, material) {
  return put(`/admin/materials/${id}`, material);
}

// O back não apaga: só desativa o material
export function desativarMaterial(id) {
  return del(`/admin/materials/${id}`);
}

export function criarCor(cor) {
  return post("/admin/colors", cor);
}

export function editarCor(id, cor) {
  return put(`/admin/colors/${id}`, cor);
}

// O back não apaga: marca a cor como indisponível
export function desativarCor(id) {
  return del(`/admin/colors/${id}`);
}
