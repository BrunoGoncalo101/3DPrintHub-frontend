import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarEncomendas, referencia } from "../services/encomendasService.js";
import { classeEstado, formatarData, nomeEstado } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/OrdersPage.css";

export default function OrdersPage() {
  const [encomendas, setEncomendas] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    listarEncomendas()
      .then((lista) => {
        if (ativo) {
          // As mais recentes primeiro
          setEncomendas(
            [...lista].sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
            ),
          );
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
  }, []);

  return (
    <section className="encomendas">
      <p className="encomendas-etiqueta">Área de cliente</p>
      <h1>As Minhas Encomendas</h1>

      {aCarregar ? (
        <p className="encomendas-subtitulo">A carregar...</p>
      ) : erro ? (
        <div className="encomendas-vazio">
          <p>{erro}</p>
        </div>
      ) : (
        <>
          <p className="encomendas-subtitulo">
            {encomendas.length === 1
              ? "1 encomenda"
              : `${encomendas.length} encomendas`}{" "}
            no teu histórico.
          </p>

          {encomendas.length === 0 ? (
            <div className="encomendas-vazio">
              <p>Ainda não fizeste nenhuma encomenda.</p>
              <Link to="/catalogo" className="encomendas-link">
                Explorar o catálogo →
              </Link>
            </div>
          ) : (
            <div className="encomendas-tabela">
              <div className="encomendas-cabecalho">
                <span>Referência</span>
                <span>Data</span>
                <span>Artigos</span>
                <span>Estado</span>
                <span>Total</span>
                <span></span>
              </div>

              {encomendas.map((encomenda) => (
                <Link
                  key={encomenda.id}
                  to={`/encomendas/${encomenda.id}`}
                  className="encomendas-linha"
                >
                  <span className="encomendas-numero">
                    #{referencia(encomenda.id)}
                  </span>
                  <span>{formatarData(encomenda.createdAt)}</span>
                  <span>
                    {encomenda.itemCount === 1
                      ? "1 artigo"
                      : `${encomenda.itemCount} artigos`}
                  </span>
                  <span className={`estado ${classeEstado(encomenda.status)}`}>
                    {nomeEstado(encomenda.status)}
                  </span>
                  <span className="encomendas-total">
                    {formatarPreco(Number(encomenda.total))}
                  </span>
                  <span className="encomendas-detalhes">Ver detalhes →</span>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}