import { useEffect, useState } from "react";
import ConfirmarAcao from "../components/ConfirmarAcao.jsx";
import { useAuth } from "../context/useAuth.js";
import {
  bloquearUtilizador,
  desbloquearUtilizador,
  listarUtilizadoresAdmin,
  mudarPerfil,
} from "../services/utilizadoresAdminService.js";
import "../styles/Admin.css";

function formatarData(valor) {
  if (!valor) return "—";
  return new Date(valor).toLocaleDateString("pt-PT");
}

export default function AdminUtilizadoresPage() {
  const { utilizador } = useAuth();

  const [utilizadores, setUtilizadores] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [recarregar, setRecarregar] = useState(0);
  const [pesquisa, setPesquisa] = useState("");
  const [confirmar, setConfirmar] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarUtilizadoresAdmin()
      .then((lista) => {
        if (ativo) {
          setUtilizadores(lista);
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
  }, [recarregar]);

  const texto = pesquisa.trim().toLowerCase();
  const visiveis = utilizadores.filter(
    (u) =>
      !texto ||
      [u.name, u.email].some((campo) =>
        (campo ?? "").toLowerCase().includes(texto),
      ),
  );
  const totalAdmins = utilizadores.filter((u) => u.role === "ADMIN").length;
  const totalBloqueados = utilizadores.filter((u) => !u.active).length;

  // Prepara a ação e pede confirmação antes de a executar
  function pedirConfirmacao(u, tipo) {
    const acoes = {
      admin: {
        texto: `Tornar ${u.name} administrador? Passa a ter acesso à área de admin.`,
        executar: () => mudarPerfil(u.id, "ADMIN"),
        feito: `${u.name} é agora administrador.`,
      },
      cliente: {
        texto: `Tornar ${u.name} cliente? Perde o acesso à área de admin.`,
        executar: () => mudarPerfil(u.id, "CUSTOMER"),
        feito: `${u.name} é agora cliente.`,
      },
      bloquear: {
        texto: `Bloquear ${u.name}? Deixa de conseguir usar a conta.`,
        executar: () => bloquearUtilizador(u.id),
        feito: `${u.name} foi bloqueado.`,
      },
      desbloquear: {
        texto: `Desbloquear ${u.name}? A conta volta a ficar ativa.`,
        executar: () => desbloquearUtilizador(u.id),
        feito: `${u.name} foi desbloqueado.`,
      },
    };
    setAviso("");
    setErro("");
    setConfirmar(acoes[tipo]);
  }

  async function executar() {
    setAGuardar(true);
    try {
      await confirmar.executar();
      setAviso(confirmar.feito);
      setRecarregar((n) => n + 1);
    } catch (err) {
      setErro(err.message);
    } finally {
      setConfirmar(null);
      setAGuardar(false);
    }
  }

  return (
    <section className="admin">
      <div className="admin-topo">
        <div>
          <h1>Utilizadores</h1>
          <p className="admin-subtitulo">
            Gere os perfis e o acesso das contas registadas.
          </p>
        </div>
      </div>

      <p className="admin-resumo">
        <span>
          Total: <strong>{utilizadores.length}</strong>
        </span>
        <span>
          Administradores: <strong className="admin-azul">{totalAdmins}</strong>
        </span>
        <span>
          Bloqueados:{" "}
          <strong className="admin-laranja">{totalBloqueados}</strong>
        </span>
      </p>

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

      {confirmar && (
        <ConfirmarAcao
          texto={confirmar.texto}
          aGuardar={aGuardar}
          onConfirmar={executar}
          onCancelar={() => setConfirmar(null)}
        />
      )}

      <div className="admin-filtros">
        <input
          type="search"
          className="admin-pesquisa"
          placeholder="Filtrar por nome ou e-mail..."
          aria-label="Filtrar utilizadores"
          value={pesquisa}
          onChange={(e) => setPesquisa(e.target.value)}
        />
      </div>

      <div className="admin-tabela">
        <div className="admin-tabela-cabecalho admin-grelha-utilizadores">
          <span>Nome</span>
          <span>E-mail</span>
          <span>Perfil</span>
          <span>Estado</span>
          <span>Registo</span>
          <span className="admin-direita">Ações</span>
        </div>

        {aCarregar ? (
          <p className="admin-vazio">A carregar...</p>
        ) : visiveis.length === 0 ? (
          <p className="admin-vazio">Nenhum utilizador corresponde ao filtro.</p>
        ) : (
          visiveis.map((u) => {
            const eu = u.id === utilizador?.id; // a própria conta do admin
            return (
              <div
                key={u.id}
                className="admin-tabela-linha admin-grelha-utilizadores"
              >
                <span>
                  <strong>{u.name}</strong>
                  {eu && <small> (a tua conta)</small>}
                </span>
                <span>{u.email}</span>
                <span>
                  <span
                    className={`admin-estado ${u.role === "ADMIN" ? "admin-estado-producao" : "admin-estado-pendente"}`}
                  >
                    {u.role === "ADMIN" ? "Admin" : "Cliente"}
                  </span>
                </span>
                <span>
                  <span
                    className={`admin-estado ${u.active ? "admin-estado-concluido" : "admin-estado-rejeitado"}`}
                  >
                    {u.active ? "Ativo" : "Bloqueado"}
                  </span>
                </span>
                <span>{formatarData(u.createdAt)}</span>
                <span className="admin-acoes-linha">
                  <button
                    type="button"
                    className="admin-botao admin-botao-escuro"
                    disabled={eu}
                    onClick={() =>
                      pedirConfirmacao(u, u.role === "ADMIN" ? "cliente" : "admin")
                    }
                  >
                    {u.role === "ADMIN" ? "Tornar cliente" : "Tornar admin"}
                  </button>
                  <button
                    type="button"
                    className="admin-botao admin-botao-escuro"
                    disabled={eu}
                    onClick={() =>
                      pedirConfirmacao(u, u.active ? "bloquear" : "desbloquear")
                    }
                  >
                    {u.active ? "Bloquear" : "Desbloquear"}
                  </button>
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}