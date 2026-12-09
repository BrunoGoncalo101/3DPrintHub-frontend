import { useEffect, useState } from "react";
import {
  aprovarPedido,
  listarPedidosPendentes,
  rejeitarPedido,
} from "../services/pedidosService.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

// "há 18 min", "há 2 h", "há 3 dias"
function haQuantoTempo(data) {
  const minutos = Math.max(
    0,
    Math.round((Date.now() - new Date(data)) / 60000),
  );
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.round(horas / 24);
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`;
}

// Número com casas decimais (ex.: 12,50)
function formatarNumero(valor) {
  return valor == null
    ? "—"
    : valor.toLocaleString("pt-PT", { maximumFractionDigits: 2 });
}

export default function AdminFicheirosPage() {
  const [pedidos, setPedidos] = useState([]); 
  const [carregando, setCarregando] = useState(true); 
  const [erro, setErro] = useState(""); 
  const [aEnviar, setAEnviar] = useState(false); 
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [vista, setVista] = useState("wireframe");
  const [aRejeitar, setARejeitar] = useState(false);
  const [nota, setNota] = useState("");
  const [precoFinal, setPrecoFinal] = useState(""); 
  const [aviso, setAviso] = useState("");

  // Pede os pedidos pendentes à API quando a página abre
  useEffect(() => {
    let ativo = true;
    listarPedidosPendentes()
      .then((lista) => {
        if (ativo) setPedidos(lista);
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

  // Se nenhum foi escolhido, mostra o primeiro da fila
  const pedido =
    pedidos.find((p) => p.id === selecionadoId) ?? pedidos[0] ?? null;

  function escolher(id) {
    setSelecionadoId(id);
    setARejeitar(false);
    setNota("");
    setPrecoFinal("");
    setAviso("");
    setErro("");
  }

  // Tira o pedido decidido da fila
  function tirarDaFila(id) {
    setPedidos((lista) => lista.filter((p) => p.id !== id));
    setSelecionadoId(null);
    setARejeitar(false);
    setNota("");
    setPrecoFinal("");
  }

  // Aprova na API com o preço final (por defeito, o estimado)
  async function aceitar() {
    const preco = precoFinal === "" ? pedido.precoEstimado : Number(precoFinal);
    if (!(preco > 0)) {
      setErro("Indique um preço final maior que zero.");
      return;
    }
    setAEnviar(true);
    setErro("");
    try {
      await aprovarPedido(pedido.id, preco);
      setAviso(`"${pedido.nome}" aprovado por ${formatarPreco(preco)}.`);
      tirarDaFila(pedido.id);
    } catch (e) {
      setErro(e.message);
    } finally {
      setAEnviar(false);
    }
  }

  // Rejeita na API com a nota técnica (o cliente recebe uma notificação)
  async function rejeitar() {
    if (!nota.trim()) return;
    setAEnviar(true);
    setErro("");
    try {
      await rejeitarPedido(pedido.id, nota.trim());
      setAviso(`"${pedido.nome}" devolvido ao cliente com a nota técnica.`);
      tirarDaFila(pedido.id);
    } catch (e) {
      setErro(e.message);
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>
            Inspeção e Aprovação de Ficheiros{" "}
            <span className="admin-etiqueta admin-etiqueta-azul">
              {pedidos.length} Pendentes
            </span>
          </h1>
          <p className="admin-subtitulo">
            Verifique os pedidos de impressão sob medida e aprove-os ou
            devolva-os com nota técnica.
          </p>
        </div>
        <p className="admin-mono admin-azul">ⓘ Fila por ordem de chegada</p>
      </div>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {/* NOVO: erros da API */}
      {erro && (
        <p className="admin-vazio" role="alert">
          {erro}
        </p>
      )}

      <div className="admin-ficheiros">
        <aside>
          <p className="admin-fila-topo admin-mono">
            <span>Fila de espera ({pedidos.length})</span>
            <span>Recebido</span>
          </p>

          {/* ALTERADO: a carregar, vazio ou lista de pedidos */}
          {carregando ? (
            <p className="admin-vazio">A carregar...</p>
          ) : pedidos.length === 0 ? (
            <p className="admin-vazio">
              Não há ficheiros à espera de aprovação.
            </p>
          ) : (
            pedidos.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`admin-fila-item ${pedido?.id === p.id ? "ativo" : ""}`}
                onClick={() => escolher(p.id)}
              >
                <span className="admin-fila-linha">
                  <strong className="admin-mono">
                    {pedido?.id === p.id && "● "}
                    {p.nome}
                  </strong>
                  <small>{haQuantoTempo(p.recebido)}</small>
                </span>
                <span className="admin-fila-linha admin-suave">
                  <span>{p.cliente}</span>
                  <small>
                    {p.material} · {p.quantidade} un
                  </small>
                </span>
                <span className="admin-sinal admin-sinal-espera">
                  Estimado: {formatarPreco(p.precoEstimado)}
                </span>
              </button>
            ))
          )}
        </aside>

        {pedido && (
          <div>
            <div className="admin-cartao admin-visualizador">
              <div className="admin-visualizador-topo">
                <p className="admin-mono">
                  <strong>{pedido.nome}</strong>{" "}
                  <span className="admin-etiqueta">Pedido #{pedido.id}</span>
                </p>
                <div className="admin-separadores">
                  {[
                    ["wireframe", "Wireframe"],
                    ["solido", "Sólido"],
                  ].map(([valor, rotulo]) => (
                    <button
                      key={valor}
                      type="button"
                      className={vista === valor ? "ativo" : ""}
                      onClick={() => setVista(valor)}
                    >
                      {rotulo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-palco">
                {/* ALTERADO: volume e peso calculados pela API */}
                <p className="admin-medidas admin-mono">
                  Vol: {formatarNumero(pedido.volume)} cm³
                  <br />
                  Peso: {formatarNumero(pedido.peso)} g
                </p>
                <svg
                  viewBox="0 0 200 200"
                  className="admin-modelo"
                  role="img"
                  aria-label="Pré-visualização simplificada do modelo 3D"
                >
                  <polygon
                    points="100,20 169,60 169,140 100,180 31,140 31,60"
                    className={vista === "solido" ? "solido" : "contorno"}
                  />
                  <polyline
                    points="100,20 100,100 169,140 100,100 31,140"
                    className="linhas"
                  />
                  <polyline points="31,60 100,100 169,60" className="linhas" />
                  <circle cx="100" cy="100" r="14" className="miolo" />
                </svg>
              </div>

              {/* ALTERADO: dados reais do pedido */}
              <div className="admin-metricas admin-metricas-4">
                <div>
                  <p className="admin-mono admin-rotulo">Material</p>
                  <p className="admin-forte">{pedido.material}</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Cor</p>
                  <p className="admin-forte">{pedido.cor}</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Enchimento</p>
                  <p className="admin-forte">{pedido.enchimento}%</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Quantidade</p>
                  <p className="admin-forte">{pedido.quantidade} un</p>
                </div>
              </div>
            </div>

            <div className="admin-cartao">
              <div className="admin-cartao-topo">
                <h2>☑ DECISÃO TÉCNICA</h2>
                <span className="admin-mono admin-suave">
                  Cliente: {pedido.cliente}
                </span>
              </div>

              {aRejeitar ? (
                <div className="admin-rejeitar">
                  <label htmlFor="nota-tecnica">
                    Nota técnica para o cliente (obrigatória)
                  </label>
                  <textarea
                    id="nota-tecnica"
                    rows="3"
                    maxLength={255}
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    placeholder="Ex.: a malha tem faces abertas; corrige o modelo e volta a enviar."
                  />
                  <div className="admin-guardar-botoes">
                    <button
                      type="button"
                      className="admin-botao admin-botao-escuro"
                      onClick={() => setARejeitar(false)}
                    >
                      Voltar
                    </button>
                    <button
                      type="button"
                      className="admin-botao admin-botao-perigo"
                      onClick={rejeitar}
                      disabled={!nota.trim() || aEnviar}
                    >
                      Confirmar rejeição
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Preço final do pedido (vazio = preço estimado) */}
                  <div className="admin-rejeitar">
                    <label htmlFor="preco-final">
                      Preço final (€), estimado:{" "}
                      {formatarPreco(pedido.precoEstimado)}
                    </label>
                    <input
                      id="preco-final"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={precoFinal}
                      placeholder={String(pedido.precoEstimado)}
                      onChange={(e) => setPrecoFinal(e.target.value)}
                    />
                  </div>
                  <div className="admin-decisao">
                    <button
                      type="button"
                      className="admin-botao admin-botao-verde"
                      onClick={aceitar}
                      disabled={aEnviar}
                    >
                      ✓ Aceitar e Enviar para Fatiamento
                    </button>
                    <button
                      type="button"
                      className="admin-botao admin-botao-escuro admin-vermelho"
                      onClick={() => setARejeitar(true)}
                      disabled={aEnviar}
                    >
                      ⊗ Rejeitar Ficheiro...
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
