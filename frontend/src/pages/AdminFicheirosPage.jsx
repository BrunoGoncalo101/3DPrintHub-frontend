import { useEffect, useState } from "react";
import {
  aprovarPedido,
  concluirPedido, 
  iniciarProducao, 
  listarPedidosAdmin,
  listarUtilizadores,
  rejeitarPedido,
} from "../services/adminService.js";
import { listarMateriais } from "../services/impressaoService.js";
import { formatarData } from "../utils/encomendas.js";
import { formatarPreco } from "../utils/precos.js";
import "../styles/Admin.css";

export default function AdminFicheirosPage() {
  const [pendentes, setPendentes] = useState([]);
  const [producao, setProducao] = useState([]); 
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
        // Fila de produção (pagos e em produção), os mais antigos primeiro
        setProducao(
          pedidos
            .filter((p) => p.status === "PAID" || p.status === "IN_PRODUCTION")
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
    return (
      material?.colors?.find((c) => c.id === corId)?.name ?? `Cor #${corId}`
    );
  }

  // Se o pedido escolhido já foi decidido, passa-se ao primeiro da fila
  const pedido =
    pendentes.find((p) => p.id === selecionadoId) ?? pendentes[0] ?? null;
  const precoAtual = preco ?? String(pedido?.estimatedPrice ?? "");

  function escolher(id) {
    setSelecionadoId(id);
    setPreco(null);
    setARejeitar(false);
    setNota("");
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

  // Avança um pedido da fila de produção
  function avancarProducao(p) {
    if (p.status === "PAID") {
      decidir(
        () => iniciarProducao(p.id),
        `Pedido #${p.id} entrou em produção.`,
      );
    } else {
      decidir(() => concluirPedido(p.id), `Pedido #${p.id} concluído.`);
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
                <span className="admin-etiqueta">
                  Ficheiro #{pedido.fileId}
                </span>
              </div>

              {/* ALTERADO: dados reais do pedido */}
              <div className="admin-metricas admin-metricas-4">
                <div>
                  <p className="admin-mono admin-rotulo">Cliente</p>
                  <p className="admin-forte">{nomeCliente(pedido.userId)}</p>
                </div>
                <div>
                  <p className="admin-mono admin-rotulo">Material</p>
                  <p className="admin-forte">
                    {nomeMaterial(pedido.materialId)}
                  </p>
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

      {/* Fila de produção (pedidos pagos e em produção) */}
      <div className="admin-cartao admin-producao">
        <div className="admin-cartao-topo">
          <h2>Fila de Produção</h2>
          <span className="admin-etiqueta admin-etiqueta-azul">
            {producao.length} Pedidos
          </span>
        </div>

        {aCarregar ? (
          <p className="admin-vazio">A carregar...</p>
        ) : producao.length === 0 ? (
          <p className="admin-vazio">Não há pedidos pagos para produzir.</p>
        ) : (
          <div className="admin-tabela">
            <div className="admin-tabela-cabecalho admin-producao-grelha">
              <span>Pedido</span>
              <span>Cliente</span>
              <span>Material · Cor</span>
              <span>Quantidade</span>
              <span>Preço final</span>
              <span>Estado</span>
              <span>Ação</span>
            </div>
            {producao.map((p) => (
              <div
                key={p.id}
                className="admin-tabela-linha admin-producao-grelha"
              >
                <span className="admin-codigo">#{p.id}</span>
                <span>{nomeCliente(p.userId)}</span>
                <span>
                  {nomeMaterial(p.materialId)} ·{" "}
                  {nomeCor(p.materialId, p.colorId)}
                </span>
                <span>{p.quantity} un</span>
                <span className="admin-valor">
                  {formatarPreco(Number(p.finalPrice))}
                </span>
                <span>
                  <span
                    className={`admin-estado ${
                      p.status === "PAID"
                        ? "admin-estado-analise"
                        : "admin-estado-producao"
                    }`}
                  >
                    {p.status === "PAID" ? "Pago" : "Em Produção"}
                  </span>
                </span>
                <span>
                  <button
                    type="button"
                    className={`admin-botao ${
                      p.status === "PAID"
                        ? "admin-botao-azul"
                        : "admin-botao-verde"
                    }`}
                    onClick={() => avancarProducao(p)}
                    disabled={aGuardar}
                  >
                    {p.status === "PAID" ? "Iniciar Produção" : "Concluir"}
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
