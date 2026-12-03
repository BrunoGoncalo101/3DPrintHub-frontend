import { get, post, postForm } from "./API.js";

// Materiais disponíveis: [{ id, name, pricePerGram, density, active, colors }]
// Cada material já traz as suas cores em "colors" [{ id, name, hexCode }]
export function listarMateriais() {
  return get("/materials"); // NOVO: rota em inglês
}

// Dados de quem tem sessão iniciada ({ id, name, email, ... })
export function obterUtilizador() {
  return get("/users/me");
}

// Envia o ficheiro STL. Devolve { id, originalName, format, volumeCm3, ... }
// Recebe o userId (antes ia buscá-lo aqui dentro)
export function enviarFicheiro(ficheiro, userId) {
  const dados = new FormData();
  dados.append("file", ficheiro);
  // NOVO: o back recebe o userId no endereço (?userId=), não no formulário
  return postForm(`/files?userId=${encodeURIComponent(userId)}`, dados);
}

// POST /custom-requests
// Devolve { id, estimatedPrice, status: "PENDING", ... }
export function pedirOrcamento({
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
