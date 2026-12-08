import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { obterEncomenda } from "../services/encomendasService.js";
import {
  FASES_CLIENTE,
  classeEstado,
  faseEstado,
  formatarData,
  nomeEstado,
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

  if (erro) {
    return (
      <section className="encomendas">
        <h1>Encomenda #{numero}</h1>
        <div className="encomendas-vazio">
          <p>{erro}</p>
          <Link to="/encomendas" className="encomendas-link">
            ← Voltar às minhas encomendas
          </Link>
        </div>
      </section>
    );
  }

  if (!encomenda) {
    return (
      <section className="encomendas">
        <h1>Encomenda não encontrada</h1>
        <div className="encomendas-vazio">
          <p>Não existe nenhuma encomenda com a referência {numero}.</p>
          <Link to="/encomendas" className="encomendas-link">
            ← Voltar às minhas encomendas
          </Link>
        </div>
      </section>
    );
  }

  const fase = faseEstado(encomenda.estado);
  const cancelada = encomenda.estado === "CANCELLED";
  // Os preços já incluem IVA, por isso extrai-se do total
  const iva = (encomenda.total / (1 + TAXA_IVA)) * TAXA_IVA;

  return (
    <section className="encomendas">
      <Link to="/encomendas" className="encomendas-link">
        ← Voltar às minhas encomendas
      </Link>

      <div className="detalhe-titulo">
        <h1>Encomenda #{encomenda.numero}</h1>
        <span className={`estado ${classeEstado(encomenda.estado)}`}>
          {nomeEstado(encomenda.estado)}
        </span>
      </div>
      <p className="encomendas-subtitulo">
        Feita a {formatarData(encomenda.data)}
      </p>

      <div className="detalhe-cartao">
        <div className="detalhe-cartao-topo">
          <h2>Estado da Encomenda</h2>
          <span className="encomendas-etiqueta">
            {cancelada
              ? "Cancelada"
              : `Fase ${fase + 1} de ${FASES_CLIENTE.length}`}
          </span>
        </div>

        <ol className="fases">
          {FASES_CLIENTE.map((nome, indice) => {
            let classe = "fase";
            if (!cancelada && indice < fase) {
              classe += " fase-feita";
            } else if (!cancelada && indice === fase) {
              classe += " fase-atual";
            }

            return (
              <li key={nome} className={classe}>
                <span className="fase-bolinha">
                  {!cancelada && indice < fase ? "✓" : indice + 1}
                </span>
                <span className="fase-nome">{nome}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="detalhe-grelha">
        <div className="detalhe-cartao">
          <h2>Artigos</h2>
          <ul className="detalhe-itens">
            {encomenda.itens.map((item) => (
              <li key={item.id}>
                <div>
                  <p className="detalhe-item-nome">{item.nome}</p>
                  <p className="detalhe-item-info">{item.detalhes}</p>
                  <p className="detalhe-item-info">
                    {item.quantidade} × {formatarPreco(item.precoUnitario)}
                  </p>
                </div>
                <strong>
                  {formatarPreco(item.precoUnitario * item.quantidade)}
                </strong>
              </li>
            ))}
          </ul>

          <dl className="detalhe-totais">
            <div>
              <dt>Subtotal peças</dt>
              <dd>{formatarPreco(encomenda.subtotal)}</dd>
            </div>
            <div>
              <dt>Portes CTT Expresso</dt>
              <dd>
                {encomenda.portes === 0
                  ? "Grátis"
                  : formatarPreco(encomenda.portes)}
              </dd>
            </div>
            <div>
              <dt>IVA incluído (23%)</dt>
              <dd>{formatarPreco(iva)}</dd>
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
          <p className="detalhe-texto">{encomenda.morada}</p>

          <p className="detalhe-rotulo">Pagamento</p>
          <p className="detalhe-texto">{estadoPagamento(encomenda.estado)}</p>
        </aside>
      </div>
    </section>
  );
}
