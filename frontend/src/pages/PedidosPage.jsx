import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/PedidosPage.css";
import { listarPedidos } from "../services/pedidosService.js"; 
import { listarMateriais } from "../services/impressaoService.js"; 

// Estados que a API devolve (PENDING, APPROVED, REJECTED)
const ESTADOS = {
  PENDING: { texto: "Pendente", classe: "pendente" },
  APPROVED: { texto: "Aprovado", classe: "aceite" },
  REJECTED: { texto: "Rejeitado", classe: "rejeitado" },
};

function infoEstado(estado) {
  const chave = String(estado ?? "").toUpperCase();
  return ESTADOS[chave] ?? { texto: String(estado ?? "—"), classe: "pendente" };
}

function formatarEuro(valor) {
  const n = Number(valor);
  if (valor == null || Number.isNaN(n)) return "—";
  return n.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function formatarData(valor) {
  if (!valor) return "—";
  return new Date(valor).toLocaleDateString("pt-PT");
}

function PedidosPage() {
  const [pedidos, setPedidos] = useState([]);
  const [materiais, setMateriais] = useState([]); // Para mostrar o nome do material
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");

  // Lê a lista quando a página abre
  useEffect(() => {
    let ativo = true;
    // Pede também os materiais (o pedido só traz o materialId)
    Promise.all([listarPedidos(), listarMateriais()])
      .then(([lista, mats]) => {
        if (ativo) {
          setPedidos(lista);
          setMateriais(mats);
          setErro("");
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

  // Nome do material a partir do id
  function nomeMaterial(id) {
    return materiais.find((m) => m.id === id)?.name ?? "—";
  }

  return (
    <main className="pd-page">
      <h1>Os meus pedidos de impressão</h1>

      {erro && <p className="pd-erro">{erro}</p>}

      {aCarregar ? (
        <p className="pd-suave">A carregar...</p>
      ) : pedidos.length === 0 ? (
        <div className="pd-vazio">
          <p>Ainda não tens pedidos de impressão.</p>
          <Link to="/impressao" className="pd-link">
            Pedir o primeiro orçamento →
          </Link>
        </div>
      ) : (
        <ul className="pd-lista">
          {pedidos.map((p) => {
            const estado = infoEstado(p.status);
            return (
              <li key={p.id} className="pd-item">
                <div>
                  {/* Campos da API nova */}
                  <strong>Pedido #{p.id}</strong>
                  <p className="pd-suave">
                    {nomeMaterial(p.materialId)} · {p.infillPercent}% ·{" "}
                    {formatarData(p.createdAt)}
                  </p>
                  {/* Motivo quando o pedido é rejeitado */}
                  {p.rejectionReason && (
                    <p className="pd-suave">Motivo: {p.rejectionReason}</p>
                  )}
                </div>

                <div className="pd-direita">
                  {/* Preço final se já houver, senão o estimado */}
                  <span className="pd-total">
                    {formatarEuro(p.finalPrice ?? p.estimatedPrice)}
                  </span>
                  <span className={`pd-estado pd-${estado.classe}`}>
                    {estado.texto}
                  </span>
                  {/* Botão "Aceitar orçamento" removido: a API não tem essa rota */}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export default PedidosPage;
