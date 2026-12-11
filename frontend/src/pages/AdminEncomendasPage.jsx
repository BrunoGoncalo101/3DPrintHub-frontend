import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarEncomendasAdmin } from "../services/adminService.js";
import { referencia } from "../services/encomendasService.js";
import { TRANSICOES, classeEstadoAdmin, rotuloEstado } from "../utils/admin.js";
import { formatarData } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

const POR_PAGINA = 5;

// Estados que contam como vendas (o mesmo critério das estatísticas da API)
const VENDIDAS = ["PAID", "PRINTING", "COMPLETED", "SHIPPED"];

// Separadores: nome -> estados incluídos (null = todos)
const GRUPOS = {
  Todas: null,
  "Por pagar": ["PENDING_PAYMENT"],
  "Em curso": ["PAID", "PRINTING", "COMPLETED"],
  Enviadas: ["SHIPPED"],
  Canceladas: ["CANCELLED"],
};

function pertence(encomenda, grupo) {
  const estados = GRUPOS[grupo];
  return !estados || estados.includes(encomenda.status);
}

export default function AdminEncomendasPage() {
  const [encomendas, setEncomendas] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [recarregar, setRecarregar] = useState(0);
  const [pesquisa, setPesquisa] = useState("");
  const [grupo, setGrupo] = useState("Todas");
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    let ativo = true;
    listarEncomendasAdmin()
      .then((lista) => {
        if (ativo) {
          setEncomendas(lista);
          setErro("");
        }
      })
      .catch((err) => {
        if (ativo) setErro(err.message);
      })
      .finally(() => {
        if (ativo) setACarregar(false);
      });
    return () => {
      ativo = false;
    };
  }, [recarregar]);

  // Números do topo
  const porPagar = encomendas.filter((e) => e.status === "PENDING_PAYMENT");
  const emProducao = encomendas.filter((e) => e.status === "PRINTING");
  const faturado = encomendas
    .filter((e) => VENDIDAS.includes(e.status))
    .reduce((soma, e) => soma + Number(e.total), 0);

  const texto = pesquisa.trim().toLowerCase();
  const filtradas = encomendas.filter((e) => {
    if (!pertence(e, grupo)) return false;
    if (!texto) return true;
    return [referencia(e.id), e.customerName, e.customerEmail].some((campo) =>
      (campo ?? "").toLowerCase().includes(texto),
    );
  });

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const visiveis = filtradas.slice(inicio, inicio + POR_PAGINA);

  function mudarGrupo(novo) {
    setGrupo(novo);
    setPagina(1);
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Lista de Encomendas</h1>
          <p className="admin-subtitulo">
            Supervisiona o estado das encomendas e o progresso em fábrica.
          </p>
        </div>
        <div className="admin-topo-botoes">
          <button
            type="button"
            className="admin-botao admin-botao-contorno"
            onClick={() => setRecarregar((n) => n + 1)}
          >
            Atualizar
          </button>
        </div>
      </div>

      <p className="admin-resumo">
        <span>
          Total: <strong>{encomendas.length}</strong>
        </span>
        <span>
          Por pagar: <strong className="admin-laranja">{porPagar.length}</strong>
        </span>
        <span>
          Em Produção: <strong className="admin-azul">{emProducao.length}</strong>{" "}
          ativas
        </span>
        <span>
          Faturado: <strong>{formatarPreco(faturado)}</strong>
        </span>
      </p>

      <div className="admin-filtros">
        <input
          type="search"
          className="admin-pesquisa"
          placeholder="Filtrar por referência, cliente ou e-mail..."
          aria-label="Filtrar encomendas"
          value={pesquisa}
          onChange={(e) => {
            setPesquisa(e.target.value);
            setPagina(1);
          }}
        />
        <div className="admin-separadores">
          {Object.keys(GRUPOS).map((nome) => (
            <button
              key={nome}
              type="button"
              className={grupo === nome ? "ativo" : ""}
              onClick={() => mudarGrupo(nome)}
            >
              {nome} ({encomendas.filter((e) => pertence(e, nome)).length})
            </button>
          ))}
        </div>
      </div>

      <div className="admin-tabela">
        <div className="admin-tabela-cabecalho">
          <span>Encomenda</span>
          <span>Cliente</span>
          <span>Artigos</span>
          <span>Data</span>
          <span className="admin-direita">Valor</span>
          <span>Estado</span>
          <span className="admin-direita">Ação</span>
        </div>

        {aCarregar ? (
          <p className="admin-vazio">A carregar...</p>
        ) : erro ? (
          <p className="admin-vazio">{erro}</p>
        ) : visiveis.length === 0 ? (
          <p className="admin-vazio">Nenhuma encomenda corresponde ao filtro.</p>
        ) : (
          visiveis.map((e) => (
            <div key={e.id} className="admin-tabela-linha">
              <span>
                <Link to={`/admin/encomendas/${e.id}`} className="admin-codigo">
                  #{referencia(e.id)}
                </Link>
              </span>
              <span>
                <strong>{e.customerName}</strong>
                <small>{e.customerEmail}</small>
              </span>
              <span>
                {e.itemCount === 1 ? "1 artigo" : `${e.itemCount} artigos`}
              </span>
              <span>{formatarData(e.createdAt)}</span>
              <span className="admin-direita admin-valor">
                {formatarPreco(Number(e.total))}
              </span>
              <span>
                <span className={`admin-estado ${classeEstadoAdmin(e.status)}`}>
                  {rotuloEstado(e.status)}
                </span>
              </span>
              <span className="admin-direita">
                <Link
                  to={`/admin/encomendas/${e.id}`}
                  className={
                    e.status === "PAID"
                      ? "admin-acao admin-acao-destaque"
                      : "admin-acao"
                  }
                >
                  {TRANSICOES[e.status]?.length
                    ? "Ver & Mudar Estado →"
                    : "Ver Encomenda →"}
                </Link>
              </span>
            </div>
          ))
        )}

        <div className="admin-paginacao">
          <span>
            A mostrar{" "}
            <strong>
              {filtradas.length === 0 ? 0 : inicio + 1} -{" "}
              {inicio + visiveis.length}
            </strong>{" "}
            de <strong>{filtradas.length}</strong> encomendas
          </span>
          <div>
            <button
              type="button"
              disabled={paginaAtual === 1}
              onClick={() => setPagina(paginaAtual - 1)}
            >
              ← Anterior
            </button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={n === paginaAtual ? "ativo" : ""}
                onClick={() => setPagina(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={paginaAtual === totalPaginas}
              onClick={() => setPagina(paginaAtual + 1)}
            >
              Seguinte →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}