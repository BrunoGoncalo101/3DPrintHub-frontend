import { get, post } from "./API.js";

// Número mostrado ao cliente (ex.: 12 -> 3DH-000012)
export function referencia(id) {
  return `3DH-${String(id).padStart(6, "0")}`;
}

// Só o que o checkout precisa: id (para pagar), número e total
function converterEncomenda(encomenda) {
  return {
    id: encomenda.id,
    numero: referencia(encomenda.id),
    total: Number(encomenda.total),
  };
}

// POST /orders
// O back-end cria a encomenda com os itens do carrinho de quem tem sessão
// e esvazia o carrinho. Só pede a morada de entrega (texto até 255 caracteres).
export async function criarEncomenda(moradaEntrega) {
  const encomenda = await post("/orders", {
    shippingAddress: moradaEntrega.slice(0, 255),
  });

  return converterEncomenda(encomenda);
}

// POST /orders/guest
// Compra sem conta: o carrinho do convidado fica no browser,
// por isso os artigos seguem no próprio pedido.
export async function criarEncomendaConvidado({
  nome,
  email,
  telemovel,
  moradaEntrega,
  itens,
}) {
  const encomenda = await post("/orders/guest", {
    name: nome.slice(0, 100),
    email,
    phone: telemovel.slice(0, 20),
    shippingAddress: moradaEntrega.slice(0, 255),
    items: itens.map((item) => ({
      productId: item.produtoId,
      materialId: item.materialId,
      colorId: item.corId,
      quantity: item.quantidade,
    })),
  });

  return converterEncomenda(encomenda);
}

// POST /orders/{id}/payment (pagamento simulado de quem tem sessão)
export async function pagarEncomenda(id) {
  return converterEncomenda(await post(`/orders/${id}/payment`, {}));
}

// POST /orders/guest/{id}/payment
// O convidado indica o email usado na encomenda
export async function pagarEncomendaConvidado(id, email) {
  return converterEncomenda(
    await post(`/orders/guest/${id}/payment`, { contact: email }),
  );
}

// GET /orders -> [{ id, status, total, createdAt, itemCount }]
export function listarEncomendas() {
  return get("/orders");
}

// GET /orders/{id} -> { order: { ...linhas }, history: [...] }
export function obterEncomenda(id) {
  return get(`/orders/${id}`);
}
