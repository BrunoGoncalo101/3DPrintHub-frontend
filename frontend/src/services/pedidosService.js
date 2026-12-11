import { get, patch, post } from "./API.js"; 

// GET /custom-requests
// ATENÇÃO: o back devolve os pedidos de TODOS os clientes.
// Aqui fica-se só com os de quem tem sessão, mas isto tem de ser
export async function listarPedidos() {
  const [eu, pedidos] = await Promise.all([
    get("/users/me"),
    get("/custom-requests"),
  ]);
  return pedidos.filter((p) => p.userId === eu.id);
}


// POST /custom-requests/{id}/pay (sem corpo; o back sabe quem é pelo token)
// Só funciona com pedidos APPROVED; o pedido passa a PAID
export function pagarPedido(id) {
  return post(`/custom-requests/${id}/pay`);
}

// lê os dados do ficheiro através do orçamento (nome, volume e peso).
// Se falhar, devolve null e a página mostra só o número do ficheiro.
async function obterFicheiro(pedido) {
  try {
    return await get(
      `/files/${pedido.fileId}/budget?materialId=${pedido.materialId}&infillPercent=${pedido.infillPercent}`,
    );
  } catch {
    return null;
  }
}

// pedidos sob medida à espera de decisão do admin (o mais antigo primeiro)
// Junta o nome do cliente, do material, da cor e do ficheiro a cada pedido.
export async function listarPedidosPendentes() {
  const [pedidos, materiais, utilizadores] = await Promise.all([
    get("/custom-requests"),
    get("/materials"),
    get("/admin/users"),
  ]);

  const pendentes = pedidos
    .filter((p) => p.status === "PENDING")
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return Promise.all(
    pendentes.map(async (p) => {
      const material = materiais.find((m) => m.id === p.materialId);
      const cor = material?.colors?.find((c) => c.id === p.colorId);
      const cliente = utilizadores.find((u) => u.id === p.userId);
      const ficheiro = await obterFicheiro(p);

      return {
        id: p.id,
        nome: ficheiro?.originalName ?? `Ficheiro #${p.fileId}`,
        cliente: cliente ? cliente.name : `Cliente #${p.userId}`,
        recebido: p.createdAt,
        material: material?.name ?? "—",
        cor: cor?.name ?? "—",
        quantidade: p.quantity,
        enchimento: p.infillPercent,
        volume: ficheiro ? Number(ficheiro.volumeCm3) : null,
        peso: ficheiro ? Number(ficheiro.estimatedWeightGrams) : null,
        precoEstimado: Number(p.estimatedPrice),
      };
    }),
  );
}

// PATCH /custom-requests/{id}/approve
export function aprovarPedido(id, precoFinal) {
  return patch(`/custom-requests/${id}/approve`, { finalPrice: precoFinal });
}

// PATCH /custom-requests/{id}/reject
export function rejeitarPedido(id, motivo) {
  return patch(`/custom-requests/${id}/reject`, { reason: motivo });
}
