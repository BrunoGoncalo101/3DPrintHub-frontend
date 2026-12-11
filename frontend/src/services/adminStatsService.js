import { get } from "./API.js";

// [{ year, month, orderCount, totalSales }] só de encomendas pagas ou mais à frente
export function vendasPorMes() {
  return get("/admin/stats/sales-by-month");
}

// [{ status, count }] com todos os estados (incluindo os que têm 0)
export function encomendasPorEstado() {
  return get("/admin/stats/orders-by-status");
}

// [{ materialName, orderUnits, customRequestUnits, totalUnits }]
export function materiaisMaisUsados(limite = 5) {
  return get(`/admin/stats/top-materials?limite=${limite}`);
}
