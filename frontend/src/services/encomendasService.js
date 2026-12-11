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

// GET /orders
// Encomendas de quem tem sessão, da mais recente para a mais antiga.
// "artigos" é o total de unidades da encomenda 
export async function listarEncomendas() {
  const encomendas = await get("/orders");

  return encomendas.map((e) => ({
    numero: numeroEncomenda(e.id),
    estado: e.status,
    data: e.createdAt,
    artigos: e.itemCount,
    total: Number(e.total),
  }));
}

// GET /orders/{id}
// O número da encomenda (3DH-000012) é o id com zeros à frente.
export async function obterEncomenda(numero) {
  const id = idEncomenda(numero);
  if (id === null) {
    throw Object.assign(new Error("Encomenda não encontrada."), {
      status: 404,
    });
  }

  const { order } = await get(`/orders/${id}`);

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