import { get, post, patch, del, urlImagem } from "./API.js";

// Converte um item da API (CartItemResponse) para o formato usado nas páginas
function converterItem(item) {
  return {
    id: item.id,
    tipo: "catalogo",
    origem: "Catálogo oficial",
    sku: null,
    nome: item.productName,
    imagem: urlImagem(item.productImageUrl),
    etiqueta: item.materialName,
    precoUnitario: Number(item.unitPrice),
    quantidade: item.quantity,
    detalhes: [
      { rotulo: "Material", valor: item.materialName },
      { rotulo: "Cor", valor: item.colorName },
    ],
  };
}

// A API devolve sempre o carrinho completo: { items: [...], total }
function converterCarrinho(resposta) {
  return {
    itens: (resposta.items ?? []).map(converterItem),
    total: Number(resposta.total ?? 0),
  };
}

// GET /cart
export async function obterCarrinho() {
  return converterCarrinho(await get("/cart")); 
}

// POST /cart/items (o back-end soma a quantidade se o item já existir)
export async function adicionarItem({
  produtoId,
  materialId,
  corId,
  quantidade,
}) {
  const resposta = await post("/cart/items", { 
    productId: produtoId,
    materialId,
    colorId: corId,
    quantity: quantidade,
  });
  return converterCarrinho(resposta);
}

// PATCH /cart/items/{id}
export async function mudarQuantidadeItem(id, quantidade) {
  const resposta = await patch(`/cart/items/${id}`, { 
    quantity: quantidade,
  });
  return converterCarrinho(resposta);
}

// DELETE /cart/items/{id}
export async function removerItem(id) {
  return converterCarrinho(await del(`/cart/items/${id}`)); 
}
