import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { obterEncomenda, referencia } from "../services/encomendasService.js";
import {
  FASES,
  classeEstado,
  faseEstado,
  formatarData,
  ivaIncluido,
  nomeEstado,
  posicaoFase,
} from "../utils/encomendas.js";
import { TAXA_IVA, formatarPreco } from "../utils/precos.js";
import "../styles/OrdersPage.css";

// Estado do pagamento mostrado no detalhe (o pagamento é simulado)
function estadoPagamento(estado) {
  if (estado === "PENDING_PAYMENT") return "Por pagar";
  if (estado === "CANCELLED") return "Cancelado";
  return "Pago";
}

export default function OrderDetailPage() {
  // Na rota, este valor é o id da encomenda (ex.: 12)
  const { numero } = useParams();
  const { terminarSessao } = useAuth();
  // O resultado guarda o número a que pertence, para não mostrar outra encomenda
  const [resultado, setResultado] = useState({
    numero: null,
    encomenda: null,
    erro: "",
  });

  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    obterEncomenda(numero)
      .then((encomenda) => {
        if (ativo) setResultado({ numero, encomenda, erro: "" });
      })
      .catch((e) => {
        if (!ativo) return;
        if (e.status === 401) terminarSessao(); // sessão expirada
        // 404: não existe ou não é desta pessoa
        const erro = e.status === 404 ? "" : e.message;
        setResultado({ numero, encomenda: null, erro });
      });

    return () => {
      ativo = false;
    };
  }, [numero, terminarSessao]);

  const { encomenda, erro } = resultado;

  if (resultado.numero !== numero) {
    return (
      <section className="encomendas">
        <h1>Encomenda #{numero}</h1>
        <div className="encomendas-vazio">
          <p>A carregar a encomenda...</p>
        </div>
      </section>
    );
  }

  const [dados, setDados] = useState(null);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    obterEncomenda(numero)
      .then((resposta) => {
        if (ativo) setDados(resposta);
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
  }, [numero]);

  if (aCarregar) {
    return (
      <section className="encomendas">
        <p className="encomendas-subtitulo">A carregar...</p>
      </section>
    );
  }

  if (erro || !dados) {
    return (
      <section className="encomendas">
        <h1>Encomenda não encontrada</h1>
        <div className="encomendas-vazio">
          <p>{erro || `Não existe nenhuma encomenda com a referência ${numero}.`}</p>
          <Link to="/encomendas" className="encomendas-link">
            ← Voltar às minhas encomendas
          </Link>
        </div>
      </section>
    );
  }

  const encomenda = dados.order ?? dados;
  const linhas = encomenda.lines ?? [];
  const cancelada = encomenda.status === "CANCELLED";
  const posicao = posicaoFase(encomenda.status);

  const subtotal = Number(encomenda.subtotal);
  const portes = Number(encomenda.shippingCost);
  const total = Number(encomenda.total);

  let pagamento = "Paga";
  if (cancelada) pagamento = "Cancelada";
  else if (encomenda.status === "PENDING_PAYMENT") pagamento = "Por pagar";

  return (
    <section className="encomendas">
      <Link to="/encomendas" className="encomendas-link">
        ← Voltar às minhas encomendas
      </Link>

      <div className="detalhe-titulo">
        <h1>Encomenda #{referencia(encomenda.id)}</h1>
        <span className={`estado ${classeEstado(encomenda.status)}`}>
          {nomeEstado(encomenda.status)}
        </span>
      </div>
      <p className="encomendas-subtitulo">
        Feita a {formatarData(encomenda.createdAt)}
      </p>

      <div className="detalhe-cartao">
        <div className="detalhe-cartao-topo">
          <h2>Estado da Encomenda</h2>
          <span className="encomendas-etiqueta">
            {cancelada
              ? "Cancelada"
              : `Fase ${posicao + 1} de ${FASES.length}`}
          </span>
        </div>

        <ol className="fases">
          {FASES.map((fase, indice) => {
            let classe = "fase";
            if (!cancelada && indice < posicao) {
              classe += " fase-feita";
            } else if (!cancelada && indice === posicao) {
              classe += " fase-atual";
            }

            return (
              <li key={fase.estado} className={classe}>
                <span className="fase-bolinha">
                  {!cancelada && indice < posicao ? "✓" : indice + 1}
                </span>
                <span className="fase-nome">{fase.nome}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="detalhe-grelha">
        <div className="detalhe-cartao">
          <h2>Artigos</h2>
          <ul className="detalhe-itens">
            {linhas.map((linha, indice) => {
              const unitario = Number(linha.unitPrice);
              return (
                <li key={linha.id ?? indice}>
                  <div>
                    <p className="detalhe-item-nome">
                      {linha.productName ?? "Pedido de impressão"}
                    </p>
                    <p className="detalhe-item-info">
                      {[linha.materialName, linha.colorName]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="detalhe-item-info">
                      {linha.quantity} × {formatarPreco(unitario)}
                    </p>
                  </div>
                  <strong>{formatarPreco(unitario * linha.quantity)}</strong>
                </li>
              );
            })}
          </ul>

          <dl className="detalhe-totais">
            <div>
              <dt>Subtotal peças</dt>
              <dd>{formatarPreco(encomenda.subtotal)}</dd>
            </div>
            <div>
              <dt>Portes CTT Expresso</dt>
              <dd>{portes === 0 ? "Grátis" : formatarPreco(portes)}</dd>
            </div>
            <div>
              <dt>IVA incluído (23%)</dt>
              <dd>{formatarPreco(ivaIncluido(total))}</dd>
            </div>
            <div className="detalhe-total-final">
              <dt>Total</dt>
              <dd>{formatarPreco(encomenda.total)}</dd>
            </div>
          </dl>
        </div>

        <aside className="detalhe-cartao">
          <h2>Entrega &amp; Pagamento</h2>

          <p className="detalhe-rotulo">Morada de entrega</p>
          <p className="detalhe-texto">{encomenda.shippingAddress}</p>

          <p className="detalhe-rotulo">Pagamento</p>
          <p className="detalhe-texto">{pagamento}</p>
        </aside>
      </div>
    </section>
  );
}