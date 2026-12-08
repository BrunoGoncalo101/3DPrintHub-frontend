import { get, post } from "./API.js";

// Número mostrado ao cliente (ex.: 12 -> 3DH-000012)
export function referencia(id) {
  return `3DH-${String(id).padStart(6, "0")}`;
}

// POST /orders
// O back-end cria a encomenda com os itens do carrinho de quem tem sessão
// e esvazia o carrinho. Só pede a morada de entrega (texto até 255 caracteres).
export async function criarEncomenda(moradaEntrega) {
  const encomenda = await post("/orders", {
    shippingAddress: moradaEntrega.slice(0, 255),
  });

  return {
    numero: referencia(encomenda.id),
    total: Number(encomenda.total),
  };
}

// GET /orders -> [{ id, status, total, createdAt, itemCount }]
export function listarEncomendas() {
  return get("/orders");
}

// GET /orders/{id} -> { order: { ...linhas }, history: [...] }
export function obterEncomenda(id) {
  return get(`/orders/${id}`);
}