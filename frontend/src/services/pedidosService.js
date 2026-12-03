import { get } from "./API.js";

// GET /custom-requests
// ATENÇÃO: o back devolve os pedidos de TODOS os clientes.
// Aqui fica-se só com os de quem tem sessão, mas isto tem de ser
// corrigido no back (o front não deve receber pedidos de outros).
export async function listarPedidos() {
  const [eu, pedidos] = await Promise.all([
    get("/users/me"),
    get("/custom-requests"),
  ]);
  return pedidos.filter((p) => p.userId === eu.id);
}

// NOVO: removido aceitarOrcamento: a API nova não tem rota para o cliente aceitar
