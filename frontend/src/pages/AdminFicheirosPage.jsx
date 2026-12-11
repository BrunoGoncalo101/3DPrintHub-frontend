import { useEffect, useState } from "react";
import {
  aprovarPedido,
  listarPedidosAdmin,
  listarUtilizadores,
  rejeitarPedido,
} from "../services/adminService.js";
import { listarMateriais } from "../services/impressaoService.js";
import { formatarData } from "../utils/encomendas.js";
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
  const [pendentes, setPendentes] = useState([]);
  const [utilizadores, setUtilizadores] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [recarregar, setRecarregar] = useState(0);

  const [selecionadoId, setSelecionadoId] = useState(null);
  const [preco, setPreco] = useState(null); // null = usar o preço estimado
  const [aRejeitar, setARejeitar] = useState(false);
  const [nota, setNota] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let ativo = true;
    Promise.all([listarPedidosAdmin(), listarUtilizadores(), listarMateriais()])
      .then(([pedidos, users, mats]) => {
        if (!ativo) return;
        // Só os que esperam decisão, os mais antigos primeiro (FIFO)
        setPendentes(
          pedidos
            .filter((p) => p.status === "PENDING")
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
        );
        setUtilizadores(users);
        setMateriais(mats);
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
  }, [recarregar]);

  function nomeCliente(id) {
    return utilizadores.find((u) => u.id === id)?.name ?? `Cliente #${id}`;
  }
  function nomeMaterial(id) {
    return materiais.find((m) => m.id === id)?.name ?? `Material #${id}`;
  }
  function nomeCor(materialId, corId) {
    const material = materiais.find((m) => m.id === materialId);
    return material?.colors?.find((c) => c.id === corId)?.name ?? `Cor #${corId}`;
  }

  // Se o pedido escolhido já foi decidido, passa-se ao primeiro da fila
  const pedido = pendentes.find((p) => p.id === selecionadoId) ?? pendentes[0] ?? null;
  const precoAtual = preco ?? String(pedido?.estimatedPrice ?? "");

  function escolher(id) {
    setSelecionadoId(id);
    setPreco(null);
    setARejeitar(false);
    setNota("");
    setPrecoFinal("");
    setAviso("");
    setErro("");
  }

  async function decidir(acao, mensagem) {
    setAGuardar(true);
    setErro("");
    setAviso("");
    try {
      await acao();
      setAviso(mensagem);
      setARejeitar(false);
      setNota("");
      setPreco(null);
      setSelecionadoId(null);
      setRecarregar((n) => n + 1);
    } catch (err) {
      setErro(err.message);
    } finally {
      setAGuardar(false);
    }
  }

  function aprovar() {
    const valor = Number(precoAtual.replace(",", "."));
    if (!(valor > 0)) {
      setErro("Indica um preço final maior que zero.");
      return;
    }
    decidir(
      () => aprovarPedido(pedido.id, valor),
      `Pedido #${pedido.id} aprovado por ${formatarPreco(valor)}.`,
    );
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
    decidir(
      () => rejeitarPedido(pedido.id, nota.trim()),
      `Pedido #${pedido.id} rejeitado.`,
    );
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>
            Aprovação de Pedidos de Impressão{" "}
            <span className="admin-etiqueta admin-etiqueta-azul">
              {pendentes.length} Pendentes
            </span>
          </h1>
          <p className="admin-subtitulo">
            Confirma o preço final e aprova o pedido, ou rejeita-o com o motivo
            para o cliente.
          </p>
        </div>
        <p className="admin-mono admin-azul">ⓘ Fila de espera (FIFO)</p>
      </div>

      {aviso && (
        <p className="admin-aviso" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="admin-aviso" role="alert">
          {erro}
        </p>
      )}

      <div className="admin-ficheiros">
        <aside>
          <p className="admin-fila-topo admin-mono">
            <span>Fila de espera ({pendentes.length})</span>
            <span>Recebido</span>
          </p>

          {aCarregar ? (
            <p className="admin-vazio">A carregar...</p>
          ) : pendentes.length === 0 ? (
            <p className="admin-vazio">Não há pedidos à espera de aprovação.</p>
          ) : (
            pendentes.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`admin-fila-item ${pedido?.id === p.id ? "ativo" : ""}`}
                onClick={() => escolher(p.id)}
              >
                <span className="admin-fila-linha">
                  <strong className="admin-mono">
                    {pedido?.id === p.id && "● "}Pedido #{p.id}
                  </strong>
                  <small>{formatarData(p.createdAt)}</small>
                </span>
                <span className="admin-fila-linha admin-suave">
                  <span>{nomeCliente(p.userId)}</span>
                  <small>{p.quantity} un.</small>
                </span>
              </button>
            ))
          )}
        </aside>

        {pedido && (
          <div>
            <div className="admin-cartao">
              <div className="admin-cartao-topo">
                <h2>Pedido #{pedido.id}</h2>
                <span className="admin-etiqueta">Ficheiro #{pedido.fileId}</span>
              </div>

              {/* ALTERADO: dados reais do pedido */}
              <div className="admin-metricas admin-metricas-4">
                <div>
                  <p className="admin-mono admin-rotulo">Cliente</p>
                  <p className="admin-forte">{nomeCliente(pedido.userId)}</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Material</p>
                  <p className="admin-forte">{nomeMaterial(pedido.materialId)}</p>
                  <p className="admin-suave">
                    {nomeCor(pedido.materialId, pedido.colorId)}
                  </p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Quantidade</p>
                  <p className="admin-forte">{pedido.quantity}</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Enchimento</p>
                  <p className="admin-azul">{pedido.infillPercent}%</p>
                </div>
              </div>

              <p className="admin-nota">
                O nome e as medidas do ficheiro ainda não estão disponíveis na
                API (só o número do ficheiro).
              </p>
            </div>

            <div className="admin-cartao">
              <div className="admin-cartao-topo">
                <h2>☑ DECISÃO</h2>
                <span className="admin-mono admin-suave">
                  Preço estimado: {formatarPreco(Number(pedido.estimatedPrice))}
                </span>
              </div>

              {aRejeitar ? (
                <div className="admin-rejeitar">
                  <label htmlFor="nota-tecnica">
                    Motivo para o cliente (obrigatório)
                  </label>
                  <textarea
                    id="nota-tecnica"
                    rows="3"
                    maxLength={255}
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    placeholder="Ex.: o modelo tem faces abertas; corrige-o e volta a enviar."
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
                      disabled={!nota.trim() || aGuardar}
                    >
                      Confirmar rejeição
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="admin-preco">
                    <label htmlFor="preco-final">Preço final (€)</label>
                    <input
                      id="preco-final"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={precoAtual}
                      onChange={(e) => setPreco(e.target.value)}
                    />
                  </div>
                  <div className="admin-decisao">
                    <button
                      type="button"
                      className="admin-botao admin-botao-verde"
                      onClick={aprovar}
                      disabled={aGuardar}
                    >
                      {aGuardar ? "A guardar..." : "✓ Aprovar Pedido"}
                    </button>
                    <button
                      type="button"
                      className="admin-botao admin-botao-escuro admin-vermelho"
                      onClick={() => setARejeitar(true)}
                    >
                      ⊗ Rejeitar Pedido...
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