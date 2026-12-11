import { get, patch } from "./API.js";
import { listarMateriais } from "./adminMaterialsService.js";

// GET /admin/colors/{id}/stock?materialId=
// Devolve { colorId, materialId, stockGrams }
function consultarStock(corId, materialId) {
  return get(`/admin/colors/${corId}/stock?materialId=${materialId}`);
}

// PATCH /admin/colors/{id}/stock?materialId=
// SOMA as gramas ao stock que já existe e devolve o novo valor
export async function reporStock(corId, materialId, gramas) {
  const resposta = await patch(
    `/admin/colors/${corId}/stock?materialId=${materialId}`,
    { grams: gramas },
  );
  return Number(resposta.stockGrams);
}

// Não há uma rota com todos os stocks: vem a lista de materiais (com as cores)
// e faz-se um pedido por cor. Devolve uma linha por cor.
export async function listarStocks() {
  const materiais = await listarMateriais();

  const cores = materiais.flatMap((m) =>
    (m.colors ?? []).map((c) => ({
      materialId: m.id,
      material: m.name,
      materialAtivo: m.active,
      corId: c.id,
      cor: c.name,
      hex: c.hexCode,
    })),
  );

  const stocks = await Promise.allSettled(
    cores.map((c) => consultarStock(c.corId, c.materialId)),
  );

  // Sessão expirada: deixa quem chamou tratar disso
  const naoAutorizado = stocks.find(
    (s) => s.status === "rejected" && s.reason?.status === 401,
  );
  if (naoAutorizado) throw naoAutorizado.reason;

  // Se um pedido falhar, o stock dessa cor fica a null (mostra "—")
  return cores.map((c, i) => ({
    ...c,
    stock:
      stocks[i].status === "fulfilled"
        ? Number(stocks[i].value.stockGrams)
        : null,
  }));
}
