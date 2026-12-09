import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom"; 
import { useAuth } from "../context/useAuth.js"; 
import "../styles/ImpressaoPage.css";
import {
  listarMateriais,
  obterUtilizador, 
  enviarFicheiro,
  pedirOrcamento,
} from "../services/impressaoService.js";

const MAX_MB = 50; // limite do backend

// As cores vêm da API (cada material traz as suas), já não há lista fixa

// A "qualidade" passou a ser o enchimento da peça (o back pede no mínimo 10%)
const ENCHIMENTOS = [
  { valor: 10, texto: "Leve (10%)" },
  { valor: 20, texto: "Normal (20%)" },
  { valor: 50, texto: "Resistente (50%)" },
  { valor: 100, texto: "Maciço (100%)" },
];

function formatarEuro(valor) {
  const n = Number(valor);
  if (valor == null || Number.isNaN(n)) return "—"; // 
  return n.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

// NaInicio = true quando o formulário aparece na página inicial
function ImpressaoPage({ naInicio = false }) {
  const { autenticado } = useAuth(); // NOVO
  const navigate = useNavigate(); // NOVO
  const [ficheiro, setFicheiro] = useState(null);
  const [guardado, setGuardado] = useState(null); // resposta do upload
  const [materiais, setMateriais] = useState([]);
  const [materialId, setMaterialId] = useState("");
  const [corId, setCorId] = useState(""); // id da cor (antes era o nome)
  const [enchimento, setEnchimento] = useState(20); // substitui a qualidade
  const [erro, setErro] = useState("");
  const [aEnviar, setAEnviar] = useState(false);
  const [orcamento, setOrcamento] = useState(null);

  // Cores do material escolhido
  const material = materiais.find((m) => String(m.id) === materialId);
  const cores = material?.colors ?? [];

  // Carrega os materiais quando a página abre
  useEffect(() => {
    listarMateriais()
      .then((lista) => {
        const ativos = lista.filter((m) => m.active !== false);
        setMateriais(ativos);
        // Escolhe o primeiro material e a primeira cor dele
        if (ativos.length > 0) {
          setMaterialId(String(ativos[0].id));
          const primeira = ativos[0].colors?.[0];
          setCorId(primeira ? String(primeira.id) : "");
          }
      })
      .catch((err) => setErro(err.message));
  }, []);

  // Ao mudar de material, escolhe a primeira cor desse material
 function escolherMaterial(id) { 
  setMaterialId(id);
  const escolhido = materiais.find((m) => String(m.id) === id); 
  const primeira = escolhido?.colors?.[0];
  setCorId(primeira ? String(primeira.id) : "");
}

  // Valida o ficheiro escolhido
  function escolherFicheiro(e) {
    const f = e.target.files[0];
    setOrcamento(null);
    setGuardado(null);
    setErro("");

    if (!f) {
      setFicheiro(null);
      return;
    }
    if (!f.name.toLowerCase().endsWith(".stl")) {
      setFicheiro(null);
      setErro("Só são aceites ficheiros .stl.");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setFicheiro(null);
      setErro(`O ficheiro excede o limite de ${MAX_MB} MB.`);
      return;
    }
    setFicheiro(f);
  }

  const Contentor = naInicio ? "div" : "main"; // NOVO

  async function handleSubmit(e) {
    e.preventDefault();
    // Na página inicial qualquer pessoa vê o formulário,
    // mas para pedir o orçamento é preciso ter sessão
    if (!autenticado) {
      navigate("/login", { state: { de: "/impressao" } });
      return;
    }
    if (!ficheiro) {
      setErro("Escolhe um ficheiro STL.");
      return;
    }
    // O back obriga a escolher uma cor
    if (!corId) {
      setErro("Este material não tem cores disponíveis.");
      return;
    }
    setErro("");
    setOrcamento(null);
    setAEnviar(true);
    try {
      // O back pede o id do utilizador no upload e no pedido
      const eu = await obterUtilizador();

      // Se o upload já foi feito, não o repete
      const enviado = guardado ?? (await enviarFicheiro(ficheiro, eu.id)); 
      setGuardado(enviado);

      // Campos novos do POST /custom-requests
      const resultado = await pedirOrcamento({
        ficheiroId: enviado.id,
        materialId: Number(materialId),
        corId: Number(corId),
        enchimento,
        quantidade: 1, 
        userId: eu.id,
      });
      setOrcamento(resultado);
    } catch (err) {
      setErro(err.message);
    } finally {
      setAEnviar(false);
    }
  }

  return (
    // Na página inicial não usa <main> nem o fundo da página
    <Contentor className={naInicio ? "im-page im-page-inicio" : "im-page"}>
      <section className="im-card">
        <h1>Impressão Sob Medida (STL)</h1>
        <p className="im-suave">
          Envia o teu modelo, escolhe o material, a cor e o enchimento, e recebe
          um orçamento.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="im-campo">
            <label htmlFor="ficheiro-stl">Ficheiro STL (máx. {MAX_MB} MB)</label>
            <input
              id="ficheiro-stl"
              type="file"
              accept=".stl"
              onChange={escolherFicheiro}
            />
            {ficheiro && (
              <small className="im-suave">
                {ficheiro.name} ({(ficheiro.size / 1024 / 1024).toFixed(1)} MB)
              </small>
            )}
          </div>

          <div className="im-campo">
            <label htmlFor="material">Material</label>
            <select
              id="material"
              value={materialId}
              onChange={(e) => escolherMaterial(e.target.value)} 
              required
            >
              {materiais.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="im-duas">
            <div className="im-campo">
              <label htmlFor="cor">Cor</label>
              {/* Cores do material escolhido, valor = id */}
              <select
                id="cor"
                value={corId}
                onChange={(e) => setCorId(e.target.value)}
              >
                {cores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="im-campo">
              {/* qualidade -> enchimento */}
              <label htmlFor="enchimento">Enchimento</label>
              <select
                id="enchimento"
                value={enchimento}
                onChange={(e) => setEnchimento(Number(e.target.value))}
              >
                {ENCHIMENTOS.map((q) => (
                  <option key={q.valor} value={q.valor}>
                    {q.texto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {erro && <p className="im-erro">{erro}</p>}

          <button type="submit" className="im-btn" disabled={aEnviar || !ficheiro}>
            {aEnviar ? "A pedir orçamento..." : "Pedir orçamento"}
          </button>
        </form>
      </section>

      {orcamento && (
        <section className="im-card im-orcamento">
          <h2>O teu orçamento</h2>
          {/* O back devolve o preço estimado em estimatedPrice */}
          <p className="im-total">{formatarEuro(orcamento.estimatedPrice)}</p>
          <p className="im-suave">
            Preço estimado. Fica pendente até a loja confirmar o valor final.
          </p>
          <Link to="/pedidos" className="im-link">
            Ver os meus pedidos →
          </Link>
        </section>
      )}
    </Contentor>
  );
}

export default ImpressaoPage;
