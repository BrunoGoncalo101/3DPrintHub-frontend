import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { listarStocks, reporStock } from "../services/adminStockService.js";
import "../styles/Admin.css";

// Abaixo disto o stock aparece a vermelho
const STOCK_BAIXO = 500;

function formatarGramas(gramas) {
  return `${gramas.toLocaleString("pt-PT")} g`;
}

// O back só aceita gramas maiores que zero e com 2 casas decimais no máximo
function validarGramas(texto) {
  const gramas = Number(texto);
  if (!texto.trim() || !(gramas > 0))
    return "Indique as gramas a adicionar (maior que zero).";
  if (Math.abs(gramas * 100 - Math.round(gramas * 100)) > 1e-9)
    return "As gramas podem ter no máximo 2 casas decimais.";
  return "";
}

export default function AdminStockPage() {
  const { terminarSessao } = useAuth();
  const [linhas, setLinhas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [versao, setVersao] = useState(0); // muda quando se carrega em Atualizar
  const [gramas, setGramas] = useState({}); // texto escrito em cada cor
  const [aEnviar, setAEnviar] = useState(null); // id da cor a ser reposta
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  // Pede os materiais e o stock de cada cor
  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    listarStocks()
      .then((lista) => {
        if (!ativo) return;
        setLinhas(lista);
        setErroCarregar("");
      })
      .catch((e) => {
        if (!ativo) return;
        if (e.status === 401)
          terminarSessao(); // sessão expirada
        else setErroCarregar(e.message);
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
    setErro("");
    setAviso("");
    setVersao((v) => v + 1);
  }

  async function repor(evento, linha) {
    evento.preventDefault();
    setAviso("");

    const texto = gramas[linha.corId] ?? "";
    const problema = validarGramas(texto);
    if (problema) {
      setErro(problema);
      return;
    }

    setErro("");
    setAEnviar(linha.corId);

    try {
      const novoStock = await reporStock(
        linha.corId,
        linha.materialId,
        Number(texto),
      );
      // Atualiza só esta linha com o valor que a API devolveu
      setLinhas((atuais) =>
        atuais.map((l) =>
          l.corId === linha.corId ? { ...l, stock: novoStock } : l,
        ),
      );
      setGramas((atuais) => ({ ...atuais, [linha.corId]: "" }));
      setAviso(
        `Stock de ${linha.material} · ${linha.cor}: ${formatarGramas(novoStock)}.`,
      );
    } catch (e) {
      if (e.status === 401)
        terminarSessao(); // sessão expirada
      else setErro(e.message);
    } finally {
      setAEnviar(null);
    }
  }

  const comStock = linhas.filter((l) => l.stock !== null);
  const emBaixo = comStock.filter((l) => l.stock < STOCK_BAIXO).length;
  const total = comStock.reduce((soma, l) => soma + l.stock, 0);

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Stock de Filamento</h1>
          <p className="admin-subtitulo">
            Stock em gramas de cada material e cor. A quantidade escrita é
            somada ao stock que já existe.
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
          Cores: <strong>{linhas.length}</strong>
        </span>
        <span>
          Stock baixo (&lt; {STOCK_BAIXO} g):{" "}
          <strong className="admin-vermelho">{emBaixo}</strong>
        </span>
        <span>
          Total: <strong>{formatarGramas(total)}</strong>
        </span>
      </p>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="admin-aviso admin-aviso-erro" role="alert">
          {erro}
        </p>
      )}

      {erroCarregar ? (
        <p className="admin-vazio">{erroCarregar}</p>
      ) : carregando ? (
        <p className="admin-vazio">A carregar o stock...</p>
      ) : (
        <div className="admin-tabela">
          <div className="admin-tabela-cabecalho admin-stock-grelha">
            <span>Material</span>
            <span>Cor</span>
            <span>Stock</span>
            <span>Gramas a adicionar</span>
            <span className="admin-direita">Ação</span>
          </div>

          {linhas.length === 0 ? (
            <p className="admin-vazio">Ainda não há cores registadas.</p>
          ) : (
            linhas.map((l) => {
              const baixo = l.stock !== null && l.stock < STOCK_BAIXO;
              return (
                <form
                  key={l.corId}
                  className="admin-tabela-linha admin-stock-grelha"
                  onSubmit={(e) => repor(e, l)}
                >
                  <span>
                    <strong>{l.material}</strong>
                    {!l.materialAtivo && <small>Material inativo</small>}
                  </span>
                  <span className="admin-stock-cor">
                    <span
                      className="admin-cor-amostra"
                      style={{ backgroundColor: l.hex }}
                    />
                    {l.cor}
                  </span>
                  <span>
                    {l.stock === null ? (
                      <span
                        className="admin-suave"
                        title="Não foi possível obter o stock desta cor"
                      >
                        —
                      </span>
                    ) : (
                      <strong className={baixo ? "admin-vermelho" : ""}>
                        {formatarGramas(l.stock)}
                      </strong>
                    )}
                    {baixo && (
                      <small className="admin-vermelho">Stock baixo</small>
                    )}
                  </span>
                  <span>
                    <input
                      type="number"
                      className="admin-stock-input"
                      min="0"
                      step="any"
                      placeholder="0"
                      aria-label={`Gramas a adicionar a ${l.material} ${l.cor}`}
                      value={gramas[l.corId] ?? ""}
                      onChange={(e) =>
                        setGramas((atuais) => ({
                          ...atuais,
                          [l.corId]: e.target.value,
                        }))
                      }
                    />
                  </span>
                  <span className="admin-direita">
                    <button
                      type="submit"
                      className="admin-botao admin-botao-azul"
                      disabled={aEnviar !== null}
                    >
                      {aEnviar === l.corId ? "A repor..." : "Repor"}
                    </button>
                  </span>
                </form>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
