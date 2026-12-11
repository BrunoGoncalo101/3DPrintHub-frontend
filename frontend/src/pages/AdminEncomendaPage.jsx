import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  listarEncomendasAdmin,
  mudarEstadoEncomenda,
  obterHistorico,
} from "../services/adminService.js";
import { referencia } from "../services/encomendasService.js";
import {
  ROTULO_ACAO,
  TRANSICOES,
  classeEstadoAdmin,
  rotuloEstado,
} from "../utils/admin.js";
import { FASES, formatarData, posicaoFase } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

export default function AdminEncomendaPage() {
  // Na rota, este valor é o id da encomenda (ex.: 12)
  const { numero } = useParams();

  const [encomenda, setEncomenda] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [recarregar, setRecarregar] = useState(0);

  const [escolhido, setEscolhido] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erroAcao, setErroAcao] = useState("");

  useEffect(() => {
    let ativo = true;
    Promise.all([listarEncomendasAdmin(), obterHistorico(numero)])
      .then(([lista, hist]) => {
        if (!ativo) return;
        setEncomenda(lista.find((e) => e.id === Number(numero)) ?? null);
        setHistorico(hist);
        setErro("");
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
  }, [numero, recarregar]);

  async function guardar() {
    setAGuardar(true);
    setErroAcao("");
    setAviso("");
    try {
      await mudarEstadoEncomenda(encomenda.id, escolhido);
      setEscolhido(null);
      setAviso("Estado guardado.");
      setRecarregar((n) => n + 1);
    } catch (err) {
      setErroAcao(err.message);
    } finally {
      setAGuardar(false);
    }
  }

  if (aCarregar) {
    return (
      <section className="admin">
        <p className="admin-vazio">A carregar...</p>
      </section>
    );
  }

  if (erro || !encomenda) {
    return (
      <section className="admin">
        <h1>Encomenda não encontrada</h1>
        <p className="admin-vazio">
          {erro || `Não existe nenhuma encomenda com a referência ${numero}.`}
        </p>
        <Link to="/admin/encomendas" className="admin-voltar">
          ← Voltar à Lista de Encomendas
        </Link>
      </section>
    );
  }

  const cancelada = encomenda.status === "CANCELLED";
  const posicao = posicaoFase(encomenda.status);
  const destinos = TRANSICOES[encomenda.status] ?? [];

  return (
    <section className="admin">
      <Link to="/admin/encomendas" className="admin-voltar">
        ← Voltar à Lista de Encomendas
      </Link>

      <div className="admin-titulo">
        <div className="admin-titulo-esq">
          <h1>Encomenda #{referencia(encomenda.id)}</h1>
          <span className={`admin-estado ${classeEstadoAdmin(encomenda.status)}`}>
            {rotuloEstado(encomenda.status)}
          </span>
        </div>
        <p className="admin-titulo-dir">
          <span>{formatarData(encomenda.createdAt)}</span>
          <strong>{formatarPreco(Number(encomenda.total))}</strong>
        </p>
      </div>

      <div className="admin-cartao">
        <div className="admin-cartao-topo">
          <h2>Fluxo e Alteração de Estado</h2>
          <span className="admin-mono">
            {cancelada ? "Cancelada" : `Fase ${posicao + 1} de ${FASES.length}`}
          </span>
        </div>

        <ol className="admin-fases">
          {FASES.map((fase, indice) => {
            let classe = "admin-fase";
            if (!cancelada && indice < posicao) classe += " feita";
            else if (!cancelada && indice === posicao) classe += " atual";
            return (
              <li key={fase.estado} className={classe}>
                <span className="admin-fase-bolinha">
                  {!cancelada && indice < posicao ? "✓" : indice + 1}
                </span>
                <span>{fase.nome}</span>
              </li>
            );
          })}
        </ol>

        {destinos.length === 0 ? (
          <p className="admin-nota">
            {cancelada
              ? "Esta encomenda foi cancelada e já não pode mudar de estado."
              : "Esta encomenda já foi enviada."}
          </p>
        ) : (
          <>
            <p className="admin-mono admin-rotulo">Definir próxima fase:</p>
            <div className="admin-opcoes">
              {destinos.map((destino) => (
                <button
                  key={destino}
                  type="button"
                  className={`admin-opcao ${destino === "CANCELLED" ? "perigo" : ""} ${escolhido === destino ? "ativa" : ""}`}
                  onClick={() => setEscolhido(destino)}
                >
                  {ROTULO_ACAO[destino]}
                  <span aria-hidden="true">
                    {escolhido === destino
                      ? "✓"
                      : destino === "CANCELLED"
                        ? "✕"
                        : "→"}
                  </span>
                </button>
              ))}
            </div>

            <div className="admin-guardar">
              <span />
              <div className="admin-guardar-botoes">
                <button
                  type="button"
                  className="admin-botao admin-botao-escuro"
                  onClick={() => setEscolhido(null)}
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
        {erroAcao && (
          <p className="admin-aviso" role="alert">
            {erroAcao}
          </p>
        )}
      </div>

      <div className="admin-duas-colunas">
        <div className="admin-cartao">
          <div className="admin-cartao-topo">
            <h2>Cliente</h2>
          </div>
          <div className="admin-dados">
            <div>
              <p className="admin-mono admin-rotulo">Nome</p>
              <p className="admin-forte">{encomenda.customerName}</p>
              <p>
                <a
                  href={`mailto:${encomenda.customerEmail}`}
                  className="admin-link"
                >
                  {encomenda.customerEmail}
                </a>
              </p>
            </div>
            <div>
              <p className="admin-mono admin-rotulo">Resumo</p>
              <p>
                {encomenda.itemCount === 1
                  ? "1 artigo"
                  : `${encomenda.itemCount} artigos`}
              </p>
              <p className="admin-forte">
                {formatarPreco(Number(encomenda.total))}
              </p>
            </div>
          </div>
          <p className="admin-nota">
            Artigos, morada e contactos completos ficam disponíveis quando o
            back-end tiver o detalhe de encomenda para administradores.
          </p>
        </div>

        <div className="admin-cartao">
          <div className="admin-cartao-topo">
            <h2>Histórico de Estados</h2>
          </div>
          {historico.length === 0 ? (
            <p className="admin-vazio">Ainda sem alterações de estado.</p>
          ) : (
            <ul className="admin-historico">
              {historico.map((h, indice) => (
                <li key={indice}>
                  <span>
                    {rotuloEstado(h.previousStatus)} → {rotuloEstado(h.newStatus)}
                  </span>
                  <small className="admin-suave">
                    {h.changedBy} · {formatarData(h.changedAt)}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}