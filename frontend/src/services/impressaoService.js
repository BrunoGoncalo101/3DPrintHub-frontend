import { get, post, postForm } from "./API.js";

// Materiais disponíveis: [{ id, name, pricePerGram, density, active, colors }]
// Cada material já traz as suas cores em "colors" [{ id, name, hexCode }]
export function listarMateriais() {
  return get("/materials");
}

// Dados de quem tem sessão iniciada ({ id, name, email, ... })
export function obterUtilizador() {
  return get("/users/me");
}

// Passo 1: envia o ficheiro STL.
// Devolve { id, originalName, format, volumeCm3, dimensionX, dimensionY, dimensionZ, ... }
export function enviarFicheiro(ficheiro, userId) {
  const dados = new FormData();
  dados.append("file", ficheiro);
  // O back recebe o userId no endereço (?userId=), não no formulário
  return postForm(`/files?userId=${encodeURIComponent(userId)}`, dados);
}

// Passo 2: calcula o orçamento (não cria nenhum pedido).
// GET /files/{id}/budget
// Devolve { volumeCm3, materialName, infillPercent, estimatedWeightGrams, totalPrice }
export function pedirOrcamento({
  ficheiroId,
  materialId,
  corId,
  enchimento,
  quantidade,
}) {
  const params = new URLSearchParams({
    materialId,
    infillPercent: enchimento,
    quantity: quantidade,
  });
  if (corId) params.set("colorId", corId);
  return get(`/files/${ficheiroId}/budget?${params}`);
}

// Passo 3: faz o pedido de impressão com este orçamento.
// POST /custom-requests (fica PENDING até a loja o aprovar)
export function criarPedido({
  ficheiroId,
  materialId,
  corId,
  enchimento,
  quantidade,
  userId,
}) {
  return post("/custom-requests", {
    fileId: ficheiroId,
    materialId,
    colorId: corId,
    infillPercent: enchimento,
    quantity: quantidade,
    userId,
  });
}