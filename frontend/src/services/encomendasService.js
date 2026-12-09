import { get, post } from "./API.js";

// O número é o id que a API devolve (ex.: 12 -> 3DH-000012)
export function numeroEncomenda(id) {
  return `3DH-${String(id).padStart(6, "0")}`;
}

// O contrário: 3DH-000012 -> 12 (ou null se o número não for válido)
export function idEncomenda(numero) {
  const id = Number(String(numero).replace("3DH-", ""));
  return Number.isInteger(id) && id >= 1 ? id : null;
}

function converterEncomenda(encomenda) {
  return {
    id: encomenda.id, // Preciso para pagar a encomenda
    numero: numeroEncomenda(encomenda.id),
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
    numero: numeroEncomenda(order.id),
    estado: order.status,
    data: order.createdAt,
    morada: order.shippingAddress,
    subtotal: Number(order.subtotal),
    portes: Number(order.shippingCost),
    total: Number(order.total),
    itens: order.lines.map((linha, indice) => ({
      id: indice,
      nome: linha.productName,
      detalhes: `${linha.materialName} · ${linha.colorName}`,
      quantidade: linha.quantity,
      precoUnitario: Number(linha.unitPrice),
    })),
  };
}
