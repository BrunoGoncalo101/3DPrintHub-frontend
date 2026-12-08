// Texto e cor de cada estado da API, na lista e no detalhe de admin
const ESTADOS_ADMIN = {
  PENDING_PAYMENT: { rotulo: "Por pagar", classe: "admin-estado-pendente" },
  PAID: { rotulo: "Paga", classe: "admin-estado-analise" },
  PRINTING: { rotulo: "Em Produção", classe: "admin-estado-producao" },
  COMPLETED: { rotulo: "Pronto Envio", classe: "admin-estado-envio" },
  SHIPPED: { rotulo: "Enviada", classe: "admin-estado-concluido" },
  CANCELLED: { rotulo: "Cancelada", classe: "admin-estado-rejeitado" },
};

export function rotuloEstado(estado) {
  return ESTADOS_ADMIN[estado]?.rotulo ?? String(estado ?? "—");
}

export function classeEstadoAdmin(estado) {
  return ESTADOS_ADMIN[estado]?.classe ?? "admin-estado-pendente";
}

// Transições permitidas pela API (PATCH /admin/orders/{id}/state)
export const TRANSICOES = {
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["PRINTING", "CANCELLED"],
  PRINTING: ["COMPLETED"],
  COMPLETED: ["SHIPPED"],
  SHIPPED: [],
  CANCELLED: [],
};

// Texto do botão para cada estado de destino
export const ROTULO_ACAO = {
  PAID: "Marcar como paga",
  PRINTING: "Iniciar Impressão",
  COMPLETED: "Pronto p/ Expedição",
  SHIPPED: "Marcar como enviada",
  CANCELLED: "Cancelar",
};