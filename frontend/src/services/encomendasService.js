import { post } from "./API.js";

// O número é o id que a API devolve (ex.: 12 -> 3DH-000012)
function converterEncomenda(encomenda) {
  return {
    numero: `3DH-${String(encomenda.id).padStart(6, "0")}`,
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
