// Classe de cor de cada estado da API na lista de admin
const CLASSES_ESTADO = {
  PENDING_PAYMENT: "admin-estado-pendente",
  PAID: "admin-estado-analise",
  PRINTING: "admin-estado-producao",
  COMPLETED: "admin-estado-envio",
  SHIPPED: "admin-estado-concluido",
  CANCELLED: "admin-estado-rejeitado",
};

export function classeEstadoAdmin(estado) {
  return CLASSES_ESTADO[estado] ?? "admin-estado-pendente";
}

// Estados para onde o back-end deixa passar a partir de cada estado
const TRANSICOES = {
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["PRINTING", "CANCELLED"],
  PRINTING: ["COMPLETED"],
  COMPLETED: ["SHIPPED"],
  SHIPPED: [],
  CANCELLED: [],
};

export function proximosEstados(estado) {
  return TRANSICOES[estado] ?? [];
}

// Texto do botão que leva a cada estado
export const ROTULOS_ACAO = {
  PAID: "Marcar como paga",
  PRINTING: "Iniciar impressão",
  COMPLETED: "Marcar como concluída",
  SHIPPED: "Marcar como enviada",
  CANCELLED: "Cancelar encomenda",
};
