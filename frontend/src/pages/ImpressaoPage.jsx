import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import "../styles/ImpressaoPage.css";
import {
  listarMateriais,
  obterUtilizador,
  enviarFicheiro,
  pedirOrcamento,
  criarPedido,
} from "../services/impressaoService.js";

const MAX_MB = 50; // limite do backend

// A "qualidade" é o enchimento da peça (o back pede no mínimo 10%)
const ENCHIMENTOS = [
  { valor: 10, texto: "Leve (10%)" },
  { valor: 20, texto: "Normal (20%)" },
  { valor: 50, texto: "Resistente (50%)" },
  { valor: 100, texto: "Maciço (100%)" },
];

function formatarEuro(valor) {
  const n = Number(valor);
  if (valor == null || Number.isNaN(n)) return "—";
  return n.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function formatarNumero(valor) {
  const n = Number(valor);
  return Number.isNaN(n) ? "—" : n.toFixed(1).replace(".", ",");
}

// naInicio = true quando o formulário aparece na página inicial
function ImpressaoPage({ naInicio = false }) {
  const navigate = useNavigate();
  const { autenticado } = useAuth();
  // Na página inicial não usa <main> (a página já tem um)
  const Contentor = naInicio ? "div" : "main";

  const [ficheiro, setFicheiro] = useState(null);
  const [guardado, setGuardado] = useState(null); // resposta do upload
  const [materiais, setMateriais] = useState([]);
  const [materialId, setMaterialId] = useState("");
  const [corId, setCorId] = useState("");
  const [enchimento, setEnchimento] = useState(20);
  const [quantidade, setQuantidade] = useState("1");
  const [erro, setErro] = useState("");
  const [aCalcular, setACalcular] = useState(false);
  const [aPedir, setAPedir] = useState(false);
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
    setOrcamento(null);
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

  // Passos 1 e 2: envia o ficheiro (se ainda não foi enviado) e pede o orçamento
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
    if (!corId) {
      setErro("Este material não tem cores disponíveis.");
      return;
    }
    const qtd = Number(quantidade);
    if (!Number.isInteger(qtd) || qtd < 1) {
      setErro("A quantidade tem de ser um número inteiro a partir de 1.");
      return;
    }

    setErro("");
    setOrcamento(null);
    setACalcular(true);
    try {
      // Passo 1: enviar o ficheiro (devolve o id e o volume)
      let enviado = guardado;
      if (!enviado) {
        const eu = await obterUtilizador();
        enviado = await enviarFicheiro(ficheiro, eu.id);
        setGuardado(enviado);
      }

      // Passo 2: pedir o orçamento
      const resultado = await pedirOrcamento({
        ficheiroId: enviado.id,
        materialId: Number(materialId),
        corId: Number(corId),
        enchimento,
        quantidade: qtd,
      });
      setOrcamento(resultado);
    } catch (err) {
      setErro(err.message);
    } finally {
      setACalcular(false);
    }
  }

  // Passo 3: cria o pedido de impressão com o orçamento que está no ecrã
  async function fazerPedido() {
    setErro("");
    setAPedir(true);
    try {
      const eu = await obterUtilizador();
      await criarPedido({
        ficheiroId: guardado.id,
        materialId: Number(materialId),
        corId: Number(corId),
        enchimento,
        quantidade: Number(quantidade),
        userId: eu.id,
      });
      navigate("/pedidos");
    } catch (err) {
      setErro(err.message);
    } finally {
      setAPedir(false);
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
              <select
                id="cor"
                value={corId}
                onChange={(e) => {
                  setCorId(e.target.value);
                  setOrcamento(null);
                }}
              >
                {cores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="im-campo">
              <label htmlFor="enchimento">Enchimento</label>
              <select
                id="enchimento"
                value={enchimento}
                onChange={(e) => {
                  setEnchimento(Number(e.target.value));
                  setOrcamento(null);
                }}
              >
                {ENCHIMENTOS.map((q) => (
                  <option key={q.valor} value={q.valor}>
                    {q.texto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="im-campo">
            <label htmlFor="quantidade">Quantidade</label>
            <input
              id="quantidade"
              type="number"
              min="1"
              value={quantidade}
              onChange={(e) => {
                setQuantidade(e.target.value);
                setOrcamento(null);
              }}
              required
            />
          </div>

          {erro && <p className="im-erro">{erro}</p>}

          <button
            type="submit"
            className="im-btn"
            disabled={aCalcular || !ficheiro}
          >
            {aCalcular ? "A calcular..." : "Pedir orçamento"}
          </button>
        </form>
      </section>

      {orcamento && (
        <section className="im-card im-orcamento">
          <h2>O teu orçamento</h2>
          <p className="im-total">{formatarEuro(orcamento.totalPrice)}</p>

          <div className="im-quote-linhas">
            <p>
              <span>Material</span>
              <span>{orcamento.materialName}</span>
            </p>
            <p>
              <span>Volume</span>
              <span>{formatarNumero(orcamento.volumeCm3)} cm³</span>
            </p>
            <p>
              <span>Peso estimado</span>
              <span>{formatarNumero(orcamento.estimatedWeightGrams)} g</span>
            </p>
            <p>
              <span>Enchimento</span>
              <span>{orcamento.infillPercent}%</span>
            </p>
          </div>

          <p className="im-suave">
            Valor estimado. O preço final é confirmado pela loja depois de
            aprovar o pedido.
          </p>

          <button
            type="button"
            className="im-btn"
            onClick={fazerPedido}
            disabled={aPedir}
          >
            {aPedir ? "A enviar pedido..." : "Fazer pedido de impressão"}
          </button>
        </section>
      )}
    </Contentor>
  );
}

export default ImpressaoPage;