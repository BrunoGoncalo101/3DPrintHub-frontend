import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { listarEncomendas } from "../services/encomendasService.js";
import { classeEstado, formatarData, nomeEstado } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/OrdersPage.css";

export default function OrdersPage() {
  const { terminarSessao } = useAuth();
  const [encomendas, setEncomendas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Pede à API as encomendas de quem tem sessão
  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    listarEncomendas()
      .then((lista) => {
        if (ativo) setEncomendas(lista);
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
  }, [terminarSessao]);

  if (carregando) {
    return (
      <section className="encomendas">
        <h1>As Minhas Encomendas</h1>
        <div className="encomendas-vazio">
          <p>A carregar as encomendas...</p>
        </div>
      </section>
    );
  }

  if (erro) {
    return (
      <section className="encomendas">
        <h1>As Minhas Encomendas</h1>
        <div className="encomendas-vazio">
          <p>{erro}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="encomendas">
      <p className="encomendas-etiqueta">Área de cliente</p>
      <h1>As Minhas Encomendas</h1>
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
              key={encomenda.numero}
              to={`/encomendas/${encomenda.numero}`}
              className="encomendas-linha"
            >
              <span className="encomendas-numero">#{encomenda.numero}</span>
              <span>{formatarData(encomenda.data)}</span>
              <span>
                {encomenda.artigos === 1
                  ? "1 artigo"
                  : `${encomenda.artigos} artigos`}
              </span>
              <span className={`estado ${classeEstado(encomenda.estado)}`}>
                {nomeEstado(encomenda.estado)}
              </span>
              <span className="encomendas-total">
                {formatarPreco(encomenda.total)}
              </span>
              <span className="encomendas-detalhes">Ver detalhes →</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
