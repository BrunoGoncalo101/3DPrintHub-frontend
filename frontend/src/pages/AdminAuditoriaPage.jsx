import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { listarAuditoria } from "../services/adminAuditoriaService.js";
import "../styles/Admin.css";

// O nome da entidade vem do endereço da ação no back (ex.: /admin/orders/...)
const ENTIDADES = [
  { valor: "", rotulo: "Todas" },
  { valor: "orders", rotulo: "Encomendas" },
  { valor: "products", rotulo: "Produtos" },
  { valor: "materials", rotulo: "Materiais" },
  { valor: "colors", rotulo: "Cores" },
  { valor: "categories", rotulo: "Categorias" },
  { valor: "utilizadores", rotulo: "Utilizadores (ações)" },
  { valor: "users", rotulo: "Utilizadores (pedidos)" },
];

const LIMITES = [25, 50, 100, 200];

function rotuloEntidade(entidade) {
  return (
    ENTIDADES.find((e) => e.valor === entidade?.toLowerCase())?.rotulo ??
    entidade
  );
}

function formatarDataHora(data) {
  return new Date(data).toLocaleString("pt-PT", {
    dateStyle: "short",
    timeStyle: "medium",
  });
}

export default function AdminAuditoriaPage() {
  const { terminarSessao } = useAuth();
  const [registos, setRegistos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0); // muda quando se carrega em Atualizar
  const [entidade, setEntidade] = useState("");
  const [limite, setLimite] = useState(50);

  // Pede os registos à API sempre que o filtro muda
  useEffect(() => {
    let ativo = true; // evita atualizar o estado se a página já saiu

    listarAuditoria(entidade, limite)
      .then((lista) => {
        if (!ativo) return;
        setRegistos(lista);
        setErro("");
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
  }, [entidade, limite, versao, terminarSessao]);

  function mudarEntidade(valor) {
    setCarregando(true);
    setEntidade(valor);
  }

  function mudarLimite(valor) {
    setCarregando(true);
    setLimite(Number(valor));
  }

  function atualizar() {
    setCarregando(true);
    setVersao((v) => v + 1);
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Registo de Auditoria</h1>
          <p className="admin-subtitulo">
            Ações feitas pelos administradores, das mais recentes para as mais
            antigas.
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

      <div className="admin-filtros">
        <label className="admin-filtro">
          <span className="admin-mono admin-rotulo">Entidade</span>
          <select
            className="admin-select"
            value={entidade}
            onChange={(e) => mudarEntidade(e.target.value)}
          >
            {ENTIDADES.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-filtro">
          <span className="admin-mono admin-rotulo">Mostrar</span>
          <select
            className="admin-select"
            value={limite}
            onChange={(e) => mudarLimite(e.target.value)}
          >
            {LIMITES.map((n) => (
              <option key={n} value={n}>
                {n} registos
              </option>
            ))}
          </select>
        </label>
      </div>

      {erro ? (
        <p className="admin-vazio">{erro}</p>
      ) : carregando ? (
        <p className="admin-vazio">A carregar o registo...</p>
      ) : (
        <div className="admin-tabela">
          <div className="admin-tabela-cabecalho admin-auditoria-grelha">
            <span>Data</span>
            <span>Utilizador</span>
            <span>Ação</span>
            <span>Entidade</span>
            <span>Detalhes</span>
          </div>

          {registos.length === 0 ? (
            <p className="admin-vazio">Nenhum registo encontrado.</p>
          ) : (
            registos.map((r) => (
              <div
                key={r.id}
                className="admin-tabela-linha admin-auditoria-grelha"
              >
                <span className="admin-mono">{formatarDataHora(r.data)}</span>
                <span>{r.email ?? "—"}</span>
                <span className="admin-mono admin-auditoria-acao">
                  {r.acao}
                </span>
                <span>
                  <strong>{rotuloEntidade(r.entidade)}</strong>
                  {r.entidadeId && <small>#{r.entidadeId}</small>}
                </span>
                <span className="admin-suave">{r.detalhes ?? "—"}</span>
              </div>
            ))
          )}

          <div className="admin-paginacao">
            <span>
              A mostrar <strong>{registos.length}</strong> registos
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
