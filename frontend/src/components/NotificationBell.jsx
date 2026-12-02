// NOVO (tarefa 115): sino com o número de notificações por ler e painel com a lista
import { useEffect, useRef, useState } from "react";
import {
  obterTotalNaoLidas,
  obterNotificacoes,
  marcarComoLida,
  marcarTodasComoLidas,
} from "../services/notificacoesService.js";
import "./NotificationBell.css";

// Mostra a data no formato português (ex.: 02/12/2026, 10:30)
function formatarData(data) {
  if (!data) return "";
  return new Date(data).toLocaleString("pt-PT", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function NotificationBell() {
  const [total, setTotal] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [notificacoes, setNotificacoes] = useState([]);
  const [aCarregar, setACarregar] = useState(false);
  const [erro, setErro] = useState("");
  const caixaRef = useRef(null);

  // Vai buscar o número por ler ao abrir a página e depois a cada 60 segundos
  useEffect(() => {
    function atualizarTotal() {
      obterTotalNaoLidas()
        .then(setTotal)
        .catch(() => {
          // Se falhar, o sino continua com o último número
        });
    }

    atualizarTotal();
    const intervalo = setInterval(atualizarTotal, 60000);
    return () => clearInterval(intervalo);
  }, []);

  // Fecha o painel ao clicar fora dele ou ao carregar em Escape
  useEffect(() => {
    if (!aberto) return;

    function cliqueFora(evento) {
      if (caixaRef.current && !caixaRef.current.contains(evento.target)) {
        setAberto(false);
      }
    }
    function teclaEscape(evento) {
      if (evento.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", cliqueFora);
    document.addEventListener("keydown", teclaEscape);
    return () => {
      document.removeEventListener("mousedown", cliqueFora);
      document.removeEventListener("keydown", teclaEscape);
    };
  }, [aberto]);

  // Abre/fecha o painel; ao abrir, carrega a lista
  async function alternarPainel() {
    if (aberto) {
      setAberto(false);
      return;
    }
    setAberto(true);
    setACarregar(true);
    setErro("");
    try {
      setNotificacoes(await obterNotificacoes());
    } catch (e) {
      setErro(e.message);
    } finally {
      setACarregar(false);
    }
  }

  // Clicar numa notificação marca-a como lida
  async function abrirNotificacao(notificacao) {
    if (notificacao.read) return;
    try {
      await marcarComoLida(notificacao.id);
      setNotificacoes((lista) =>
        lista.map((n) => (n.id === notificacao.id ? { ...n, read: true } : n)),
      );
      setTotal((t) => Math.max(t - 1, 0));
    } catch (e) {
      setErro(e.message);
    }
  }

  async function lerTodas() {
    try {
      await marcarTodasComoLidas();
      setNotificacoes((lista) => lista.map((n) => ({ ...n, read: true })));
      setTotal(0);
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="notificacoes" ref={caixaRef}>
      <button
        type="button"
        className="sino-botao"
        onClick={alternarPainel}
        aria-label={`Notificações (${total} por ler)`}
        aria-expanded={aberto}
      >
        <span className="material-symbols-outlined">notifications</span>
        {total > 0 && (
          <span className="sino-contador">{total > 99 ? "99+" : total}</span>
        )}
      </button>

      {aberto && (
        <div className="notificacoes-painel">
          <div className="notificacoes-topo">
            <p className="notificacoes-titulo">Notificações</p>
            <button
              type="button"
              className="notificacoes-ler-todas"
              onClick={lerTodas}
              disabled={total === 0}
            >
              Marcar todas como lidas
            </button>
          </div>

          {aCarregar && <p className="notificacoes-aviso">A carregar...</p>}
          {erro && <p className="notificacoes-erro">{erro}</p>}
          {!aCarregar && !erro && notificacoes.length === 0 && (
            <p className="notificacoes-aviso">Não tens notificações.</p>
          )}

          <ul className="notificacoes-lista">
            {notificacoes.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`notificacao ${n.read ? "" : "notificacao-nova"}`}
                  onClick={() => abrirNotificacao(n)}
                >
                  {n.title && (
                    <span className="notificacao-titulo">{n.title}</span>
                  )}
                  <span className="notificacao-texto">{n.message}</span>
                  <span className="notificacao-data">
                    {formatarData(n.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
