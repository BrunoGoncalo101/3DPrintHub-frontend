import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { listarEncomendasAdmin } from "../services/adminEncomendasService.js";
import { classeEstadoAdmin } from "../utils/admin.js";
import { formatarData, nomeEstado } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

const POR_PAGINA = 5;

// Separadores da lista: cada um junta alguns estados da API
const GRUPOS = [
  { id: "todas", rotulo: "Todas", estados: null },
  { id: "pagar", rotulo: "Por pagar", estados: ["PENDING_PAYMENT"] },
  {
    id: "curso",
    rotulo: "Em curso",
    estados: ["PAID", "PRINTING", "COMPLETED"],
  },
  { id: "enviadas", rotulo: "Enviadas", estados: ["SHIPPED"] },
  { id: "canceladas", rotulo: "Canceladas", estados: ["CANCELLED"] },
];

export default function AdminEncomendasPage() {
  const { terminarSessao } = useAuth();
  const [encomendas, setEncomendas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0); // muda quando se carrega em Atualizar
  const [pesquisa, setPesquisa] = useState("");
  const [grupo, setGrupo] = useState("todas");
  const [pagina, setPagina] = useState(1);

  // Pede à API todas as encomendas
  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    listarEncomendasAdmin()
      .then((lista) => {
        if (!ativo) return;
        setEncomendas(lista);
        setErro("");
      })
      .catch((e) => {
        if (!ativo) return;
        if (e.status === 401)
          terminarSessao(); // sessão expirada
        else setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [versao, terminarSessao]);

  function atualizar() {
    setCarregando(true);
    setVersao((v) => v + 1);
  }

  const contar = (estados) =>
    encomendas.filter((e) => estados.includes(e.estado)).length;

  // Números do topo, calculados a partir das encomendas
  const porPagar = contar(["PENDING_PAYMENT"]);
  const emImpressao = contar(["PRINTING"]);
  const hoje = new Date().toDateString();
  const faturado = encomendas
    .filter(
      (e) =>
        e.estado !== "CANCELLED" && new Date(e.data).toDateString() === hoje,
    )
    .reduce((soma, e) => soma + e.total, 0);

  const estadosDoGrupo = GRUPOS.find((g) => g.id === grupo).estados;
  const texto = pesquisa.trim().toLowerCase();
  const filtradas = encomendas.filter((e) => {
    if (estadosDoGrupo && !estadosDoGrupo.includes(e.estado)) return false;
    if (!texto) return true;
    return [e.numero, e.cliente, e.email ?? ""].some((campo) =>
      campo.toLowerCase().includes(texto),
    );
  });

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const visiveis = filtradas.slice(inicio, inicio + POR_PAGINA);

  function mudarGrupo(novoGrupo) {
    setGrupo(novoGrupo);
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
            onClick={atualizar}
            disabled={carregando}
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
          Por pagar: <strong className="admin-laranja">{porPagar}</strong>
        </span>
        <span>
          Em impressão: <strong className="admin-azul">{emImpressao}</strong>
        </span>
        <span>
          Faturado Hoje: <strong>{formatarPreco(faturado)}</strong>
        </span>
      </p>

      <div className="admin-filtros">
        <input
          type="search"
          className="admin-pesquisa"
          placeholder="Filtrar por código, cliente ou email..."
          aria-label="Filtrar encomendas"
          value={pesquisa}
          onChange={(e) => {
            setPesquisa(e.target.value);
            setPagina(1);
          }}
        />
        <div className="admin-separadores">
          {GRUPOS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={grupo === g.id ? "ativo" : ""}
              onClick={() => mudarGrupo(g.id)}
            >
              {g.rotulo} ({g.estados ? contar(g.estados) : encomendas.length})
            </button>
          ))}
        </div>
      </div>

      {erro ? (
        <p className="admin-vazio">{erro}</p>
      ) : carregando ? (
        <p className="admin-vazio">A carregar as encomendas...</p>
      ) : (
        <div className="admin-tabela">
          <div className="admin-tabela-cabecalho">
            <span>Encomenda</span>
            <span>Cliente</span>
            <span>Artigos</span>
            <span className="admin-direita">Valor</span>
            <span>Estado</span>
            <span className="admin-direita">Ação</span>
          </div>

          {visiveis.length === 0 ? (
            <p className="admin-vazio">
              Nenhuma encomenda corresponde ao filtro.
            </p>
          ) : (
            visiveis.map((e) => (
              <div key={e.numero} className="admin-tabela-linha">
                <span>
                  <Link
                    to={`/admin/encomendas/${e.numero}`}
                    className="admin-codigo"
                  >
                    #{e.numero}
                  </Link>
                  <small>{formatarData(e.data)}</small>
                </span>
                <span>
                  <strong>{e.cliente}</strong>
                  <small>{e.email ?? "Sem email"}</small>
                </span>
                <span>
                  {e.artigos === 1 ? "1 artigo" : `${e.artigos} artigos`}
                </span>
                <span className="admin-direita admin-valor">
                  {formatarPreco(e.total)}
                </span>
                <span>
                  <span
                    className={`admin-estado ${classeEstadoAdmin(e.estado)}`}
                  >
                    {nomeEstado(e.estado)}
                  </span>
                </span>
                <span className="admin-direita">
                  <Link
                    to={`/admin/encomendas/${e.numero}`}
                    className="admin-acao"
                  >
                    Ver &amp; Mudar Estado →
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
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(
                (n) => (
                  <button
                    key={n}
                    type="button"
                    className={n === paginaAtual ? "ativo" : ""}
                    onClick={() => setPagina(n)}
                  >
                    {n}
                  </button>
                ),
              )}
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
      )}
    </section>
  );
}
