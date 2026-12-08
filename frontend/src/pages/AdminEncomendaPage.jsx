import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import {
  listarEncomendasAdmin,
  mudarEstadoAdmin,
  obterHistoricoAdmin,
} from "../services/adminEncomendasService.js";
import {
  ROTULOS_ACAO,
  classeEstadoAdmin,
  proximosEstados,
} from "../utils/admin.js";
import {
  FASES_CLIENTE,
  faseEstado,
  formatarData,
  nomeEstado,
} from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

// A API não tem um pedido só para uma encomenda de admin:
// vem da lista (cliente, total, estado) e do histórico de estados.
async function carregar(numero) {
  const [lista, historico] = await Promise.all([
    listarEncomendasAdmin(),
    obterHistoricoAdmin(numero),
  ]);
  return {
    encomenda: lista.find((e) => e.numero === numero) ?? null,
    historico,
  };
}

export default function AdminEncomendaPage() {
  const { numero } = useParams();
  const { terminarSessao } = useAuth();
  // O resultado guarda o número a que pertence, para não mostrar outra encomenda
  const [resultado, setResultado] = useState({
    numero: null,
    encomenda: null,
    historico: [],
    erro: "",
  });
  const [escolhido, setEscolhido] = useState(null);
  const [aviso, setAviso] = useState("");
  const [aGuardar, setAGuardar] = useState(false);

  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    carregar(numero)
      .then((dados) => {
        if (ativo) setResultado({ numero, ...dados, erro: "" });
      })
      .catch((e) => {
        if (!ativo) return;
        if (e.status === 401) terminarSessao(); // sessão expirada
        // 404: não existe
        const erro = e.status === 404 ? "" : e.message;
        setResultado({ numero, encomenda: null, historico: [], erro });
      });

    return () => {
      ativo = false;
    };
  }, [numero, terminarSessao]);

  const { encomenda, historico, erro } = resultado;

  async function guardar() {
    if (!escolhido) return;
    setAGuardar(true);
    setAviso("");

    try {
      await mudarEstadoAdmin(numero, escolhido);
      const dados = await carregar(numero);
      setResultado({ numero, ...dados, erro: "" });
      setEscolhido(null);
      setAviso("Estado guardado.");
    } catch (e) {
      if (e.status === 401) terminarSessao(); // sessão expirada
      setAviso(e.message);
    } finally {
      setAGuardar(false);
    }
  }

  function descartar() {
    setEscolhido(null);
    setAviso("");
  }

  if (resultado.numero !== numero) {
    return (
      <section className="admin">
        <h1>Encomenda #{numero}</h1>
        <p className="admin-vazio">A carregar a encomenda...</p>
      </section>
    );
  }

  if (erro || !encomenda) {
    return (
      <section className="admin">
        <h1>{erro ? `Encomenda #${numero}` : "Encomenda não encontrada"}</h1>
        <p className="admin-vazio">
          {erro || `Não existe nenhuma encomenda com a referência ${numero}.`}
        </p>
        <Link to="/admin/encomendas" className="admin-voltar">
          ← Voltar à Lista de Encomendas
        </Link>
      </section>
    );
  }

  const fase = faseEstado(encomenda.estado);
  const cancelada = encomenda.estado === "CANCELLED";
  const opcoes = proximosEstados(encomenda.estado);

  return (
    <section className="admin">
      <Link to="/admin/encomendas" className="admin-voltar">
        ← Voltar à Lista de Encomendas
      </Link>

      <div className="admin-titulo">
        <div className="admin-titulo-esq">
          <h1>Encomenda #{encomenda.numero}</h1>
          <span
            className={`admin-estado ${classeEstadoAdmin(encomenda.estado)}`}
          >
            {nomeEstado(encomenda.estado)}
          </span>
        </div>
        <p className="admin-titulo-dir">
          <span>{formatarData(encomenda.data)}</span>
          <strong>{formatarPreco(encomenda.total)}</strong>
        </p>
      </div>

      <div className="admin-cartao">
        <div className="admin-cartao-topo">
          <h2>Fluxo e Alteração de Estado</h2>
          <span className="admin-mono">
            {cancelada
              ? "Cancelada"
              : `Fase ${String(fase + 1).padStart(2, "0")} de ${String(FASES_CLIENTE.length).padStart(2, "0")}`}
          </span>
        </div>

        <ol className="admin-fases">
          {FASES_CLIENTE.map((nome, indice) => {
            let classe = "admin-fase";
            if (!cancelada && indice < fase) {
              classe += " feita";
            } else if (!cancelada && indice === fase) {
              classe += " atual";
            }
            return (
              <li key={nome} className={classe}>
                <span className="admin-fase-bolinha">
                  {!cancelada && indice < fase
                    ? "✓"
                    : String(indice + 1).padStart(2, "0")}
                </span>
                <span>
                  {String(indice + 1).padStart(2, "0")} {nome}
                </span>
              </li>
            );
          })}
        </ol>

        {opcoes.length === 0 ? (
          <p className="admin-nota">
            {cancelada
              ? "Esta encomenda foi cancelada e já não pode mudar de estado."
              : "Esta encomenda já foi enviada."}
          </p>
        ) : (
          <>
            <p className="admin-mono admin-rotulo">Definir próxima fase:</p>
            <div className="admin-opcoes">
              {opcoes.map((estado) => (
                <button
                  key={estado}
                  type="button"
                  className={`admin-opcao ${estado === "CANCELLED" ? "perigo" : ""} ${escolhido === estado ? "ativa" : ""}`}
                  onClick={() => setEscolhido(estado)}
                >
                  {ROTULOS_ACAO[estado]}
                  <span aria-hidden="true">
                    {escolhido === estado
                      ? "✓"
                      : estado === "CANCELLED"
                        ? "✕"
                        : "→"}
                  </span>
                </button>
              ))}
            </div>

            <div className="admin-guardar">
              <div className="admin-guardar-botoes">
                <button
                  type="button"
                  className="admin-botao admin-botao-escuro"
                  onClick={descartar}
                >
                  Descartar
                </button>
                <button
                  type="button"
                  className="admin-botao admin-botao-roxo"
                  onClick={guardar}
                  disabled={!escolhido || aGuardar}
                >
                  {aGuardar ? "A guardar..." : "Guardar Novo Estado"}
                </button>
              </div>
            </div>
          </>
        )}

        {aviso && (
          <p className="admin-aviso" role="status">
            {aviso}
          </p>
        )}
      </div>

      <div className="admin-duas-colunas">
        <div className="admin-cartao">
          <div className="admin-cartao-topo">
            <h2>Cliente</h2>
            <span className="admin-etiqueta">
              {encomenda.artigos === 1
                ? "1 artigo"
                : `${encomenda.artigos} artigos`}
            </span>
          </div>
          <div className="admin-dados">
            <div>
              <p className="admin-mono admin-rotulo">Nome</p>
              <p className="admin-forte">{encomenda.cliente}</p>
            </div>
            <div>
              <p className="admin-mono admin-rotulo">Email</p>
              {encomenda.email ? (
                <p>
                  <a href={`mailto:${encomenda.email}`} className="admin-link">
                    {encomenda.email}
                  </a>
                </p>
              ) : (
                <p className="admin-suave">Sem email</p>
              )}
            </div>
          </div>
        </div>

        <div className="admin-cartao">
          <div className="admin-cartao-topo">
            <h2>Histórico de Estados</h2>
          </div>
          {historico.length === 0 ? (
            <p className="admin-suave">Ainda sem alterações de estado.</p>
          ) : (
            historico.map((h) => (
              <p key={`${h.quando}-${h.para}`} className="admin-mono">
                {formatarData(h.quando)} ·{" "}
                {h.de ? `${nomeEstado(h.de)} → ` : ""}
                {nomeEstado(h.para)} · {h.por ?? "Sistema"}
              </p>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
