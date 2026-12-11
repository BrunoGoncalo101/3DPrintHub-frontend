import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "../styles/HomePage.css";
import ProductCard from "../components/ProductCard.jsx";
import { get } from "../services/API.js";
import ImpressaoPage from "./ImpressaoPage.jsx"; 

// Os 3 números da secção de topo
const numeros = [
  { valor: "15.000+", legenda: "Peças fabricadas" },
  { valor: "4.9 / 5.0", legenda: "Índice de precisão" },
  { valor: "±0.05 mm", legenda: "Tolerância dimensional" },
];
// As 4 garantias da secção de topo
const garantias = [
  {
    icone: "local_shipping",
    titulo: "Despacho 24/48h",
    texto: "Portugal e Espanha",
  },
  {
    icone: "verified",
    titulo: "Materiais Certificados",
    texto: "Polímeros industriais ISO",
  },
  {
    icone: "square_foot",
    titulo: "Precisão ±0.05 mm",
    texto: "Inspeção dimensional",
  },
  {
    icone: "engineering",
    titulo: "Suporte Técnico",
    texto: "Revisão por engenheiros",
  },
];
// Passo a passo do processo de impressão 3D
const passos = [
  {
    numero: "01 / UPLOAD",
    titulo: "Upload do Ficheiro 3D",
    texto:
      "Carrega formatos .STL, .OBJ ou .STEP. O motor avalia espessuras mínimas, integridade da malha e orientação em segundos.",
  },
  {
    numero: "02 / CONFIGURAÇÃO",
    titulo: "Tecnologia e Polímero",
    texto:
      "Escolhe entre FDM de precisão, Resina SLA 8K ou Nylon PA12-CF. Define densidade de preenchimento e acabamentos.",
  },
  {
    numero: "03 / EXPEDIÇÃO",
    titulo: "Produção e Envio 24h",
    texto:
      "Fabrico em sala de ambiente controlado, verificação metrológica individual e embalagem industrial com envio rastreado.",
  },
];

export default function Home() {
  // Estados do pedido à API
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Pede os produtos ao back quando a página abre
    useEffect(() => {
    let ativo = true;

    get("/products?size=100")
      .then((dados) => {
        const lista = Array.isArray(dados) ? dados : dados.content || [];
        if (ativo) setProdutos(lista); // ALTERADO: já não junta os mocks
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

  const destaques = produtos.slice(0, 4);
  return (
    <>
      {/* 1. Topo */}
      <section className="home-topo">
        {/* Otopo passou a ter duas colunas (texto e formulário STL) */}
        <div className="home-conteudo topo-grelha">
          <div>
            <h1 className="topo-titulo">
              A engenharia da <br />
              <span className="texto-gradiente">Impressão 3D</span> ao teu
              alcance.
            </h1>

            <p className="topo-texto">
              Transformamos modelos digitais em peças funcionais de rigor
              industrial e acabamento de exposição. FDM de alta velocidade, SLA
              Resina 8K e polímeros reforçados com fibra de carbono.
            </p>

            <div className="topo-botoes">
              <Link to="/catalogo" className="botao-gradiente">
                <span>
                  Explorar Catálogo
                  <span className="material-symbols-outlined">
                    arrow_forward
                  </span>
                </span>
              </Link>
              <Link to="/impressao" className="botao-contorno">
                Pedir Orçamento Instantâneo
              </Link>
            </div>

            <div className="topo-numeros">
              {numeros.map((item) => (
                <div key={item.legenda}>
                  <p className="numero-valor">{item.valor}</p>
                  <p className="numero-legenda">{item.legenda}</p>
                </div>
              ))}
            </div>
          </div>

          {/* O mesmo formulário da página de impressão sob medida */}
          <ImpressaoPage naInicio />
        </div>
      </section>
      {/* 2. Barra de garantias */}
      <section className="home-garantias">
        <div className="home-conteudo garantias-grelha">
          {garantias.map((item) => (
            <div key={item.titulo} className="garantia">
              <span className="material-symbols-outlined">{item.icone}</span>
              <div>
                <p className="garantia-titulo">{item.titulo}</p>
                <p className="garantia-texto">{item.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      {/* 3. Produtos em destaque */}
      <section className="home-secao">
        <div className="home-conteudo">
          <p className="secao-etiqueta">Catálogo Selecionado</p>
          <h2 className="secao-titulo">
            Modelos e Criações Prontas a Imprimir
          </h2>

          {carregando && <p className="secao-texto">A carregar...</p>}
          {erro && <p className="secao-texto">{erro}</p>}
          {!carregando && !erro && (
            <div className="destaques-grelha">
              {destaques.map((produto) => (
                <ProductCard key={produto.id} produto={produto} />
              ))}
            </div>
          )}
        </div>
      </section>
      {/* 4. Passo a passo */}
      <section className="home-secao home-secao-escura">
        <div className="home-conteudo">
          <p className="secao-etiqueta etiqueta-violeta">
            Workflow Automatizado
          </p>
          <h2 className="secao-titulo">Como Funciona o Serviço Sob Medida</h2>
          <p className="secao-texto">
            Do teu ficheiro CAD para a tua morada num fluxo rastreado por
            telemetria e controlo dimensional.
          </p>

          <div className="passos-grelha">
            {passos.map((passo) => (
              <div key={passo.numero} className="passo">
                <p className="passo-numero">{passo.numero}</p>
                <h3 className="passo-titulo">{passo.titulo}</h3>
                <p className="passo-texto">{passo.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
