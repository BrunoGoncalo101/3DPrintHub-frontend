import { useEffect, useState } from "react";
import {
  encomendasPorEstado,
  materiaisMaisUsados,
  vendasPorMes,
} from "../services/adminStatsService.js";
import { nomeEstado } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

// Nomes curtos dos meses (iguais em qualquer browser)
const MESES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

// "out 2026" a partir do ano e do mês (1 a 12)
function nomeMes(ano, mes) {
  return `${MESES[mes - 1]} ${ano}`;
}

// Percentagem de um valor face ao maior (para a largura/altura das barras)
function percentagem(valor, maximo) {
  return maximo > 0 ? Math.round((valor / maximo) * 100) : 0;
}

export default function AdminStatsPage() {
  const [vendas, setVendas] = useState([]);
  const [estados, setEstados] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Pede as 3 estatísticas ao mesmo tempo quando a página abre
  useEffect(() => {
    let ativo = true;
    Promise.all([vendasPorMes(), encomendasPorEstado(), materiaisMaisUsados()])
      .then(([listaVendas, listaEstados, listaMateriais]) => {
        if (!ativo) return;
        setVendas(listaVendas);
        setEstados(listaEstados);
        setMateriais(listaMateriais);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (carregando) {
    return (
      <section className="admin">
        <p className="admin-vazio">A carregar...</p>
      </section>
    );
  }

  // Totais para os cartões de resumo
  const totalVendido = vendas.reduce((soma, v) => soma + v.totalSales, 0);
  const totalPagas = vendas.reduce((soma, v) => soma + v.orderCount, 0);
  const totalEncomendas = estados.reduce((soma, e) => soma + e.count, 0);
  const maiorVenda = Math.max(0, ...vendas.map((v) => v.totalSales));
  const maiorMaterial = Math.max(0, ...materiais.map((m) => m.totalUnits));

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Estatísticas</h1>
          <p className="admin-subtitulo">
            Vendas, estado das encomendas e materiais mais usados.
          </p>
        </div>
      </div>

      {erro && (
        <p className="admin-aviso admin-aviso-erro" role="alert">
          {erro}
        </p>
      )}

      {/* Resumo */}
      <div className="admin-stats-resumo">
        <div className="admin-cartao">
          <p className="admin-mono admin-rotulo">Total vendido</p>
          <p className="admin-stats-numero">{formatarPreco(totalVendido)}</p>
        </div>
        <div className="admin-cartao">
          <p className="admin-mono admin-rotulo">Encomendas pagas</p>
          <p className="admin-stats-numero">{totalPagas}</p>
        </div>
        <div className="admin-cartao">
          <p className="admin-mono admin-rotulo">Encomendas no total</p>
          <p className="admin-stats-numero">{totalEncomendas}</p>
        </div>
      </div>

      {/* Vendas por mês: barras verticais */}
      <div className="admin-cartao">
        <div className="admin-cartao-topo">
          <h2>Vendas por mês</h2>
          <span className="admin-mono admin-suave">
            Encomendas pagas ou mais à frente
          </span>
        </div>
        {vendas.length === 0 ? (
          <p className="admin-suave">Ainda não há vendas.</p>
        ) : (
          <div className="admin-stats-colunas">
            {vendas.map((v) => (
              <div key={`${v.year}-${v.month}`} className="admin-stats-coluna">
                <span className="admin-mono">
                  {formatarPreco(v.totalSales)}
                </span>
                <div className="admin-stats-pista">
                  <div
                    className="admin-stats-barra"
                    style={{
                      height: `${percentagem(v.totalSales, maiorVenda)}%`,
                    }}
                    title={`${v.orderCount} encomendas`}
                  />
                </div>
                <span className="admin-forte">{nomeMes(v.year, v.month)}</span>
                <small>{v.orderCount} encomendas</small>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Encomendas por estado: um cartão por estado */}
      <div className="admin-cartao">
        <div className="admin-cartao-topo">
          <h2>Encomendas por estado</h2>
        </div>
        <div className="admin-stats-estados">
          {estados.map((e) => (
            <div key={e.status} className="admin-stats-estado">
              <p className="admin-stats-numero">{e.count}</p>
              <p className="admin-suave">{nomeEstado(e.status)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Materiais mais usados: barras horizontais (loja + sob medida) */}
      <div className="admin-cartao">
        <div className="admin-cartao-topo">
          <h2>Materiais mais usados</h2>
          <span className="admin-stats-legenda">
            <span className="admin-stats-ponto admin-stats-loja" /> Loja
            <span className="admin-stats-ponto admin-stats-medida" /> Sob medida
          </span>
        </div>
        {materiais.length === 0 ? (
          <p className="admin-suave">Ainda não há dados.</p>
        ) : (
          materiais.map((m) => (
            <div key={m.materialId} className="admin-stats-linha">
              <span className="admin-forte">{m.materialName}</span>
              <div className="admin-stats-pista-h">
                <div
                  className="admin-stats-loja"
                  style={{
                    width: `${percentagem(m.orderUnits, maiorMaterial)}%`,
                  }}
                />
                <div
                  className="admin-stats-medida"
                  style={{
                    width: `${percentagem(m.customRequestUnits, maiorMaterial)}%`,
                  }}
                />
              </div>
              <span className="admin-mono">
                {m.totalUnits} un ({m.orderUnits} + {m.customRequestUnits})
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
